import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThanOrEqual, Repository } from 'typeorm';
import { LegalDeadline } from './entities/legal-deadline.entity';
import { Building } from '../buildings/entities/building.entity';
import { Member, MemberRole, MemberStatus } from '../members/entities/member.entity';
import { WeatherService } from './weather.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';

@Injectable()
export class ComplianceService {
  private readonly logger = new Logger(ComplianceService.name);

  constructor(
    @InjectRepository(LegalDeadline)
    private deadlinesRepo: Repository<LegalDeadline>,
    @InjectRepository(Building)
    private buildingsRepo: Repository<Building>,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    private weatherService: WeatherService,
    private whatsappService: WhatsappService,
  ) {}

  async createDeadline(
    buildingId: string,
    data: { title: string; description?: string; lastDate?: string; nextDue: string; frequencyMonths?: number },
  ): Promise<LegalDeadline> {
    const deadline = this.deadlinesRepo.create({
      buildingId,
      title: data.title,
      description: data.description,
      lastDate: data.lastDate,
      nextDue: data.nextDue,
      frequencyMonths: data.frequencyMonths || 12,
    });
    return this.deadlinesRepo.save(deadline);
  }

  async findByBuilding(buildingId: string): Promise<LegalDeadline[]> {
    return this.deadlinesRepo.find({
      where: { buildingId },
      order: { nextDue: 'ASC' },
    });
  }

  async deleteDeadline(id: string): Promise<void> {
    await this.deadlinesRepo.delete(id);
  }

  // Check legal deadlines daily at 8am
  @Cron('0 0 8 * * *')
  async checkDeadlines() {
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const due = await this.deadlinesRepo.find({
      where: {
        nextDue: LessThanOrEqual(in30Days.toISOString().split('T')[0]),
        alerted: false,
      },
    });

    for (const deadline of due) {
      try {
        const daysLeft = Math.ceil(
          (new Date(deadline.nextDue).getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
        );
        const msg = daysLeft < 0
          ? `Prazo legal EXCEDIDO: ${deadline.title} (era para ${new Date(deadline.nextDue).toLocaleDateString('pt-PT')}). A empresa de gestão é responsável por garantir o cumprimento.`
          : `Prazo legal a aproximar-se: ${deadline.title} em ${daysLeft} dias (${new Date(deadline.nextDue).toLocaleDateString('pt-PT')}).`;

        await this.notifyRepresentantes(deadline.buildingId, msg);
        deadline.alerted = true;
        await this.deadlinesRepo.save(deadline);
        this.logger.log(`Deadline alert sent: ${deadline.title}`);
      } catch (err) {
        this.logger.error(`Deadline alert failed: ${err.message}`);
      }
    }
  }

  // Check weather daily at 7am
  @Cron('0 0 7 * * *')
  async checkWeather() {
    const buildings = await this.buildingsRepo.find();

    for (const building of buildings) {
      const locality = building.concelho || building.freguesia;
      if (!locality) continue;

      try {
        const geo = await this.weatherService.geocode(locality);
        if (!geo) continue;

        const weather = await this.weatherService.checkSevereWeather(geo.lat, geo.lon);
        if (weather?.severe) {
          await this.notifyRepresentantes(
            building.id,
            `Alerta meteorológico para ${locality}: ${weather.reason}. Recomendamos verificar infiltrações, telhado e zonas comuns, e avisar os condóminos.`,
          );
          this.logger.log(`Weather alert sent for ${building.id}: ${weather.reason}`);
        }
      } catch (err) {
        this.logger.error(`Weather check failed for building ${building.id}: ${err.message}`);
      }
    }
  }

  private async notifyRepresentantes(buildingId: string, message: string): Promise<void> {
    const reps = await this.membersRepo.find({
      where: { buildingId, role: MemberRole.REPRESENTANTE, status: MemberStatus.APPROVED },
    });
    for (const rep of reps) {
      if (rep.phone) {
        try {
          await this.whatsappService.sendMessage(rep.phone, `Vera: ${message}`);
        } catch {}
      }
    }
  }
}
