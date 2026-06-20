import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { BuildingsService } from './buildings.service';
import { CreateBuildingDto } from './dto/create-building.dto';
import { UpdateBuildingDto } from './dto/update-building.dto';
import { ClerkGuard } from '../auth/clerk.guard';
import { MembershipGuard } from '../auth/membership.guard';
import { RepresentanteGuard } from '../auth/representante.guard';
import { ClerkUser } from '../auth/clerk-user.decorator';

@Controller('buildings')
@UseGuards(ClerkGuard, MembershipGuard)
export class BuildingsController {
  constructor(private readonly buildingsService: BuildingsService) {}

  // Creating a building is free — it starts the 7-day card-free trial.
  @Post()
  create(@Body() dto: CreateBuildingDto, @ClerkUser() userId: string) {
    return this.buildingsService.create(dto, userId);
  }

  @Get()
  findByUser(@ClerkUser() userId: string) {
    return this.buildingsService.findByUser(userId);
  }

  @Get('dashboard')
  getDashboard(@ClerkUser() userId: string) {
    return this.buildingsService.getDashboard(userId);
  }

  @Get(':id/empresa-score')
  getEmpresaScore(@Param('id') id: string) {
    return this.buildingsService.getEmpresaScore(id);
  }

  @Get(':id')
  findById(@Param('id') id: string, @ClerkUser() userId: string) {
    return this.buildingsService.getBuildingDetail(id, userId);
  }

  // A condómino nudges the representante to renew an expired plan.
  @Post(':id/notify-representante')
  notifyRepresentante(
    @Param('id') id: string,
    @Body() body: { fromName?: string },
  ) {
    return this.buildingsService.notifyRepresentante(id, body?.fromName);
  }

  // Minimal preview for the join flow — no empresa contacts / invite code.
  @Get('invite/:code')
  findByInviteCode(@Param('code') code: string) {
    return this.buildingsService.getInvitePreview(code);
  }

  // Representante-only below. Body is whitelisted to editable fields only
  // (strips unknown keys like inviteCode → no mass assignment).
  @Patch(':id')
  @UseGuards(RepresentanteGuard)
  updateBuilding(
    @Param('id') id: string,
    @Body(new ValidationPipe({ whitelist: true, transform: true }))
    dto: UpdateBuildingDto,
  ) {
    return this.buildingsService.update(id, dto);
  }

  @Post(':id/regenerate-invite')
  @UseGuards(RepresentanteGuard)
  regenerateInvite(@Param('id') id: string) {
    return this.buildingsService.regenerateInviteCode(id);
  }

  @Delete(':id')
  @UseGuards(RepresentanteGuard)
  deleteBuilding(@Param('id') id: string) {
    return this.buildingsService.deleteBuilding(id);
  }
}
