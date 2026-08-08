import {
  Body,
  Controller,
  ForbiddenException,
  Headers,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { validateRequest } from 'twilio';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

/** Twilio media lives on *.twilio.com over https — block anything else (SSRF). */
function isTwilioMediaUrl(u?: string): boolean {
  if (!u) return false;
  try {
    const url = new URL(u);
    return url.protocol === 'https:' && /(^|\.)twilio\.com$/.test(url.hostname);
  } catch {
    return false;
  }
}
import { WhatsappService } from './whatsapp.service';
import { AiService } from '../ai/ai.service';
import { IssuesService } from '../issues/issues.service';
import { EmailsService } from '../emails/emails.service';
import { BuildingsService } from '../buildings/buildings.service';
import { Member, MemberStatus } from '../members/entities/member.entity';
import { Building } from '../buildings/entities/building.entity';
import { PendingStateService } from './pending-state.service';

interface PendingIssue {
  title: string;
  description: string;
  location: string | null;
  urgency: 'critical' | 'normal' | 'low';
  buildingId: string;
  clerkUserId: string;
}

@Controller('webhooks')
export class WhatsappController {
  constructor(
    private whatsappService: WhatsappService,
    private aiService: AiService,
    private issuesService: IssuesService,
    private emailsService: EmailsService,
    private buildingsService: BuildingsService,
    private pendingState: PendingStateService,
    @InjectRepository(Member)
    private membersRepo: Repository<Member>,
    @InjectRepository(Building)
    private buildingsRepo: Repository<Building>,
  ) {}

  @Post('whatsapp')
  async handleIncoming(
    @Body() body: { From: string; Body: string; NumMedia?: string; MediaUrl0?: string; MediaContentType0?: string },
    @Req() req: Request,
    @Headers('x-twilio-signature') signature: string,
    @Res() res: Response,
  ) {
    this.verifyTwilioSignature(req, signature, body);

    const phone = body.From.replace('whatsapp:', '');
    let message = body.Body?.trim() || '';

    // Transcribe voice notes (only from Twilio-hosted media — SSRF guard)
    if (
      body.NumMedia &&
      parseInt(body.NumMedia) > 0 &&
      isTwilioMediaUrl(body.MediaUrl0)
    ) {
      const contentType = body.MediaContentType0 || '';
      if (contentType.startsWith('audio/')) {
        try {
          const twilioSid = this.whatsappService.getAccountSid();
          const twilioToken = this.whatsappService.getAuthToken();
          const transcription = await this.aiService.transcribeAudio(
            body.MediaUrl0!,
            twilioSid,
            twilioToken,
          );
          message = transcription;
          await this.whatsappService.sendMessage(
            body.From,
            `Entendi: "${transcription}"`,
          );
        } catch (err) {
          console.error('Audio transcription error:', err);
          await this.whatsappService.sendMessage(
            body.From,
            'Não consegui ouvir a mensagem de voz. Pode escrever o problema por texto?',
          );
          return res.status(200).send('OK');
        }
      }
    }

    const member = await this.membersRepo.findOne({
      where: { phone, status: MemberStatus.APPROVED },
    });

    if (!member) {
      await this.whatsappService.sendMessage(
        body.From,
        'Não encontrei o seu número registado. Registe-se em Vera e adicione o seu telefone ao perfil primeiro.',
      );
      return res.status(200).send('OK');
    }

    const building = await this.buildingsRepo.findOne({
      where: { id: member.buildingId },
    });

    if (!building) {
      await this.whatsappService.sendMessage(
        body.From,
        'Não foi possível encontrar o seu prédio. Contacte o representante.',
      );
      return res.status(200).send('OK');
    }

    // Handle additional context/photos
    if (this.pendingState.hasContext(phone)) {
      const ctx = this.pendingState.getContext(phone)!;
      const lower = message.toLowerCase();

      if (lower === 'avançar' || lower === 'avancar' || lower === 'av') {
        this.pendingState.deleteContext(phone);
        await this.draftAndPreviewEmail(body.From, phone, ctx.issueId, building);
      } else {
        // Save photos if sent (only from Twilio-hosted media — SSRF guard)
        if (
          body.NumMedia &&
          parseInt(body.NumMedia) > 0 &&
          isTwilioMediaUrl(body.MediaUrl0)
        ) {
          const contentType = body.MediaContentType0 || '';
          if (contentType.startsWith('image/')) {
            try {
              const twilioSid = this.whatsappService.getAccountSid();
              const twilioToken = this.whatsappService.getAuthToken();
              const imgResponse = await fetch(body.MediaUrl0!, {
                headers: {
                  Authorization: 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64'),
                },
              });
              const imgBuffer = Buffer.from(await imgResponse.arrayBuffer());
              const ext = contentType.includes('png') ? '.png' : '.jpg';
              const filename = `wa-${Date.now()}${ext}`;
              const fs = require('fs');
              const path = require('path');
              const uploadDir = path.join(process.cwd(), 'uploads');
              if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
              fs.writeFileSync(path.join(uploadDir, filename), imgBuffer);
              await this.issuesService.addPhotos(ctx.issueId, [`/uploads/${filename}`]);
              await this.whatsappService.sendMessage(
                body.From,
                'Foto adicionada. Envie mais fotos/detalhes ou responda *Avançar* para redigir o email.',
              );
            } catch (err) {
              console.error('Photo download error:', err);
              await this.whatsappService.sendMessage(
                body.From,
                'Não consegui guardar a foto. Envie detalhes por texto ou responda *Avançar*.',
              );
            }
            return res.status(200).send('OK');
          }
        }

        // Save text as comment
        if (message) {
          await this.issuesService.addComment(
            ctx.issueId,
            member.clerkUserId,
            member.name || 'Condómino',
            message,
          );
        }
        await this.whatsappService.sendMessage(
          body.From,
          'Informação adicionada. Envie mais detalhes, fotos, ou responda *Avançar* para redigir o email.',
        );
      }
      return res.status(200).send('OK');
    }

    // Handle email approval
    if (this.pendingState.hasEmailApproval(phone)) {
      const lower = message.toLowerCase();
      const emailId = this.pendingState.getEmailApproval(phone)!;

      if (lower === 'enviar' || lower === 'sim' || lower === 's') {
        this.pendingState.deleteEmailApproval(phone);
        try {
          await this.emailsService.send(emailId);
          await this.whatsappService.sendMessage(
            body.From,
            'Email enviado à empresa de gestão. Vou acompanhar a entrega e leitura.',
          );
        } catch {
          await this.whatsappService.sendMessage(
            body.From,
            'Erro ao enviar o email. Pode rever e enviar pela app web.',
          );
        }
      } else if (lower === 'não' || lower === 'nao' || lower === 'n' || lower === 'no') {
        this.pendingState.deleteEmailApproval(phone);
        await this.whatsappService.sendMessage(
          body.From,
          'Email guardado como rascunho. Pode editá-lo e enviar pela app web.',
        );
      } else {
        await this.whatsappService.sendMessage(
          body.From,
          'Responda *Enviar* para enviar o email ou *Não* para guardar como rascunho.',
        );
      }
      return res.status(200).send('OK');
    }

    // Handle issue confirmation
    if (this.pendingState.hasIssueConfirmation(phone)) {
      const lower = message.toLowerCase();
      if (lower === 'sim' || lower === 's' || lower === 'yes') {
        const pending = this.pendingState.getIssueConfirmation(phone)!;
        this.pendingState.deleteIssueConfirmation(phone);

        const issue = await this.issuesService.create(
          pending.buildingId,
          {
            title: pending.title,
            description: pending.description,
            location: pending.location || undefined,
            urgency: pending.urgency as any,
          },
          pending.clerkUserId,
        );

        if (building.empresaEmail) {
          this.pendingState.setContext(phone, { issueId: issue.id, buildingId: building.id });
          await this.whatsappService.sendMessage(
            body.From,
            `Ocorrência registada: *${issue.title}*\n\nQuer adicionar mais detalhes ou enviar fotos para enriquecer o email à empresa?\n\nEnvie agora ou responda *Avançar* para redigir o email.`,
          );
        } else {
          await this.whatsappService.sendMessage(
            body.From,
            `Ocorrência registada: *${issue.title}*\nUrgência: ${issue.urgency}`,
          );
        }
      } else if (lower === 'não' || lower === 'nao' || lower === 'n' || lower === 'no') {
        this.pendingState.deleteIssueConfirmation(phone);
        await this.whatsappService.sendMessage(
          body.From,
          'Ocorrência cancelada. Envie uma nova mensagem para reportar outro problema.',
        );
      } else {
        await this.whatsappService.sendMessage(
          body.From,
          'Responda "Sim" para confirmar ou "Não" para cancelar.',
        );
      }
      return res.status(200).send('OK');
    }

    // New issue report
    try {
      const parsed = await this.aiService.parseWhatsAppMessage(message);

      if (!parsed.isIssue) {
        await this.whatsappService.sendMessage(
          body.From,
          'Olá! Sou a Vera. Para reportar um problema no prédio, descreva o que se passa. Por exemplo: "o elevador está avariado" ou "há uma fuga de água na garagem".',
        );
        return res.status(200).send('OK');
      }

      this.pendingState.setIssueConfirmation(phone, {
        ...parsed,
        buildingId: building.id,
        clerkUserId: member.clerkUserId,
      });

      const urgencyLabels = {
        critical: 'Crítica',
        normal: 'Normal',
        low: 'Baixa',
      };

      await this.whatsappService.sendMessage(
        body.From,
        `Registei:\n\n*${parsed.title}*\n${parsed.description}${parsed.location ? `\nLocal: ${parsed.location}` : ''}\nUrgência: ${urgencyLabels[parsed.urgency]}\n\nCorreto? Responda *Sim* ou *Não*.`,
      );
    } catch {
      await this.whatsappService.sendMessage(
        body.From,
        'Não consegui interpretar a sua mensagem. Tente descrever o problema de outra forma.',
      );
    }

    return res.status(200).send('OK');
  }

  /**
   * Reject forged webhook calls: Twilio signs each request with the account
   * auth token. Skipped under test (the suite can't sign) and when no token is
   * configured. The signed URL must match the webhook URL set in Twilio — set
   * TWILIO_WHATSAPP_WEBHOOK_URL to that exact value (otherwise we reconstruct it
   * from the forwarded host).
   */
  private verifyTwilioSignature(
    req: Request,
    signature: string,
    params: Record<string, any>,
  ): void {
    if (process.env.NODE_ENV === 'test') return;
    const token = this.whatsappService.getAuthToken();
    if (!token) {
      throw new ForbiddenException('Webhook Twilio não configurado — defina TWILIO_AUTH_TOKEN');
    }

    const url =
      process.env.TWILIO_WHATSAPP_WEBHOOK_URL ||
      `https://${req.headers.host}${(req as any).originalUrl}`;

    const ok = validateRequest(token, signature || '', url, params || {});
    if (!ok) {
      throw new ForbiddenException('Assinatura Twilio inválida');
    }
  }

  private async draftAndPreviewEmail(
    whatsappFrom: string,
    phone: string,
    issueId: string,
    building: Building,
  ) {
    try {
      const issue = await this.issuesService.findById(issueId);
      const comments = await this.issuesService.getComments(issueId);
      const extraContext = comments.map((c) => c.content).join('\n');

      const draft = await this.aiService.draftEmail({
        buildingAddress: building.address,
        empresaName: building.empresaName || 'Empresa de gestão',
        issueTitle: issue.title,
        issueDescription: issue.description + (extraContext ? `\n\nDetalhes adicionais: ${extraContext}` : ''),
        issueLocation: issue.location,
        issueUrgency: issue.urgency,
        followupNumber: 0,
      });

      const email = await this.emailsService.createDraft(
        issueId,
        draft.subject,
        draft.bodyHtml,
        building.empresaEmail,
        false,
        0,
      );

      const plainBody = draft.bodyHtml
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 800);

      this.pendingState.setEmailApproval(phone, email.id);

      await this.whatsappService.sendMessage(
        whatsappFrom,
        `*Email redigido pela Vera:*\n\n*Assunto:* ${draft.subject}\n*Para:* ${building.empresaEmail}\n\n${plainBody}\n\nResponda *Enviar* para enviar ou *Não* para guardar como rascunho.`,
      );
    } catch (err) {
      console.error('Email draft error:', err);
      await this.whatsappService.sendMessage(
        whatsappFrom,
        'Ocorrência registada. Houve um erro a redigir o email. Pode gerar pela app web.',
      );
    }
  }
}
