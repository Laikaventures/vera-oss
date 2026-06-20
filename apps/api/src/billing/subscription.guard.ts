import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { BillingService } from './billing.service';

/**
 * Requires the authenticated user to have an active subscription or trial.
 * Runs after ClerkGuard (which sets req.clerkUserId). Throws 402 Payment
 * Required when there is no active plan, so the client can redirect to checkout.
 */
@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private billing: BillingService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const status = await this.billing.getStatus(req.clerkUserId);
    if (!status.active) {
      throw new HttpException(
        { statusCode: 402, message: 'Subscrição necessária', code: 'subscription_required' },
        402,
      );
    }
    return true;
  }
}
