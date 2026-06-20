import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import { resetDb } from './utils/db';

describe('Billing (Stripe)', () => {
  let ctx: TestCtx;
  let http: () => ReturnType<typeof request>;

  beforeAll(async () => {
    ctx = await createTestApp();
    http = () => request(ctx.app.getHttpServer());
  });
  afterAll(async () => {
    await ctx.app.close();
  });
  beforeEach(async () => {
    await resetDb(ctx.ds);
  });

  it('requires auth for status', async () => {
    await http().get('/api/v1/billing/status').expect(401);
  });

  it('reports no subscription by default', async () => {
    const res = await http()
      .get('/api/v1/billing/status')
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(res.body).toMatchObject({ active: false, status: 'none' });
  });

  it('creates a subscription checkout session (monthly)', async () => {
    const res = await http()
      .post('/api/v1/billing/checkout')
      .set('x-test-user', 'user_alice')
      .send({ plan: 'monthly' })
      .expect(201);
    expect(res.body.url).toContain('subscription');
  });

  it('creates a one-time checkout session (lifetime)', async () => {
    const res = await http()
      .post('/api/v1/billing/checkout')
      .set('x-test-user', 'user_alice')
      .send({ plan: 'lifetime' })
      .expect(201);
    expect(res.body.url).toContain('payment');
  });

  it('rejects an unknown plan', async () => {
    await http()
      .post('/api/v1/billing/checkout')
      .set('x-test-user', 'user_alice')
      .send({ plan: 'banana' })
      .expect(400);
  });

  it('activates a subscription on checkout.session.completed (subscription)', async () => {
    await http()
      .post('/api/v1/webhooks/stripe')
      .set('stripe-signature', 'test')
      .send({
        type: 'checkout.session.completed',
        data: {
          object: {
            client_reference_id: 'user_pay',
            mode: 'subscription',
            subscription: 'sub_123',
            customer: 'cus_123',
          },
        },
      })
      .expect(200);

    // No Stripe-side trial — charged immediately, so the sub is 'active'.
    const res = await http()
      .get('/api/v1/billing/status')
      .set('x-test-user', 'user_pay')
      .expect(200);
    expect(res.body).toMatchObject({
      active: true,
      status: 'active',
      plan: 'monthly',
    });
  });

  it('activates lifetime on a one-time payment session', async () => {
    await http()
      .post('/api/v1/webhooks/stripe')
      .set('stripe-signature', 'test')
      .send({
        type: 'checkout.session.completed',
        data: {
          object: {
            client_reference_id: 'user_life',
            mode: 'payment',
            customer: 'cus_x',
          },
        },
      })
      .expect(200);

    const res = await http()
      .get('/api/v1/billing/status')
      .set('x-test-user', 'user_life')
      .expect(200);
    expect(res.body).toMatchObject({ active: true, status: 'lifetime' });
  });

  // The paywall (AppLayout gate) keys off these: once a subscriber lapses,
  // getStatus must report active:false so the gate redirects to /subscribe.
  it('deactivates when the subscription is canceled (trial ended, no payment)', async () => {
    await http()
      .post('/api/v1/webhooks/stripe')
      .set('stripe-signature', 'test')
      .send({
        type: 'checkout.session.completed',
        data: {
          object: {
            client_reference_id: 'user_lapse',
            mode: 'subscription',
            subscription: 'sub_lapse',
            customer: 'cus_lapse',
          },
        },
      })
      .expect(200);

    await http()
      .post('/api/v1/webhooks/stripe')
      .set('stripe-signature', 'test')
      .send({
        type: 'customer.subscription.deleted',
        data: { object: { id: 'sub_lapse', status: 'canceled' } },
      })
      .expect(200);

    const res = await http()
      .get('/api/v1/billing/status')
      .set('x-test-user', 'user_lapse')
      .expect(200);
    expect(res.body).toMatchObject({ active: false, status: 'canceled' });
  });

  it('deactivates on past_due (payment failed after trial)', async () => {
    await http()
      .post('/api/v1/webhooks/stripe')
      .set('stripe-signature', 'test')
      .send({
        type: 'checkout.session.completed',
        data: {
          object: {
            client_reference_id: 'user_pd',
            mode: 'subscription',
            subscription: 'sub_pd',
            customer: 'cus_pd',
          },
        },
      })
      .expect(200);

    await http()
      .post('/api/v1/webhooks/stripe')
      .set('stripe-signature', 'test')
      .send({
        type: 'customer.subscription.updated',
        data: { object: { id: 'sub_pd', status: 'past_due' } },
      })
      .expect(200);

    const res = await http()
      .get('/api/v1/billing/status')
      .set('x-test-user', 'user_pd')
      .expect(200);
    expect(res.body).toMatchObject({ active: false, status: 'past_due' });
  });
});
