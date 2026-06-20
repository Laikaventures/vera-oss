import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Email } from './entities/email.entity';
import { Issue } from '../issues/entities/issue.entity';
import { Building } from '../buildings/entities/building.entity';
import { Member } from '../members/entities/member.entity';
import { EmailsService } from './emails.service';
import { EmailsController } from './emails.controller';
import { FollowupScheduler } from './followup.scheduler';
import { DigestScheduler } from './digest.scheduler';
import { AuthModule } from '../auth/auth.module';
import { AiModule } from '../ai/ai.module';
import { IssuesModule } from '../issues/issues.module';
import { BuildingsModule } from '../buildings/buildings.module';
import { BillingModule } from '../billing/billing.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Email, Issue, Building, Member]),
    AuthModule,
    AiModule,
    IssuesModule,
    BuildingsModule,
    BillingModule,
    forwardRef(() => WhatsappModule),
  ],
  controllers: [EmailsController],
  providers: [EmailsService, FollowupScheduler, DigestScheduler],
  exports: [EmailsService],
})
export class EmailsModule {}
