import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { WhatsappService } from './whatsapp.service';
import { Member, MemberStatus } from '../members/entities/member.entity';
import { Building } from '../buildings/entities/building.entity';
import { Issue, IssueStatus } from '../issues/entities/issue.entity';

@Injectable()
export class OnboardingService {
  private readonly logger = new Logger(OnboardingService.name);

  constructor(
    private whatsappService: WhatsappService,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    @InjectRepository(Building)
    private buildingsRepo: Repository<Building>,
    @InjectRepository(Issue)
    private issuesRepo: Repository<Issue>,
  ) {}

  async onboardMember(memberId: string): Promise<void> {
    const member = await this.membersRepo.findOne({
      where: { id: memberId },
    });
    if (!member?.phone) return;

    const building = await this.buildingsRepo.findOne({
      where: { id: member.buildingId },
    });
    if (!building) return;

    const openIssues = await this.issuesRepo.count({
      where: { buildingId: building.id, status: Not(IssueStatus.RESOLVED) },
    });

    const step1 = `Olá${member.name ? ` ${member.name}` : ''}! 👋 Sou a *Vera*, a assistente do condomínio *${building.name || building.address}*.\n\nVou ajudar a manter a empresa de gestão responsável. Sempre que houver um problema no prédio, trato da comunicação formal.`;

    await this.whatsappService.sendMessage(member.phone, step1);
    await this.delay(2000);

    let step2 = `*Como funciona:*\n\n1️⃣ Envie-me uma mensagem a descrever o problema (pode incluir fotos)\n2️⃣ Eu confirmo os detalhes consigo\n3️⃣ Redijo um email formal para a empresa de gestão\n4️⃣ Acompanho até haver resposta`;

    if (!member.fracao) {
      step2 += '\n\n📝 Para começar, pode dizer-me qual é a sua fração? (ex: "2º Esquerdo")';
    }

    await this.whatsappService.sendMessage(member.phone, step2);
    await this.delay(2000);

    let step3 = '';
    if (openIssues > 0) {
      step3 = `📋 Neste momento há *${openIssues} ocorrência${openIssues !== 1 ? 's' : ''} em aberto* no prédio.\n\nHá algum problema que queira reportar agora? Basta enviar-me uma mensagem!`;
    } else {
      step3 = `✨ De momento não há ocorrências em aberto no prédio. Se notar algum problema, basta enviar-me uma mensagem!`;
    }

    await this.whatsappService.sendMessage(member.phone, step3);

    this.logger.log(`Onboarding sent to ${member.name || member.phone}`);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
