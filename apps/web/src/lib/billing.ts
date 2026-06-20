import api from './api';

/** Create a Stripe Checkout session for a plan and redirect to it. */
export async function startCheckout(plan: string): Promise<void> {
  const res = await api.post('/billing/checkout', { plan });
  if (res.data?.url) {
    window.location.href = res.data.url as string;
  }
}

export interface BillingStatus {
  active: boolean;
  status: string;
  plan: string | null;
  trialEndsAt?: string | null;
}

export async function getBillingStatus(): Promise<BillingStatus> {
  const res = await api.get('/billing/status');
  return res.data as BillingStatus;
}
