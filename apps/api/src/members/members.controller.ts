import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { MembersService } from './members.service';
import { JoinBuildingDto } from './dto/join-building.dto';
import { ClerkGuard } from '../auth/clerk.guard';
import { MembershipGuard } from '../auth/membership.guard';
import { ClerkUser } from '../auth/clerk-user.decorator';
import { OnboardingService } from '../whatsapp/onboarding.service';

@Controller()
@UseGuards(ClerkGuard, MembershipGuard)
export class MembersController {
  constructor(
    private readonly membersService: MembersService,
    private readonly onboardingService: OnboardingService,
  ) {}

  @Post('members/join')
  requestJoin(@Body() dto: JoinBuildingDto, @ClerkUser() userId: string) {
    return this.membersService.requestJoin(dto, userId);
  }

  @Patch('members/:id/approve')
  async approve(@Param('id') id: string, @ClerkUser() userId: string) {
    const member = await this.membersService.approve(id, userId);
    this.onboardingService.onboardMember(member.id).catch(() => {});
    return member;
  }

  @Patch('members/:id/reject')
  reject(@Param('id') id: string, @ClerkUser() userId: string) {
    return this.membersService.reject(id, userId);
  }

  @Patch('members/:id/promote')
  promote(@Param('id') id: string, @ClerkUser() userId: string) {
    return this.membersService.promote(id, userId);
  }

  @Get('buildings/:buildingId/members')
  findByBuilding(
    @Param('buildingId') buildingId: string,
    @ClerkUser() userId: string,
  ) {
    return this.membersService.findByBuilding(buildingId, userId);
  }

  @Get('members/me')
  findMyMemberships(@ClerkUser() userId: string) {
    return this.membersService.findByUser(userId);
  }

  @Patch('members/:id/profile')
  updateProfile(
    @Param('id') id: string,
    @ClerkUser() userId: string,
    @Body() body: { name?: string; email?: string; phone?: string; fracao?: string; ownershipType?: string; permilagem?: number },
  ) {
    return this.membersService.updateProfile(id, userId, body);
  }
}
