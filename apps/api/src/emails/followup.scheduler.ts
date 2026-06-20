import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Not, Repository } from 'typeorm';
import { Issue, IssueStatus, IssueUrgency } from '../issues/entities/issue.entity';
import { Email, EmailStatus } from './entities/email.entity';
import { EmailsService } from './emails.service';
import { AiService } from '../ai/ai.service';
import { BuildingsService } from '../buildings/buildings.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { PendingStateService } from '../whatsapp/pending-state.service';
import { Member, MemberRole, MemberStatus } from '../members/entities/member.entity';

@Injectable()
export class FollowupScheduler {
  private readonly logger = new Logger(FollowupScheduler.name);

  constructor(
    @InjectRepository(Issue)
    private issuesRepo: Repository<Issue>,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    private emailsService: EmailsService,
    private aiService: AiService,
    private buildingsService: BuildingsService,
    private whatsappService: WhatsappService,
    private pendingState: PendingStateService,
  ) {}

  @Cron('0 */30 * * * *')
  async checkFollowups() {
    const now = new Date();

    const dueIssues = await this.issuesRepo.find({
      where: {
        nextFollowupAt: LessThanOrEqual(now),
        status: Not(IssueStatus.RESOLVED),
      },
      relations: { emails: true },
    });

    if (dueIssues.length === 0) return;

    this.logger.log(`Found ${dueIssues.length} issues due for follow-up`);

    for (const issue of dueIssues) {
      try {
        const building = await this.buildingsService.findById(issue.buildingId);
        if (!building.empresaEmail) continue;

        const sentEmails = issue.emails.filter((e) => e.status !== 'draft');
        const followupNumber = sentEmails.length;

        if (followupNumber === 0) continue;

        const lastEmail = sentEmails.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        )[0];

        const confidence = this.assessConfidence(lastEmail, issue);

        const previousEmailsSummary = sentEmails
          .map((e) => `Email ${e.followupNumber + 1}: ${e.status} (${e.createdAt})`)
          .join('; ');

        const draft = await this.aiService.draftEmail({
          buildingAddress: building.address,
          empresaName: building.empresaName || 'Empresa de gestão',
          issueTitle: issue.title,
          issueDescription: issue.description,
          issueLocation: issue.location,
          issueUrgency: issue.urgency,
          followupNumber,
          previousEmailsSummary,
        });

        const email = await this.emailsService.createDraft(
          issue.id,
          draft.subject,
          draft.bodyHtml,
          building.empresaEmail,
          true,
          followupNumber,
        );

        if (building.autoFollowup && confidence === 'high') {
          await this.emailsService.send(email.id);
          this.logger.log(
            `Auto-sent follow-up #${followupNumber} for "${issue.title}" (high confidence)`,
          );
          await this.notifyRepresentantes(
            building.id,
            `Vera enviou follow-up #${followupNumber} para "${issue.title}" (sem resposta da empresa).`,
          );
        } else {
          this.logger.log(
            `Draft follow-up #${followupNumber} for "${issue.title}" (${confidence} confidence, needs review)`,
          );

          const plainBody = draft.bodyHtml
            .replace(/<[^>]+>/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .substring(0, 500);

          await this.notifyWithPreview(
            building.id,
            email.id,
            `*Follow-up #${followupNumber} para "${issue.title}"*\n${
              confidence === 'low'
                ? 'A empresa respondeu mas o tema não está resolvido.\n'
                : ''
            }\n*Assunto:* ${draft.subject}\n\n${plainBody}\n\nResponda *Enviar* para enviar ou *Não* para descartar.`,
          );
        }

        const hours =
          issue.urgency === IssueUrgency.CRITICAL
            ? 24
            : issue.urgency === IssueUrgency.NORMAL
              ? 120
              : 240;
        const next = new Date(now.getTime() + hours * 60 * 60 * 1000);
        // Smart send timing: align next follow-up to the hour the empresa
        // usually opens emails (from open-tracking history)
        const bestHour = this.bestSendHour(issue.emails);
        if (bestHour !== null) {
          next.setHours(bestHour, 0, 0, 0);
        }
        // Use a targeted column update rather than saving the whole issue
        // entity: `issue` was loaded with its `emails` relation BEFORE this
        // follow-up email existed, so `save(issue)` would orphan-remove the
        // follow-up we just created (and possibly already sent).
        await this.issuesRepo.update(issue.id, {
          nextFollowupAt: next,
          followupCount: followupNumber,
        });
      } catch (err) {
        this.logger.error(
          `Failed to process follow-up for issue ${issue.id}: ${err.message}`,
        );
      }
    }
  }

  // Smart send timing: most common hour the empresa opened past emails
  private bestSendHour(emails: Email[]): number | null {
    const openHours = (emails || [])
      .filter((e) => e.openedAt)
      .map((e) => new Date(e.openedAt).getHours());
    if (openHours.length === 0) return null;
    const counts: Record<number, number> = {};
    openHours.forEach((h) => (counts[h] = (counts[h] || 0) + 1));
    let best = openHours[0];
    let max = 0;
    for (const [h, c] of Object.entries(counts)) {
      if (c > max) { max = c; best = parseInt(h); }
    }
    return best;
  }

  private assessConfidence(
    lastEmail: Email,
    issue: Issue,
  ): 'high' | 'low' {
    if (
      lastEmail.status === EmailStatus.SENT ||
      lastEmail.status === EmailStatus.DELIVERED ||
      lastEmail.status === EmailStatus.OPENED
    ) {
      return 'high';
    }

    if (lastEmail.status === EmailStatus.BOUNCED) {
      return 'low';
    }

    if (issue.status === IssueStatus.WAITING || issue.status === IssueStatus.IN_PROGRESS) {
      return 'low';
    }

    return 'high';
  }

  private async notifyRepresentantes(
    buildingId: string,
    message: string,
  ): Promise<void> {
    const representantes = await this.membersRepo.find({
      where: {
        buildingId,
        role: MemberRole.REPRESENTANTE,
        status: MemberStatus.APPROVED,
      },
    });

    for (const rep of representantes) {
      if (rep.phone) {
        try {
          await this.whatsappService.sendMessage(rep.phone, `Vera: ${message}`);
        } catch {}
      }
    }
  }

  private async notifyWithPreview(
    buildingId: string,
    emailId: string,
    message: string,
  ): Promise<void> {
    const representantes = await this.membersRepo.find({
      where: {
        buildingId,
        role: MemberRole.REPRESENTANTE,
        status: MemberStatus.APPROVED,
      },
    });

    for (const rep of representantes) {
      if (rep.phone) {
        try {
          this.pendingState.setEmailApproval(rep.phone, emailId);
          await this.whatsappService.sendMessage(rep.phone, message);
        } catch {}
      }
    }
  }
}
