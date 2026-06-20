import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Issue } from './entities/issue.entity';
import { Comment } from './entities/comment.entity';
import { IssuesService } from './issues.service';
import { IssuesController } from './issues.controller';
import { CheckinScheduler } from './checkin.scheduler';
import { AuthModule } from '../auth/auth.module';
import { AiModule } from '../ai/ai.module';
import { WhatsappModule } from '../whatsapp/whatsapp.module';
import { BillingModule } from '../billing/billing.module';
import { Member } from '../members/entities/member.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Issue, Comment, Member]),
    AuthModule,
    AiModule,
    forwardRef(() => WhatsappModule),
    BillingModule,
  ],
  controllers: [IssuesController],
  providers: [IssuesService, CheckinScheduler],
  exports: [IssuesService],
})
export class IssuesModule {}
