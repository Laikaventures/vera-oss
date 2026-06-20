import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import { resetDb, seedBuilding, seedMember, seedIssue, seedEmail } from './utils/db';

describe('Stats, empresa score & dashboard', () => {
  let ctx: TestCtx;
  let http: () => ReturnType<typeof request>;
  let building: any;

  beforeAll(async () => {
    ctx = await createTestApp();
    http = () => request(ctx.app.getHttpServer());
  });
  afterAll(async () => {
    await ctx.app.close();
  });
  beforeEach(async () => {
    await resetDb(ctx.ds);
    building = await seedBuilding(ctx.ds);
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_alice',
      role: 'representante',
    });
  });

  it('computes an empresa score from issues and email engagement', async () => {
    // One resolved issue (with an opened email) and one still open.
    const resolved = await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
      status: 'resolved',
      resolvedAt: new Date(),
    });
    await seedEmail(ctx.ds, {
      issueId: resolved.id,
      status: 'opened',
      resendId: 're_x',
      openedAt: new Date(),
    });
    await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
      status: 'reported',
    });

    const res = await http()
      .get(`/api/v1/buildings/${building.id}/empresa-score`)
      .set('x-test-user', 'user_alice')
      .expect(200);

    expect(res.body.total).toBe(2);
    expect(res.body.resolved).toBe(1);
    expect(res.body.resolutionRate).toBe(50);
    expect(res.body.responseRate).toBe(100); // the only e-mailed issue was opened
    expect(typeof res.body.score).toBe('number');
  });

  it('returns null-ish metrics for a building with no issues', async () => {
    const res = await http()
      .get(`/api/v1/buildings/${building.id}/empresa-score`)
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(res.body.total).toBe(0);
    expect(res.body.score).toBeNull();
  });

  it('returns a dashboard with aggregated metrics for the user', async () => {
    await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
      status: 'reported',
    });
    const res = await http()
      .get('/api/v1/buildings/dashboard')
      .set('x-test-user', 'user_alice')
      .expect(200);

    expect(res.body.metrics.buildingCount).toBe(1);
    expect(res.body.metrics.totalIssues).toBe(1);
    expect(res.body.metrics.openIssues).toBe(1);
    expect(res.body.recentIssues).toHaveLength(1);
  });
});
