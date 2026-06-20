import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull, LessThanOrEqual } from 'typeorm';
import { Issue, IssueStatus, IssueUrgency } from './entities/issue.entity';
import { Member, MemberStatus } from '../members/entities/member.entity';
import { WhatsappService } from '../whatsapp/whatsapp.service';

@Injectable()
export class CheckinScheduler {
  private readonly logger = new Logger(CheckinScheduler.name);

  constructor(
    @InjectRepository(Issue)
    private issuesRepo: Repository<Issue>,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    private whatsappService: WhatsappService,
  ) {}

  @Cron('0 */30 * * * *')
  async checkResolvedIssues() {
    const now = new Date();

    const resolvedIssues = await this.issuesRepo.find({
      where: {
        status: IssueStatus.RESOLVED,
        checkinSent: false,
        resolvedAt: Not(IsNull()),
      },
    });

    for (const issue of resolvedIssues) {
      const checkinDelay = this.getCheckinDelay(issue.urgency);
      const checkinDue = new Date(
        new Date(issue.resolvedAt).getTime() + checkinDelay,
      );

      if (now < checkinDue) continue;

      const reporter = await this.membersRepo.findOne({
        where: {
          clerkUserId: issue.reportedByClerkId,
          buildingId: issue.buildingId,
          status: MemberStatus.APPROVED,
        },
      });

      if (reporter?.phone) {
        try {
          await this.whatsappService.sendMessage(
            reporter.phone,
            `Vera: A ocorrência "${issue.title}" foi marcada como resolvida. O problema ficou mesmo resolvido?\n\nResponda *Sim* ou *Não*.`,
          );
          this.logger.log(`Check-in sent for issue "${issue.title}"`);
        } catch (err) {
          this.logger.error(`Failed to send check-in: ${err.message}`);
        }
      }

      issue.checkinSent = true;
      await this.issuesRepo.save(issue);
    }
  }

  private getCheckinDelay(urgency: IssueUrgency): number {
    const days =
      urgency === IssueUrgency.CRITICAL
        ? 3
        : urgency === IssueUrgency.NORMAL
          ? 7
          : 14;
    return days * 24 * 60 * 60 * 1000;
  }
}
