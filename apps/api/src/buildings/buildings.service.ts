import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Not, Repository } from 'typeorm';
import { Resend } from 'resend';
import { Building } from './entities/building.entity';
import { CreateBuildingDto } from './dto/create-building.dto';
import { Member, MemberRole, MemberStatus } from '../members/entities/member.entity';
import { Issue, IssueStatus } from '../issues/entities/issue.entity';
import { Email } from '../emails/entities/email.entity';
import { BillingService } from '../billing/billing.service';
import { randomBytes } from 'crypto';

@Injectable()
export class BuildingsService {
  constructor(
    @InjectRepository(Building)
    private buildingsRepo: Repository<Building>,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    @InjectRepository(Issue)
    private issuesRepo: Repository<Issue>,
    @InjectRepository(Email)
    private emailsRepo: Repository<Email>,
    private billing: BillingService,
    private config: ConfigService,
  ) {}

  /** The building's representante (owner) drives its plan. */
  private findRepresentante(buildingId: string): Promise<Member | null> {
    return this.membersRepo.findOne({
      where: {
        buildingId,
        role: MemberRole.REPRESENTANTE,
        status: MemberStatus.APPROVED,
      },
    });
  }

  /** Whether the building's owner has an active plan/trial. Fails open. */
  async isBuildingActive(buildingId: string): Promise<boolean> {
    const rep = await this.findRepresentante(buildingId);
    if (!rep) return true;
    const status = await this.billing.getStatus(rep.clerkUserId);
    return status.active;
  }

  async create(dto: CreateBuildingDto, clerkUserId: string): Promise<Building> {
    const inviteCode = randomBytes(6).toString('hex');

    const building = this.buildingsRepo.create({
      ...dto,
      inviteCode,
    });
    const saved = await this.buildingsRepo.save(building);

    const member = this.membersRepo.create({
      clerkUserId,
      buildingId: saved.id,
      role: MemberRole.REPRESENTANTE,
      status: MemberStatus.APPROVED,
    });
    await this.membersRepo.save(member);

    // Becoming a representante starts the 7-day card-free trial (no-op if they
    // already have a plan from a previous building).
    await this.billing.startTrial(clerkUserId);

    return saved;
  }

  async findByUser(clerkUserId: string): Promise<Building[]> {
    const members = await this.membersRepo.find({
      where: { clerkUserId, status: MemberStatus.APPROVED },
      relations: { building: true },
    });
    return members.map((m) => m.building);
  }

  async findById(id: string): Promise<Building> {
    const building = await this.buildingsRepo.findOne({
      where: { id },
      relations: { members: true },
    });
    if (!building) throw new NotFoundException('Building not found');
    return building;
  }

  /**
   * Building plus whether its owner's plan is active (drives the blackout UI)
   * and whether the viewer is the representante (drives pay-vs-nudge CTA).
   */
  async getBuildingDetail(
    id: string,
    viewerClerkId?: string,
  ): Promise<Record<string, any>> {
    const building = await this.findById(id);
    const planActive = await this.isBuildingActive(id);
    const viewerIsRepresentante = !!building.members?.some(
      (m) =>
        m.clerkUserId === viewerClerkId &&
        m.role === MemberRole.REPRESENTANTE &&
        m.status === MemberStatus.APPROVED,
    );
    // Drop the members relation (PII of every co-owner — the dedicated, role
    // filtered /members endpoint serves it) and hide the invite code from
    // non-representante viewers (sharing it drives onboarding).
    const { members, inviteCode, ...rest } = building;
    return {
      ...rest,
      ...(viewerIsRepresentante ? { inviteCode } : {}),
      planActive,
      viewerIsRepresentante,
    };
  }

  /** Minimal building preview for the invite/join flow — no contacts or code. */
  async getInvitePreview(
    code: string,
  ): Promise<{ id: string; name: string | null; address: string }> {
    const b = await this.buildingsRepo.findOne({ where: { inviteCode: code } });
    if (!b) throw new NotFoundException('Invalid invite code');
    return { id: b.id, name: b.name ?? null, address: b.address };
  }

  /**
   * A condómino nudges the representante to renew the lapsed plan. Sends an
   * email to the representante via Resend. Best-effort: returns sent=false if
   * the rep has no email or email isn't configured.
   */
  async notifyRepresentante(
    buildingId: string,
    fromName?: string,
  ): Promise<{ sent: boolean }> {
    const rep = await this.findRepresentante(buildingId);
    const apiKey = this.config.get<string>('RESEND_API_KEY');
    if (!rep?.email || !apiKey) return { sent: false };

    const building = await this.buildingsRepo.findOne({ where: { id: buildingId } });
    const esc = (s: string) =>
      String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const label = esc(building?.name || building?.address || 'o vosso prédio');
    const who = fromName ? `${esc(fromName)}, um condómino,` : 'Um condómino';
    const from =
      this.config.get<string>('RESEND_FROM_EMAIL') || 'vera@verasolves.ai';
    const front =
      this.config.get<string>('FRONTEND_URL') || 'https://app.speakwithkora.ai';

    const resend = new Resend(apiKey);
    await resend.emails.send({
      from: `Vera <${from}>`,
      to: [rep.email],
      subject: `Ação necessária: o plano da Vera para ${label} expirou`,
      html:
        `<p>Olá,</p>` +
        `<p>${who} de <strong>${label}</strong> precisa que renove o plano da Vera ` +
        `para o prédio voltar a estar ativo.</p>` +
        `<p><a href="${front}/subscribe">Escolher um plano</a></p>` +
        `<p>— Vera</p>`,
    });
    return { sent: true };
  }

  async update(id: string, data: Record<string, any>): Promise<Building> {
    const building = await this.findById(id);
    Object.assign(building, data);
    return this.buildingsRepo.save(building);
  }

