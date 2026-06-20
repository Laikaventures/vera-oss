import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import {
  resetDb,
  seedBuilding,
  seedMember,
  seedIssue,
  seedEmail,
  seedDeadline,
} from './utils/db';

/**
 * The crown jewel: regression net for the MembershipGuard horizontal-auth fix.
 * ClerkGuard is faked (x-test-user header) but MembershipGuard runs for real
 * against the test DB, so these tests genuinely prove the authorization rules.
 */
describe('Authorization (ClerkGuard + MembershipGuard)', () => {
  let ctx: TestCtx;
  let http: () => ReturnType<typeof request>;

  // Building A belongs to Alice; Building B belongs to Bob. Alice is NOT in B.
  let buildingA: any;
  let buildingB: any;
  let issueB: any;
  let emailB: any;
  let deadlineB: any;

  beforeAll(async () => {
    ctx = await createTestApp();
    http = () => request(ctx.app.getHttpServer());
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(async () => {
    await resetDb(ctx.ds);
    buildingA = await seedBuilding(ctx.ds, { name: 'Prédio A' });
    buildingB = await seedBuilding(ctx.ds, { name: 'Prédio B' });
    await seedMember(ctx.ds, {
      buildingId: buildingA.id,
      clerkUserId: 'user_alice',
      role: 'representante',
      status: 'approved',
    });
    await seedMember(ctx.ds, {
      buildingId: buildingB.id,
      clerkUserId: 'user_bob',
      role: 'representante',
      status: 'approved',
    });
    issueB = await seedIssue(ctx.ds, {
      buildingId: buildingB.id,
      reportedByClerkId: 'user_bob',
    });
    emailB = await seedEmail(ctx.ds, { issueId: issueB.id });
    deadlineB = await seedDeadline(ctx.ds, {
      buildingId: buildingB.id,
      nextDue: '2026-12-31',
    });
  });

  it('rejects unauthenticated requests with 401', async () => {
    await http().get('/api/v1/buildings').expect(401);
  });

  it('lets an approved member read their own building (200)', async () => {
    await http()
      .get(`/api/v1/buildings/${buildingA.id}`)
      .set('x-test-user', 'user_alice')
      .expect(200);
  });

  describe('blocks a non-member from another building (403)', () => {
    const cases = (): Array<[string, string]> => [
      ['building detail', `/api/v1/buildings/${buildingB.id}`],
      ['building issues', `/api/v1/buildings/${buildingB.id}/issues`],
      ['building members', `/api/v1/buildings/${buildingB.id}/members`],
      ['building deadlines', `/api/v1/buildings/${buildingB.id}/deadlines`],
      ['building documents', `/api/v1/buildings/${buildingB.id}/documents`],
      ['building empresa-score', `/api/v1/buildings/${buildingB.id}/empresa-score`],
      ['issue by id', `/api/v1/issues/${issueB.id}`],
      ['issue emails (via issueId)', `/api/v1/issues/${issueB.id}/emails`],
    ];

    it('runs every scoped GET as a non-member', async () => {
      for (const [label, url] of cases()) {
        const res = await http().get(url).set('x-test-user', 'user_alice');
        expect([label, res.status]).toEqual([label, 403]);
      }
    });

    it('blocks PATCH on an email that belongs to another building', async () => {
      await http()
        .patch(`/api/v1/emails/${emailB.id}`)
        .set('x-test-user', 'user_alice')
        .send({ subject: 'hack', bodyHtml: '<p>x</p>' })
        .expect(403);
    });

    it('blocks DELETE on a deadline that belongs to another building', async () => {
      await http()
        .delete(`/api/v1/deadlines/${deadlineB.id}`)
        .set('x-test-user', 'user_alice')
        .expect(403);
    });
  });

  it('blocks a PENDING (not yet approved) member', async () => {
    await seedMember(ctx.ds, {
      buildingId: buildingA.id,
      clerkUserId: 'user_carol',
      status: 'pending',
    });
    await http()
      .get(`/api/v1/buildings/${buildingA.id}/issues`)
      .set('x-test-user', 'user_carol')
      .expect(403);
  });

  it('allows the legitimate owner of building B (200)', async () => {
    await http()
      .get(`/api/v1/buildings/${buildingB.id}/issues`)
      .set('x-test-user', 'user_bob')
      .expect(200);
  });

  it('allows non-scoped endpoints for any authenticated user', async () => {
    // /buildings (list) and /members/me resolve no building → guard passes
    await http().get('/api/v1/buildings').set('x-test-user', 'user_alice').expect(200);
    await http().get('/api/v1/members/me').set('x-test-user', 'user_nobody').expect(200);
  });
});
