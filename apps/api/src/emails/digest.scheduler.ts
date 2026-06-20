import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual } from 'typeorm';
import { Issue, IssueStatus } from '../issues/entities/issue.entity';
import { Building } from '../buildings/entities/building.entity';
import { Member, MemberRole, MemberStatus } from '../members/entities/member.entity';
import { WhatsappService } from '../whatsapp/whatsapp.service';

@Injectable()
export class DigestScheduler {
  private readonly logger = new Logger(DigestScheduler.name);

  constructor(
    @InjectRepository(Issue)
    private issuesRepo: Repository<Issue>,
    @InjectRepository(Building)
    private buildingsRepo: Repository<Building>,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    private whatsappService: WhatsappService,
  ) {}

  @Cron('0 0 9 * * 1')
  async sendWeeklyDigest() {
    this.logger.log('Starting weekly digest...');

    const buildings = await this.buildingsRepo.find();
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    for (const building of buildings) {
      try {
        const allIssues = await this.issuesRepo.find({
          where: { buildingId: building.id },
        });

        const newThisWeek = allIssues.filter(
          (i) => new Date(i.createdAt) >= oneWeekAgo,
        );
        const resolvedThisWeek = allIssues.filter(
          (i) =>
            i.status === IssueStatus.RESOLVED &&
            i.resolvedAt &&
            new Date(i.resolvedAt) >= oneWeekAgo,
        );
        const open = allIssues.filter(
          (i) => i.status !== IssueStatus.RESOLVED,
        );

        if (newThisWeek.length === 0 && resolvedThisWeek.length === 0 && open.length === 0) {
          continue;
        }

        const members = await this.membersRepo.find({
          where: { buildingId: building.id, status: MemberStatus.APPROVED },
        });

        const membersWithPhone = members.filter((m) => m.phone);

        for (const member of membersWithPhone) {
          const isRepresentante = member.role === MemberRole.REPRESENTANTE;

          let message = `*Vera — Resumo semanal*\n${building.name || building.address}\n\n`;

          message += `📊 ${open.length} em aberto · ${resolvedThisWeek.length} resolvida${resolvedThisWeek.length !== 1 ? 's' : ''} esta semana · ${newThisWeek.length} nova${newThisWeek.length !== 1 ? 's' : ''}\n`;

          if (isRepresentante) {
            const pendingMembers = members.filter(
              (m) => m.status === MemberStatus.PENDING,
            );
            if (pendingMembers.length > 0) {
              message += `\n👥 ${pendingMembers.length} pedido${pendingMembers.length !== 1 ? 's' : ''} de adesão pendente${pendingMembers.length !== 1 ? 's' : ''}`;
            }

            if (open.length > 0) {
              message += '\n\n*Em aberto:*';
              for (const issue of open.slice(0, 5)) {
                const urgLabel =
                  issue.urgency === 'critical'
                    ? '🔴'
                    : issue.urgency === 'normal'
                      ? '🟡'
                      : '🟢';
                message += `\n${urgLabel} ${issue.title}`;
              }
              if (open.length > 5) {
                message += `\n... e mais ${open.length - 5}`;
              }
            }
          }

          if (resolvedThisWeek.length > 0) {
            message += '\n\n*Resolvidas esta semana:*';
            for (const issue of resolvedThisWeek.slice(0, 3)) {
              message += `\n✅ ${issue.title}`;
            }
          }

          await this.whatsappService.sendMessage(member.phone, message);
        }

        this.logger.log(
          `Digest sent for "${building.name || building.address}" to ${membersWithPhone.length} members`,
        );
      } catch (err) {
        this.logger.error(
          `Failed digest for building ${building.id}: ${err.message}`,
        );
      }
    }
  }
}
