import { Module } from '@nestjs/common';
import { ClerkGuard } from './clerk.guard';
import { MembershipGuard } from './membership.guard';
import { RepresentanteGuard } from './representante.guard';

@Module({
  providers: [ClerkGuard, MembershipGuard, RepresentanteGuard],
  exports: [ClerkGuard, MembershipGuard, RepresentanteGuard],
})
export class AuthModule {}