  async regenerateInviteCode(id: string): Promise<Building> {
    const building = await this.findById(id);
    building.inviteCode = randomBytes(6).toString('hex');
    return this.buildingsRepo.save(building);
  }

  async deleteBuilding(id: string): Promise<void> {
    await this.buildingsRepo.delete(id);
  }

  async findByInviteCode(inviteCode: string): Promise<Building> {
    const building = await this.buildingsRepo.findOne({ where: { inviteCode } });
    if (!building) throw new NotFoundException('Invalid invite code');
    return building;
  }

  async getEmpresaScore(buildingId: string) {
    const issues = await this.issuesRepo.find({
      where: { buildingId },
      relations: { emails: true },
    });

    const total = issues.length;
    const resolved = issues.filter((i) => i.status === IssueStatus.RESOLVED);
    const withEmails = issues.filter((i) => i.emails && i.emails.length > 0);

    // Response rate: issues where at least one email was opened by empresa
    const opened = withEmails.filter((i) =>
      i.emails.some((e) => e.status === 'opened'),
    );
    const responseRate = withEmails.length > 0
      ? Math.round((opened.length / withEmails.length) * 100)
      : null;

    // Avg resolution time (days)
    let avgResolutionDays: number | null = null;
    const resolvedTimed = resolved.filter((i) => i.resolvedAt);
    if (resolvedTimed.length > 0) {
      const totalDays = resolvedTimed.reduce((sum, i) => {
        const created = new Date(i.createdAt).getTime();
        const res = new Date(i.resolvedAt).getTime();
        return sum + (res - created) / (1000 * 60 * 60 * 24);
      }, 0);
      avgResolutionDays = Math.round((totalDays / resolvedTimed.length) * 10) / 10;
    }

    const resolutionRate = total > 0
      ? Math.round((resolved.length / total) * 100)
      : null;

    // Ignored: emails sent/delivered but issue still open after 14+ days
    const now = Date.now();
    const ignored = issues.filter(
      (i) =>
        i.status !== IssueStatus.RESOLVED &&
        i.emails?.some((e) => e.status !== 'draft') &&
        now - new Date(i.createdAt).getTime() > 14 * 24 * 60 * 60 * 1000,
    ).length;

    // Score 0-100: weighted blend
    let score: number | null = null;
    if (total > 0) {
      const respComponent = responseRate ?? 50;
      const resComponent = resolutionRate ?? 50;
      const speedComponent = avgResolutionDays !== null
        ? Math.max(0, 100 - avgResolutionDays * 5)
        : 50;
      const ignorePenalty = total > 0 ? (ignored / total) * 100 : 0;
      score = Math.round(
        Math.max(0, Math.min(100,
          respComponent * 0.3 + resComponent * 0.4 + speedComponent * 0.3 - ignorePenalty * 0.5,
        )),
      );
    }

    return {
      score,
      total,
      resolved: resolved.length,
      resolutionRate,
      responseRate,
      avgResolutionDays,
      ignored,
    };
  }

  async getDashboard(clerkUserId: string) {
    const buildings = await this.findByUser(clerkUserId);
    if (buildings.length === 0) {
      return { buildings: [], metrics: null, recentIssues: [], recentEmails: [] };
    }

    const buildingIds = buildings.map((b) => b.id);

    const allIssues = await this.issuesRepo
      .createQueryBuilder('issue')
      .where('issue.buildingId IN (:...ids)', { ids: buildingIds })
      .leftJoinAndSelect('issue.building', 'building')
      .orderBy('issue.createdAt', 'DESC')
      .getMany();

    const allEmails = await this.emailsRepo
      .createQueryBuilder('email')
      .leftJoinAndSelect('email.issue', 'issue')
      .where('issue.buildingId IN (:...ids)', { ids: buildingIds })
      .orderBy('email.createdAt', 'DESC')
      .take(10)
      .getMany();

    const open = allIssues.filter((i) => i.status !== IssueStatus.RESOLVED).length;
    const resolved = allIssues.filter((i) => i.status === IssueStatus.RESOLVED).length;
    const pendingDrafts = allEmails.filter((e) => e.status === 'draft').length;
    const emailsOpened = allEmails.filter((e) => e.status === 'opened').length;

    const pendingMembers = await this.membersRepo.count({
      where: buildingIds.map((id) => ({ buildingId: id, status: MemberStatus.PENDING })),
    });

    const planActiveById = new Map<string, boolean>();
    await Promise.all(
      buildings.map(async (b) =>
        planActiveById.set(b.id, await this.isBuildingActive(b.id)),
      ),
    );

    return {
      buildings: buildings.map((b) => ({
        ...b,
        planActive: planActiveById.get(b.id) ?? true,
        issueCount: allIssues.filter((i) => i.buildingId === b.id).length,
        openCount: allIssues.filter(
          (i) => i.buildingId === b.id && i.status !== IssueStatus.RESOLVED,
        ).length,
      })),
      metrics: {
        totalIssues: allIssues.length,
        openIssues: open,
        resolvedIssues: resolved,
        pendingDrafts,
        emailsOpened,
        pendingMembers,
        buildingCount: buildings.length,
      },
      recentIssues: allIssues.slice(0, 8).map((i) => ({
        id: i.id,
        title: i.title,
        urgency: i.urgency,
        status: i.status,
        buildingName: i.building?.name || i.building?.address || '',
        buildingId: i.buildingId,
        createdAt: i.createdAt,
      })),
      recentEmails: allEmails.slice(0, 5).map((e) => ({
        id: e.id,
        subject: e.subject,
        status: e.status,
        sentTo: e.sentTo,
        issueId: e.issueId,
        createdAt: e.createdAt,
        openedAt: e.openedAt,
      })),
    };
  }
}
