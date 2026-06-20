import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Issue, IssueCategory, IssueStatus, IssueUrgency } from './entities/issue.entity';
import { Comment } from './entities/comment.entity';
import { CreateIssueDto } from './dto/create-issue.dto';
import { IssueStats } from './dto/issue-stats.dto';
import { AiService } from '../ai/ai.service';
import { Member, MemberRole, MemberStatus } from '../members/entities/member.entity';
import { Not } from 'typeorm';

@Injectable()
export class IssuesService {
  constructor(
    @InjectRepository(Issue)
    private issuesRepo: Repository<Issue>,
    @InjectRepository(Comment)
    private commentsRepo: Repository<Comment>,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    private aiService: AiService,
  ) {}

  async create(
    buildingId: string,
    dto: CreateIssueDto,
    clerkUserId: string,
  ): Promise<Issue> {
    let title = dto.title;
    let description = dto.description;
    let originalLanguage: string | undefined;
    let originalText: string | undefined;

    // Multi-language: detect and translate to PT
    try {
      const detection = await this.aiService.detectAndTranslate(
        `${dto.title}\n${dto.description}`,
      );
      if (!detection.isPortuguese) {
        originalLanguage = detection.originalLanguage;
        originalText = `${dto.title}\n${dto.description}`;
        const lines = detection.translated.split('\n');
        title = lines[0] || dto.title;
        description = lines.slice(1).join('\n').trim() || detection.translated;
      }
    } catch {}

    let category = IssueCategory.OUTRO;
    try {
      const cat = await this.aiService.categorizeIssue(title, description);
      if (Object.values(IssueCategory).includes(cat as IssueCategory)) {
        category = cat as IssueCategory;
      }
    } catch {}

    let costEstimate: { min: number; max: number; note: string } | null = null;
    try {
      costEstimate = await this.aiService.estimateCost(category, title, description);
    } catch {}

    const issue = this.issuesRepo.create({
      ...dto,
      title,
      description,
      buildingId,
      reportedByClerkId: clerkUserId,
      urgency: dto.urgency || IssueUrgency.NORMAL,
      category,
      originalLanguage,
      originalText,
      costEstimate,
      affectedClerkIds: [clerkUserId],
      nextFollowupAt: this.calculateNextFollowup(
        dto.urgency || IssueUrgency.NORMAL,
      ),
    });
    const saved = await this.issuesRepo.save(issue);

    // Pattern detection (async, non-blocking)
    this.detectPatternsForCategory(buildingId, category).catch(() => {});

    return saved;
  }

  private async detectPatternsForCategory(
    buildingId: string,
    category: IssueCategory,
  ): Promise<void> {
    const sameCategory = await this.issuesRepo.find({
      where: { buildingId, category },
      order: { createdAt: 'DESC' },
      take: 10,
    });
    if (sameCategory.length < 3) return;

    const result = await this.aiService.detectPatterns(
      category,
      sameCategory.map((i) => ({
        title: i.title,
        createdAt: new Date(i.createdAt).toISOString().split('T')[0],
        status: i.status,
      })),
    );

    if (result.hasPattern) {
      const latest = sameCategory[0];
      latest.patternInsight = `${result.insight} ${result.recommendation}`.trim();
      await this.issuesRepo.save(latest);
    }
  }

  async checkDuplicates(
    buildingId: string,
    title: string,
    description: string,
  ) {
    const existing = await this.issuesRepo.find({
      where: { buildingId, status: Not(IssueStatus.RESOLVED) },
      select: { id: true, title: true, description: true, status: true },
    });
    return this.aiService.findDuplicates(title, description, existing);
  }

  async joinIssue(issueId: string, clerkUserId: string): Promise<Issue> {
    const issue = await this.findById(issueId);
    if (!issue.affectedClerkIds.includes(clerkUserId)) {
      issue.affectedClerkIds = [...issue.affectedClerkIds, clerkUserId];
      issue.affectedCount = issue.affectedClerkIds.length;
    }
    return this.issuesRepo.save(issue);
  }

