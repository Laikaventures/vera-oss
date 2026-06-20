import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Twilio } from 'twilio';

@Injectable()
export class WhatsappService {
  private client: Twilio | null = null;
  private fromNumber: string;
  private sid: string;
  private token: string;
  private readonly logger = new Logger(WhatsappService.name);

  constructor(private configService: ConfigService) {
    const sid = this.configService.get<string>('TWILIO_ACCOUNT_SID') || '';
    const token = this.configService.get<string>('TWILIO_AUTH_TOKEN') || '';
    this.sid = sid;
    this.token = token;
    this.fromNumber =
      this.configService.get<string>('TWILIO_WHATSAPP_NUMBER') || '';

    if (sid && token) {
      this.client = new Twilio(sid, token);
    }
  }

  async sendMessage(to: string, body: string): Promise<void> {
    if (!this.client) {
      this.logger.warn('Twilio not configured — skipping WhatsApp message');
      return;
    }

    const toNumber = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`;
    const fromNumber = this.fromNumber.startsWith('whatsapp:')
      ? this.fromNumber
      : `whatsapp:${this.fromNumber}`;

    await this.client.messages.create({
      body,
      from: fromNumber,
      to: toNumber,
    });
  }

  getAccountSid(): string { return this.sid; }
  getAuthToken(): string { return this.token; }

  /** The E.164 number condóminos message to talk to Vera (empty if unset). */
  getNumber(): string {
    return this.fromNumber.replace('whatsapp:', '');
  }
}
