import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WhatsappService } from './whatsapp.service';
import { Member, MemberStatus } from '../members/entities/member.entity';

const statusLabels: Record<string, string> = {
  reported: 'Reportado',
  sent_to_empresa: 'Enviado à Empresa',
  waiting: 'Em Espera',
  in_progress: 'Em Resolução',
  resolved: 'Resolvido',
};

@Injectable()
export class WhatsappNotificationsService {
  constructor(
    private whatsappService: WhatsappService,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
  ) {}

  async notifyStatusChange(
    buildingId: string,
    issueTitle: string,
    newStatus: string,
  ): Promise<void> {
    const members = await this.membersRepo.find({
      where: { buildingId, status: MemberStatus.APPROVED },
    });

    const membersWithPhone = members.filter((m) => m.phone);
    const label = statusLabels[newStatus] || newStatus;

    for (const member of membersWithPhone) {
      await this.whatsappService.sendMessage(
        member.phone,
        `Vera: A ocorrência "${issueTitle}" mudou para: *${label}*`,
      );
    }
  }
}
