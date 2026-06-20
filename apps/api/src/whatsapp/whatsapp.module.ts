import { Module, forwardRef, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WhatsappService } from './whatsapp.service';
import { WhatsappController } from './whatsapp.controller';
import { WhatsappInfoController } from './whatsapp-info.controller';
import { WhatsappNotificationsService } from './whatsapp-notifications.service';
import { OnboardingService } from './onboarding.service';
import { PendingStateService } from './pending-state.service';
import { Member } from '../members/entities/member.entity';
import { Building } from '../buildings/entities/building.entity';
import { Issue } from '../issues/entities/issue.entity';
import { AiModule } from '../ai/ai.module';
import { IssuesModule } from '../issues/issues.module';
import { EmailsModule } from '../emails/emails.module';
import { BuildingsModule } from '../buildings/buildings.module';

@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([Member, Building, Issue]),
    AiModule,
    forwardRef(() => IssuesModule),
    forwardRef(() => EmailsModule),
    BuildingsModule,
  ],
  controllers: [WhatsappController, WhatsappInfoController],
  providers: [WhatsappService, WhatsappNotificationsService, OnboardingService, PendingStateService],
  exports: [WhatsappService, WhatsappNotificationsService, OnboardingService, PendingStateService],
})
export class WhatsappModule {}
