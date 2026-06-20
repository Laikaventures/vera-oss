import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ComplianceService } from './compliance.service';
import { ClerkGuard } from '../auth/clerk.guard';
import { MembershipGuard } from '../auth/membership.guard';

@Controller()
@UseGuards(ClerkGuard, MembershipGuard)
export class ComplianceController {
  constructor(private readonly complianceService: ComplianceService) {}

  @Get('buildings/:buildingId/deadlines')
  findByBuilding(@Param('buildingId') buildingId: string) {
    return this.complianceService.findByBuilding(buildingId);
  }

  @Post('buildings/:buildingId/deadlines')
  create(
    @Param('buildingId') buildingId: string,
    @Body() body: { title: string; description?: string; lastDate?: string; nextDue: string; frequencyMonths?: number },
  ) {
    return this.complianceService.createDeadline(buildingId, body);
  }

  @Delete('deadlines/:id')
  delete(@Param('id') id: string) {
    return this.complianceService.deleteDeadline(id);
  }
}
