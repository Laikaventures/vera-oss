import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Stripe from 'stripe';
import { Subscription } from './entities/subscription.entity';

const TRIAL_DAYS = 7;

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  private stripe: any = null;
  private readonly prices: Record<string, string>;

  constructor(
    @InjectRepository(Subscription)
    private repo: Repository<Subscription>,
    private config: ConfigService,
  ) {
    const key = this.config.get<string>('STRIPE_SECRET_KEY');
    if (key) this.stripe = new Stripe(key);
    this.prices = {
      monthly: this.config.get<string>('STRIPE_PRICE_MONTHLY') || '',
      yearly: this.config.get<string>('STRIPE_PRICE_YEARLY') || '',
      lifetime: this.config.get<string>('STRIPE_PRICE_LIFETIME') || '',
    };
  }

  async createCheckout(clerkUserId: string, plan: string, email?: string) {
    if (!this.stripe) {
      throw new ServiceUnavailableException('Pagamentos não configurados');
    }
    const price = this.prices[plan];
    if (!price) throw new BadRequestException('Plano inválido');

    const front =
      this.config.get<string>('FRONTEND_URL') || 'https://app.speakwithkora.ai';
    const lifetime = plan === 'lifetime';

    // The 7-day trial is app-managed and already spent by the time the user
    // reaches checkout, so we charge immediately — no Stripe-side trial.
    const session = await this.stripe.checkout.sessions.create({
      mode: lifetime ? 'payment' : 'subscription',
      line_items: [{ price, quantity: 1 }],
      client_reference_id: clerkUserId,
      customer_email: email || undefined,
      allow_promotion_codes: true,
      success_url: `${front}/dashboard?sub=success`,
      cancel_url: `${front}/#preços`,
    } as any);

    return { url: session.url };
  }

  /** A paid plan is always active; a trial only until it expires. */
  private isActive(sub: Subscription | null): boolean {
    if (!sub) return false;
    if (sub.status === 'active' || sub.status === 'lifetime') return true;
    if (sub.status === 'trialing') {
      return !!sub.trialEndsAt && new Date(sub.trialEndsAt).getTime() > Date.now();
    }
    return false;
  }

  async getStatus(clerkUserId: string) {
    const sub = await this.repo.findOne({ where: { clerkUserId } });
    if (!sub) {
      return { active: false, status: 'none', plan: null, trialEndsAt: null };
    }
    return {
      active: this.isActive(sub),
      status: sub.status,
      plan: sub.plan,
      currentPeriodEnd: sub.currentPeriodEnd,
      trialEndsAt: sub.trialEndsAt ?? null,
    };
  }

  /**
   * Start the 7-day card-free trial the first time a user creates a building.
   * No-op if they already have any plan (trial in progress, paid, or lifetime),
   * so a returning representante is never handed a fresh trial.
   */
  async startTrial(clerkUserId: string): Promise<void> {
    const existing = await this.repo.findOne({ where: { clerkUserId } });
    if (existing && existing.status !== 'none') return;
    const trialEndsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 60 * 60 * 1000);
    await this.upsert(clerkUserId, {
      status: 'trialing',
      plan: 'trial',
      trialEndsAt,
    });
  }

  constructEvent(rawBody: Buffer, signature: string): any {
    const secret = this.config.get<string>('STRIPE_WEBHOOK_SECRET');
    if (!this.stripe || !secret) {
      throw new BadRequestException('Webhook não configurado');
    }
    return this.stripe.webhooks.constructEvent(rawBody, signature, secret);
  }

  async handleEvent(event: any): Promise<void> {
    try {
      if (event.type === 'checkout.session.completed') {
        const s = event.data.object as any;
        const clerkUserId = s.client_reference_id;
        if (!clerkUserId) return;
        if (s.mode === 'payment') {
          await this.upsert(clerkUserId, {
            status: 'lifetime',
            plan: 'lifetime',
            stripeCustomerId: s.customer,
          });
        } else if (s.subscription && this.stripe) {
          const sub: any = await this.stripe.subscriptions.retrieve(
            s.subscription,
          );
          await this.upsert(clerkUserId, {
            status: sub.status,
            plan: this.planFromPrice(sub.items?.data?.[0]?.price?.id),
            stripeCustomerId: s.customer,
            stripeSubscriptionId: sub.id,
            currentPeriodEnd: sub.current_period_end
              ? new Date(sub.current_period_end * 1000)
              : undefined,
            trialEndsAt: sub.trial_end
              ? new Date(sub.trial_end * 1000)
              : undefined,
          });
        }
      } else if (
        event.type === 'customer.subscription.updated' ||
        event.type === 'customer.subscription.deleted'
      ) {
        const sub = event.data.object as any;
        const existing = await this.repo.findOne({
          where: { stripeSubscriptionId: sub.id },
        });
        if (existing) {
          existing.status = event.type.endsWith('deleted')
            ? 'canceled'
            : sub.status;
          if (sub.current_period_end) {
            existing.currentPeriodEnd = new Date(sub.current_period_end * 1000);
          }
          await this.repo.save(existing);
        }
      }
    } catch (err: any) {
      this.logger.error(`Webhook handling failed: ${err?.message}`);
    }
  }

  private planFromPrice(priceId?: string): string | undefined {
    if (!priceId) return undefined;
    for (const [plan, id] of Object.entries(this.prices)) {
      if (id === priceId) return plan;
    }
    return undefined;
  }

  private async upsert(
    clerkUserId: string,
    data: Partial<Subscription>,
  ): Promise<void> {
    let sub = await this.repo.findOne({ where: { clerkUserId } });
    if (!sub) sub = this.repo.create({ clerkUserId });
    Object.assign(sub, data);
    await this.repo.save(sub);
  }
}