  async registerEmpresaReply(
    issueId: string,
    clerkUserId: string,
    authorName: string,
    replyText: string,
  ): Promise<{ issue: Issue; analysis: any }> {
    const issue = await this.findById(issueId);

    const analysis = await this.aiService.analyzeEmpresaReply(replyText, issue.title);

    // Update status based on AI suggestion
    const validStatuses = [
      IssueStatus.WAITING,
      IssueStatus.IN_PROGRESS,
      IssueStatus.RESOLVED,
    ];
    if (validStatuses.includes(analysis.suggestedStatus as IssueStatus)) {
      issue.status = analysis.suggestedStatus as IssueStatus;
      if (analysis.suggestedStatus === IssueStatus.RESOLVED) {
        issue.resolvedAt = new Date();
        issue.checkinSent = false;
        issue.nextFollowupAt = null as unknown as Date;
      }
    }

    issue.lastReplyAnalysis = {
      classification: analysis.classification,
      summary: analysis.summary,
      recommendation: analysis.recommendation,
      analyzedAt: new Date().toISOString(),
    };
    await this.issuesRepo.save(issue);

    // Log the empresa reply as a comment
    await this.addComment(
      issueId,
      clerkUserId,
      'Empresa de gestão (via ' + authorName + ')',
      replyText,
    );

    return { issue, analysis };
  }

  async findByBuilding(buildingId: string): Promise<Issue[]> {
    return this.issuesRepo.find({
      where: { buildingId },
      relations: { emails: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findById(id: string): Promise<Issue> {
    const issue = await this.issuesRepo.findOne({
      where: { id },
      relations: { emails: true },
    });
    if (!issue) throw new NotFoundException('Issue not found');
    return issue;
  }

  async updateStatus(
    id: string,
    status: IssueStatus,
    clerkUserId: string,
  ): Promise<Issue> {
    const issue = await this.findById(id);

    // Only the issue's reporter or the building's representante may change
    // status (it drives follow-ups and the empresa accountability score).
    if (issue.reportedByClerkId !== clerkUserId) {
      const rep = await this.membersRepo.findOne({
        where: {
          clerkUserId,
          buildingId: issue.buildingId,
          role: MemberRole.REPRESENTANTE,
          status: MemberStatus.APPROVED,
        },
      });
      if (!rep) {
        throw new ForbiddenException(
          'Apenas o autor ou o representante podem alterar o estado',
        );
      }
    }

    issue.status = status;

    if (status === IssueStatus.RESOLVED) {
      issue.nextFollowupAt = null as unknown as Date;
      issue.resolvedAt = new Date();
      issue.checkinSent = false;
    }

    return this.issuesRepo.save(issue);
  }

  async addComment(
    issueId: string,
    clerkUserId: string,
    authorName: string,
    content: string,
  ): Promise<Comment> {
    const comment = this.commentsRepo.create({
      issueId,
      authorClerkId: clerkUserId,
      authorName,
      content,
    });
    return this.commentsRepo.save(comment);
  }

  async getComments(issueId: string): Promise<Comment[]> {
    return this.commentsRepo.find({
      where: { issueId },
      order: { createdAt: 'ASC' },
    });
  }

  async addPhotos(id: string, urls: string[]): Promise<Issue> {
    const issue = await this.findById(id);
    issue.photoUrls = [...issue.photoUrls, ...urls];
    return this.issuesRepo.save(issue);
  }

  async getStats(buildingId: string): Promise<IssueStats> {
    const issues = await this.issuesRepo.find({
      where: { buildingId },
      relations: { emails: true },
    });

    const resolved = issues.filter((i) => i.status === IssueStatus.RESOLVED);
    const open = issues.filter((i) => i.status !== IssueStatus.RESOLVED);

    const byStatus: Record<string, number> = {};
    for (const issue of issues) {
      byStatus[issue.status] = (byStatus[issue.status] || 0) + 1;
    }

    const byUrgency = {
      critical: issues.filter((i) => i.urgency === IssueUrgency.CRITICAL).length,
      normal: issues.filter((i) => i.urgency === IssueUrgency.NORMAL).length,
      low: issues.filter((i) => i.urgency === IssueUrgency.LOW).length,
    };

    let avgResponseDays: number | null = null;
    const resolvedWithEmails = resolved.filter(
      (i) => i.emails && i.emails.length > 0,
    );
    if (resolvedWithEmails.length > 0) {
      const totalDays = resolvedWithEmails.reduce((sum, issue) => {
        const created = new Date(issue.createdAt).getTime();
        const updated = new Date(issue.updatedAt).getTime();
        return sum + (updated - created) / (1000 * 60 * 60 * 24);
      }, 0);
      avgResponseDays = Math.round((totalDays / resolvedWithEmails.length) * 10) / 10;
    }

    return {
      total: issues.length,
      open: open.length,
      resolved: resolved.length,
      byUrgency,
      byStatus,
      avgResponseDays,
    };
  }

  private calculateNextFollowup(urgency: IssueUrgency): Date {
    const now = new Date();
    const hours =
      urgency === IssueUrgency.CRITICAL
        ? 24
        : urgency === IssueUrgency.NORMAL
          ? 120
          : 240;
    return new Date(now.getTime() + hours * 60 * 60 * 1000);
  }
}
