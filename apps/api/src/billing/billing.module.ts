import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Subscription } from './entities/subscription.entity';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { SubscriptionGuard } from './subscription.guard';
import { BuildingActiveGuard } from './building-active.guard';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Subscription]), AuthModule],
  controllers: [BillingController],
  providers: [BillingService, SubscriptionGuard, BuildingActiveGuard],
  exports: [BillingService, SubscriptionGuard, BuildingActiveGuard],
})
export class BillingModule {}
