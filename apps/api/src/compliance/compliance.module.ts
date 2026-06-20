import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LegalDeadline } from './entities/legal-deadline.entity';
import { Building } from '../buildings/entities/building.entity';
import { Member } from '../members/entities/member.entity';
import { ComplianceService } from './compliance.service';
import { ComplianceController } from './compliance.controller';
import { WeatherService } from './weather.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([LegalDeadline, Building, Member]),
    AuthModule,
  ],
  controllers: [ComplianceController],
  providers: [ComplianceService, WeatherService],
  exports: [ComplianceService],
})
export class ComplianceModule {}
