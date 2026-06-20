import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import {
  resetDb,
  seedBuilding,
  seedMember,
  seedIssue,
  seedSubscription,
} from './utils/db';

/**
 * Regression tests for the pre-open-source security hardening: representante
 * role enforcement, mass-assignment protection, issue-status authorization,
 * and PII minimisation in member/building responses.
 */
describe('Security hardening', () => {
  let ctx: TestCtx;
  let http: () => ReturnType<typeof request>;
  let building: any;
  let issue: any;

  const REP = 'user_rep';
  const CONDO = 'user_condo'; // reporter of `issue`
  const OTHER = 'user_other'; // approved condómino, not the reporter

  beforeAll(async () => {
    ctx = await createTestApp();
    http = () => request(ctx.app.getHttpServer());
  });
  afterAll(async () => {
    await ctx.app.close();
  });
  beforeEach(async () => {
    await resetDb(ctx.ds);
    building = await seedBuilding(ctx.ds, { name: 'Prédio Seguro' });
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: REP,
      role: 'representante',
      email: 'rep@predio.pt',
      phone: '+351900000001',
    });
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: CONDO,
      role: 'condomino',
      email: 'condo@predio.pt',
      phone: '+351900000002',
    });
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: OTHER,
      role: 'condomino',
    });
    await seedSubscription(ctx.ds, { clerkUserId: REP });
    issue = await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: CONDO,
    });
  });

  describe('building mutations are representante-only', () => {
    it('blocks a condómino from deleting the building (403)', async () => {
      await http()
        .delete(`/api/v1/buildings/${building.id}`)
        .set('x-test-user', CONDO)
        .expect(403);
      const rows = await ctx.ds.query('SELECT 1 FROM buildings WHERE id = $1', [
        building.id,
      ]);
      expect(rows).toHaveLength(1); // still there
    });

    it('blocks a condómino from editing the building (403)', async () => {
      await http()
        .patch(`/api/v1/buildings/${building.id}`)
        .set('x-test-user', CONDO)
        .send({ empresaEmail: 'attacker@evil.com' })
        .expect(403);
    });

    it('blocks a condómino from regenerating the invite code (403)', async () => {
      await http()
        .post(`/api/v1/buildings/${building.id}/regenerate-invite`)
        .set('x-test-user', CONDO)
        .expect(403);
    });

    it('lets the representante edit whitelisted fields', async () => {
      const res = await http()
        .patch(`/api/v1/buildings/${building.id}`)
        .set('x-test-user', REP)
        .send({ empresaName: 'Nova Gestão' })
        .expect(200);
      expect(res.body.empresaName).toBe('Nova Gestão');
    });

    it('rejects mass-assignment of non-whitelisted fields like inviteCode (400)', async () => {
      const before = await ctx.ds.query(
        'SELECT invite_code FROM buildings WHERE id = $1',
        [building.id],
      );
      await http()
        .patch(`/api/v1/buildings/${building.id}`)
        .set('x-test-user', REP)
        .send({ inviteCode: 'hacked-code' })
        .expect(400);
      const after = await ctx.ds.query(
        'SELECT invite_code FROM buildings WHERE id = $1',
        [building.id],
      );
      expect(after[0].invite_code).toBe(before[0].invite_code); // unchanged
    });
  });

  describe('issue status: representante or reporter only', () => {
    it('lets the reporter change status', async () => {
      await http()
        .patch(`/api/v1/issues/${issue.id}/status`)
        .set('x-test-user', CONDO)
        .send({ status: 'resolved' })
        .expect(200);
    });

    it('lets the representante change status', async () => {
      await http()
        .patch(`/api/v1/issues/${issue.id}/status`)
        .set('x-test-user', REP)
        .send({ status: 'resolved' })
        .expect(200);
    });

    it('blocks a different condómino from changing status (403)', async () => {
      await http()
        .patch(`/api/v1/issues/${issue.id}/status`)
        .set('x-test-user', OTHER)
        .send({ status: 'resolved' })
        .expect(403);
    });
  });

  describe('PII minimisation', () => {
    it('hides member email/phone/clerkUserId from a condómino', async () => {
      const res = await http()
        .get(`/api/v1/buildings/${building.id}/members`)
        .set('x-test-user', CONDO)
        .expect(200);
      for (const m of res.body) {
        expect(m.email).toBeUndefined();
        expect(m.phone).toBeUndefined();
        expect(m.clerkUserId).toBeUndefined();
      }
    });

    it('shows member email/phone to the representante but never clerkUserId', async () => {
      const res = await http()
        .get(`/api/v1/buildings/${building.id}/members`)
        .set('x-test-user', REP)
        .expect(200);
      const condo = res.body.find((m: any) => m.email === 'condo@predio.pt');
      expect(condo).toBeTruthy();
      expect(condo.phone).toBe('+351900000002');
      for (const m of res.body) expect(m.clerkUserId).toBeUndefined();
    });

    it('hides the invite code from a condómino in the building detail', async () => {
      const condoView = await http()
        .get(`/api/v1/buildings/${building.id}`)
        .set('x-test-user', CONDO)
        .expect(200);
      expect(condoView.body.inviteCode).toBeUndefined();

      const repView = await http()
        .get(`/api/v1/buildings/${building.id}`)
        .set('x-test-user', REP)
        .expect(200);
      expect(repView.body.inviteCode).toBeTruthy();
    });

    it('invite preview returns only name/address, not empresa contacts or the code', async () => {
      const res = await http()
        .get(`/api/v1/buildings/invite/${building.invite_code}`)
        .set('x-test-user', OTHER)
        .expect(200);
      expect(res.body).toEqual({
        id: building.id,
        name: 'Prédio Seguro',
        address: expect.any(String),
      });
    });
  });
});
