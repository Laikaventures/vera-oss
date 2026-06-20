import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Resend } from 'resend';
import sanitizeHtml from 'sanitize-html';
import { Email, EmailStatus } from './entities/email.entity';

// Outbound email bodies originate from an LLM fed user-controlled text, so they
// are untrusted: allow only safe formatting tags and http(s)/mailto links.
function sanitizeEmailHtml(html: string): string {
  return sanitizeHtml(html || '', {
    allowedTags: [
      'p', 'br', 'strong', 'em', 'b', 'i', 'u', 'ul', 'ol', 'li',
      'a', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'span',
    ],
    allowedAttributes: { a: ['href'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    disallowedTagsMode: 'discard',
  });
}

@Injectable()
export class EmailsService {
  private resend: Resend;

  constructor(
    @InjectRepository(Email)
    private emailsRepo: Repository<Email>,
    private configService: ConfigService,
  ) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (apiKey) {
      this.resend = new Resend(apiKey);
    }
  }

  /**
   * Append a footer making clear Vera contacts the empresa de gestão on behalf
   * of its client — the resident who reported — naming them. The empresa is not
   * a Vera user, so every outbound email must disclose on whose behalf it is
   * sent. Idempotent via a sentinel so it is added exactly once across the
   * draft + send paths, and survives draft edits.
   */
  private async withClientDisclaimer(
    bodyHtml: string,
    issueId: string,
  ): Promise<string> {
    if (!bodyHtml || bodyHtml.includes('vera-onbehalf')) return bodyHtml;

    // Strip any unsafe markup the model may have produced before we append our
    // trusted footer and send it from Vera's domain.
    bodyHtml = sanitizeEmailHtml(bodyHtml);

    const rows = await this.emailsRepo.manager.query(
      `SELECT b.address AS address, m.name AS name, m.role AS role
         FROM issues i
         JOIN buildings b ON b.id = i.building_id
         LEFT JOIN members m
           ON m.clerk_user_id = i.reported_by_clerk_id
          AND m.building_id = i.building_id
        WHERE i.id = $1
        LIMIT 1`,
      [issueId],
    );
    const r = rows?.[0] || {};
    const esc = (s: string) =>
      String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const address = r.address ? esc(r.address) : 'um prédio sob gestão';
    const roleLabel = r.role === 'representante' ? 'representante' : 'condómino';
    const who = r.name
      ? `${esc(r.name)}, ${roleLabel} do prédio sito em ${address}`
      : `um ${roleLabel} do prédio sito em ${address}`;

    const footer =
      `<p style="margin-top:24px;padding-top:12px;border-top:1px solid #e5e5e5;` +
      `font-size:12px;color:#666"><!--vera-onbehalf-->` +
      `Esta comunicação é enviada pela Vera em nome do seu cliente, ${who}. ` +
      `A Vera é uma plataforma ao serviço dos condóminos e atua exclusivamente ` +
      `em representação do seu cliente. Os dados de entrega e leitura são registados.</p>`;

    return bodyHtml + footer;
  }

  async createDraft(
    issueId: string,
    subject: string,
    bodyHtml: string,
    sentTo: string,
    isFollowup = false,
    followupNumber = 0,
  ): Promise<Email> {
    const email = this.emailsRepo.create({
      issueId,
      subject,
      bodyHtml: await this.withClientDisclaimer(bodyHtml, issueId),
      sentTo,
      status: EmailStatus.DRAFT,
      isFollowup,
      followupNumber,
    });
    return this.emailsRepo.save(email);
  }

  async findByIssue(issueId: string): Promise<Email[]> {
    return this.emailsRepo.find({
      where: { issueId },
      order: { createdAt: 'DESC' },
    });
  }

  async findById(id: string): Promise<Email> {
    const email = await this.emailsRepo.findOne({
      where: { id },
      relations: { issue: true },
    });
    if (!email) throw new NotFoundException('Email not found');
    return email;
  }

  async updateDraft(
    id: string,
    subject: string,
    bodyHtml: string,
  ): Promise<Email> {
    const email = await this.findById(id);
    if (email.status !== EmailStatus.DRAFT) {
      throw new Error('Only drafts can be edited');
    }
    email.subject = subject;
    email.bodyHtml = bodyHtml;
    return this.emailsRepo.save(email);
  }

  async send(id: string): Promise<Email> {
    const email = await this.findById(id);

    // Guarantee every outbound email states Vera is writing on behalf of its
    // client — even if the draft was edited or the AI omitted it (idempotent).
    email.bodyHtml = await this.withClientDisclaimer(email.bodyHtml, email.issueId);

    if (!this.resend) {
      throw new Error('Email sending not configured — set RESEND_API_KEY');
    }

    const fromAddress =
      this.configService.get<string>('RESEND_FROM_EMAIL') ||
      'vera@verasolves.ai';

    const ccList: string[] = [];
    if (email.issue) {
      const reporter = await this.emailsRepo.manager.query(
        'SELECT email FROM members WHERE clerk_user_id = $1 AND building_id = $2 LIMIT 1',
        [email.issue.reportedByClerkId, email.issue.buildingId],
      );
      if (reporter?.[0]?.email) ccList.push(reporter[0].email);
    }

    const attachments: Array<{ filename: string; content: Buffer }> = [];
    if (email.issue?.photoUrls?.length > 0) {
      const fs = require('fs');
      const path = require('path');
      for (const url of email.issue.photoUrls) {
        try {
          const filePath = path.join(process.cwd(), url);
          if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath);
            const filename = path.basename(filePath);
            attachments.push({ filename, content });
          }
        } catch {}
      }
    }

    const sendOptions: any = {
      from: `Vera <${fromAddress}>`,
      to: [email.sentTo],
      subject: email.subject,
      html: email.bodyHtml,
    };
    if (ccList.length > 0) sendOptions.cc = ccList;
    if (attachments.length > 0) sendOptions.attachments = attachments;

    const { data, error } = await this.resend.emails.send(sendOptions);

    if (error) {
      throw new Error(`Failed to send email: ${error.message}`);
    }

    email.status = EmailStatus.SENT;
    email.resendId = data.id;
    return this.emailsRepo.save(email);
  }

  async handleWebhook(
    resendId: string,
    event: 'delivered' | 'opened' | 'bounced',
  ): Promise<void> {
    const email = await this.emailsRepo.findOne({ where: { resendId } });
    if (!email) return;

    switch (event) {
      case 'delivered':
        email.status = EmailStatus.DELIVERED;
        email.deliveredAt = new Date();
        break;
      case 'opened':
        email.status = EmailStatus.OPENED;
        email.openedAt = new Date();
        break;
      case 'bounced':
        email.status = EmailStatus.BOUNCED;
        break;
    }

    await this.emailsRepo.save(email);
  }
}
