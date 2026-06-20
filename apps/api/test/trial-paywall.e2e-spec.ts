import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import {
  resetDb,
  seedBuilding,
  seedMember,
  seedSubscription,
} from './utils/db';

const future = () => new Date(Date.now() + 3 * 86_400_000);
const past = () => new Date(Date.now() - 86_400_000);

describe('Trial & building-wide paywall', () => {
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

  describe('trial expiry in billing status', () => {
    it('treats an in-progress trial as active', async () => {
      await seedSubscription(ctx.ds, {
        clerkUserId: 'user_trial',
        status: 'trialing',
        plan: 'trial',
        trialEndsAt: future(),
      });
      const res = await http()
        .get('/api/v1/billing/status')
        .set('x-test-user', 'user_trial')
        .expect(200);
      expect(res.body).toMatchObject({ active: true, status: 'trialing' });
    });

    it('treats an expired trial as inactive (paywall)', async () => {
      await seedSubscription(ctx.ds, {
        clerkUserId: 'user_expired',
        status: 'trialing',
        plan: 'trial',
        trialEndsAt: past(),
      });
      const res = await http()
        .get('/api/v1/billing/status')
        .set('x-test-user', 'user_expired')
        .expect(200);
      expect(res.body).toMatchObject({ active: false, status: 'trialing' });
    });
  });

  describe('building-wide blackout when the owner plan lapses', () => {
    async function seedExpiredBuilding() {
      const b = await seedBuilding(ctx.ds);
      await seedMember(ctx.ds, {
        buildingId: b.id,
        clerkUserId: 'user_rep',
        role: 'representante',
        email: 'rep@predio.pt',
      });
      await seedMember(ctx.ds, {
        buildingId: b.id,
        clerkUserId: 'user_cond',
        role: 'condomino',
      });
      await seedSubscription(ctx.ds, {
        clerkUserId: 'user_rep',
        status: 'trialing',
        plan: 'trial',
        trialEndsAt: past(),
      });
      return b;
    }

    it('reports planActive:false to a condómino, who is not the representante', async () => {
      const b = await seedExpiredBuilding();
      const res = await http()
        .get(`/api/v1/buildings/${b.id}`)
        .set('x-test-user', 'user_cond')
        .expect(200);
      expect(res.body).toMatchObject({
        planActive: false,
        viewerIsRepresentante: false,
      });
    });

    it('reports planActive:false and viewerIsRepresentante:true to the owner', async () => {
      const b = await seedExpiredBuilding();
      const res = await http()
        .get(`/api/v1/buildings/${b.id}`)
        .set('x-test-user', 'user_rep')
        .expect(200);
      expect(res.body).toMatchObject({
        planActive: false,
        viewerIsRepresentante: true,
      });
    });

    it('blocks creating an issue (402) while the building is dark', async () => {
      const b = await seedExpiredBuilding();
      await http()
        .post(`/api/v1/buildings/${b.id}/issues`)
        .set('x-test-user', 'user_cond')
        .send({ title: 'Fuga de água', description: 'Garagem alagada' })
        .expect(402);
    });

    it('lets a condómino nudge the representante to renew', async () => {
      const b = await seedExpiredBuilding();
      const res = await http()
        .post(`/api/v1/buildings/${b.id}/notify-representante`)
        .set('x-test-user', 'user_cond')
        .send({ fromName: 'João' })
        .expect(201);
      expect(res.body).toEqual({ sent: true });
    });
  });

  describe('active plan keeps the building open', () => {
    it('reports planActive:true and allows issue creation', async () => {
      const b = await seedBuilding(ctx.ds);
      await seedMember(ctx.ds, {
        buildingId: b.id,
        clerkUserId: 'user_rep',
        role: 'representante',
      });
      await seedSubscription(ctx.ds, {
        clerkUserId: 'user_rep',
        status: 'active',
        plan: 'monthly',
      });

      const detail = await http()
        .get(`/api/v1/buildings/${b.id}`)
        .set('x-test-user', 'user_rep')
        .expect(200);
      expect(detail.body.planActive).toBe(true);

      await http()
        .post(`/api/v1/buildings/${b.id}/issues`)
        .set('x-test-user', 'user_rep')
        .send({ title: 'Elevador parado', description: 'Não funciona' })
        .expect(201);
    });
  });
});
