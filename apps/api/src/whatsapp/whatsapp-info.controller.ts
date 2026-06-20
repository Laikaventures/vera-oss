import { Controller, Get } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';

/**
 * Public info about the Vera WhatsApp line, used by the web app to render the
 * "Falar com a Vera" call-to-action. The number is the support contact people
 * message — not a secret — so this endpoint is unguarded.
 */
@Controller('whatsapp')
export class WhatsappInfoController {
  constructor(private readonly whatsapp: WhatsappService) {}

  @Get('number')
  number() {
    return { number: this.whatsapp.getNumber() };
  }
}
