import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ManagementCompany } from './entities/management-company.entity';
import { CompaniesService } from './companies.service';
import { CompaniesController } from './companies.controller';
import { AdminTokenGuard } from '../auth/admin-token.guard';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([ManagementCompany]), AuthModule],
  controllers: [CompaniesController],
  providers: [CompaniesService, AdminTokenGuard],
  exports: [CompaniesService],
})
export class CompaniesModule {}
