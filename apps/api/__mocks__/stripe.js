// Manual mock for the `stripe` SDK (auto-applied by Jest for node_modules).
// Keeps BillingService logic real; fakes the Stripe wire.
class Stripe {
  constructor(key) {
    this.key = key;
    this.checkout = {
      sessions: {
        create: async (opts) => ({
          id: 'cs_test_123',
          url: `https://checkout.stripe.test/${opts.mode || 'subscription'}`,
        }),
      },
    };
    this.subscriptions = {
      // No Stripe-side trial: the 7-day trial is app-managed, so a subscription
      // is 'active' (charged) the moment checkout completes.
      retrieve: async (id) => ({
        id,
        status: 'active',
        trial_end: null,
        current_period_end: 1900000000,
        items: { data: [{ price: { id: 'price_monthly_test' } }] },
      }),
    };
    this.webhooks = {
      // Bypass signature verification: parse the raw body as the event.
      constructEvent: (body) => {
        const text = Buffer.isBuffer(body) ? body.toString('utf8') : String(body);
        return JSON.parse(text);
      },
    };
  }
}

module.exports = Stripe;
module.exports.default = Stripe;
