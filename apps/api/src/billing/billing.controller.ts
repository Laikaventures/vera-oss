import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { BillingService } from './billing.service';
import { ClerkGuard } from '../auth/clerk.guard';
import { ClerkUser } from '../auth/clerk-user.decorator';

@Controller()
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @UseGuards(ClerkGuard)
  @Post('billing/checkout')
  checkout(
    @ClerkUser() userId: string,
    @Body() body: { plan: string; email?: string },
  ) {
    return this.billing.createCheckout(userId, body.plan, body.email);
  }

  @UseGuards(ClerkGuard)
  @Get('billing/status')
  status(@ClerkUser() userId: string) {
    return this.billing.getStatus(userId);
  }

  // Stripe webhook — signature-verified against the raw body. No guard.
  @Post('webhooks/stripe')
  @HttpCode(200)
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('stripe-signature') signature: string,
  ) {
    const event = this.billing.constructEvent(req.rawBody as Buffer, signature);
    await this.billing.handleEvent(event);
    return { received: true };
  }
}
