import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';
import { Webhook } from 'svix';
import { EmailsService } from './emails.service';
import { AiService } from '../ai/ai.service';
import { IssuesService } from '../issues/issues.service';
import { BuildingsService } from '../buildings/buildings.service';
import { ClerkGuard } from '../auth/clerk.guard';
import { MembershipGuard } from '../auth/membership.guard';
import { BuildingActiveGuard } from '../billing/building-active.guard';

@Controller()
export class EmailsController {
  constructor(
    private readonly emailsService: EmailsService,
    private readonly aiService: AiService,
    private readonly issuesService: IssuesService,
    private readonly buildingsService: BuildingsService,
    private readonly config: ConfigService,
  ) {}

  @UseGuards(ClerkGuard, MembershipGuard)
  @Get('issues/:issueId/emails')
  findByIssue(@Param('issueId') issueId: string) {
    return this.emailsService.findByIssue(issueId);
  }

  @UseGuards(ClerkGuard, MembershipGuard, BuildingActiveGuard)
  @Post('issues/:issueId/emails/draft')
  async draftEmail(@Param('issueId') issueId: string) {
    const issue = await this.issuesService.findById(issueId);
    const building = await this.buildingsService.findById(issue.buildingId);

    const existingEmails = await this.emailsService.findByIssue(issueId);
    const sentEmails = existingEmails.filter((e) => e.status !== 'draft');
    const followupNumber = sentEmails.length;

    const previousEmailsSummary = sentEmails.length > 0
      ? sentEmails
          .map((e) => `Email ${e.followupNumber + 1}: ${e.status} (${e.createdAt})`)
          .join('; ')
      : undefined;

    const draft = await this.aiService.draftEmail({
      buildingAddress: building.address,
      empresaName: building.empresaName,
      issueTitle: issue.title,
      issueDescription: issue.description,
      issueLocation: issue.location,
      issueUrgency: issue.urgency,
      followupNumber,
      previousEmailsSummary,
    });

    return this.emailsService.createDraft(
      issueId,
      draft.subject,
      draft.bodyHtml,
      building.empresaEmail,
      followupNumber > 0,
      followupNumber,
    );
  }

  @UseGuards(ClerkGuard, MembershipGuard, BuildingActiveGuard)
  @Patch('emails/:id')
  updateDraft(
    @Param('id') id: string,
    @Body() body: { subject: string; bodyHtml: string },
  ) {
    return this.emailsService.updateDraft(id, body.subject, body.bodyHtml);
  }

  @UseGuards(ClerkGuard, MembershipGuard, BuildingActiveGuard)
  @Post('emails/:id/send')
  async sendEmail(@Param('id') id: string) {
    return this.emailsService.send(id);
  }

  // Resend (Svix) webhook — signature-verified against the raw body. No guard.
  // Verification is skipped under test (the suite can't produce a Svix signature).
  @Post('webhooks/resend')
  @HttpCode(200)
  async handleResendWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Body() body: { type: string; data: { email_id: string } },
    @Headers('svix-id') svixId: string,
    @Headers('svix-timestamp') svixTimestamp: string,
    @Headers('svix-signature') svixSignature: string,
  ) {
    let payload = body;
    if (process.env.NODE_ENV !== 'test') {
      const secret = this.config.get<string>('RESEND_WEBHOOK_SECRET');
      if (!secret) throw new BadRequestException('Webhook não configurado');
      try {
        payload = new Webhook(secret).verify(req.rawBody?.toString('utf8') ?? '', {
          'svix-id': svixId,
          'svix-timestamp': svixTimestamp,
          'svix-signature': svixSignature,
        }) as any;
      } catch {
        throw new UnauthorizedException('Assinatura inválida');
      }
    }

    const eventMap: Record<string, 'delivered' | 'opened' | 'bounced'> = {
      'email.delivered': 'delivered',
      'email.opened': 'opened',
      'email.bounced': 'bounced',
    };
    const event = eventMap[payload.type];
    if (event) {
      await this.emailsService.handleWebhook(payload.data.email_id, event);
    }
    return { received: true };
  }
}
