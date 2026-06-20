import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import {
  resetDb,
  seedBuilding,
  seedMember,
  seedIssue,
  seedSubscription,
} from './utils/db';

describe('Issues', () => {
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
    // The building's representante is on an active plan, so the building-active
    // guard on issue creation lets writes through.
    await seedSubscription(ctx.ds, { clerkUserId: 'user_alice' });
  });

  it('creates an issue with AI category, cost estimate, follow-up and reporter as affected', async () => {
    const res = await http()
      .post(`/api/v1/buildings/${building.id}/issues`)
      .set('x-test-user', 'user_alice')
      .send({ title: 'Elevador parado', description: 'Não funciona desde ontem' })
      .expect(201);

    expect(res.body.status).toBe('reported');
    expect(res.body.category).toBe('elevador'); // from AI mock
    expect(res.body.costEstimate).toEqual({
      min: 500,
      max: 2000,
      note: 'estimativa de teste',
    });
    expect(res.body.affectedClerkIds).toEqual(['user_alice']);
    expect(res.body.nextFollowupAt).toBeTruthy();
    expect(ctx.ai.categorizeIssue).toHaveBeenCalled();
  });

  it('rejects an issue with missing title (400)', async () => {
    await http()
      .post(`/api/v1/buildings/${building.id}/issues`)
      .set('x-test-user', 'user_alice')
      .send({ description: 'sem título' })
      .expect(400);
  });

  it('detects a non-Portuguese report and stores the original + translation', async () => {
    ctx.ai.detectAndTranslate.mockResolvedValueOnce({
      originalLanguage: 'en',
      isPortuguese: false,
      translated: 'Elevador avariado\nO elevador não funciona há dias',
    });

    const res = await http()
      .post(`/api/v1/buildings/${building.id}/issues`)
      .set('x-test-user', 'user_alice')
      .send({ title: 'Elevator broken', description: 'It has been down for days' })
      .expect(201);

    expect(res.body.originalLanguage).toBe('en');
    expect(res.body.title).toBe('Elevador avariado');
    expect(res.body.originalText).toContain('Elevator broken');
  });

  it('lists issues for a building', async () => {
    await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
      title: 'Um',
    });
    await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
      title: 'Dois',
    });
    const res = await http()
      .get(`/api/v1/buildings/${building.id}/issues`)
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(res.body).toHaveLength(2);
  });

  it('resolves an issue and stamps resolvedAt', async () => {
    const issue = await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
    });
    const res = await http()
      .patch(`/api/v1/issues/${issue.id}/status`)
      .set('x-test-user', 'user_alice')
      .send({ status: 'resolved' })
      .expect(200);
    expect(res.body.status).toBe('resolved');
    expect(res.body.resolvedAt).toBeTruthy();
  });

  it('lets another member join an issue (affected count grows)', async () => {
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_bob',
      status: 'approved',
    });
    const issue = await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
    });

    const res = await http()
      .post(`/api/v1/issues/${issue.id}/join`)
      .set('x-test-user', 'user_bob')
      .expect(201);

    expect(res.body.affectedClerkIds).toContain('user_bob');
    expect(res.body.affectedCount).toBe(2);
  });

  it('registers an empresa reply: analyses it, updates status and logs a comment', async () => {
    const issue = await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
      status: 'waiting',
    });

    await http()
      .post(`/api/v1/issues/${issue.id}/empresa-reply`)
      .set('x-test-user', 'user_alice')
      .send({ replyText: 'Vamos enviar um técnico na próxima semana.' })
      .expect(201);

    expect(ctx.ai.analyzeEmpresaReply).toHaveBeenCalled();

    const updated = await ctx.ds.query('SELECT status FROM issues WHERE id = $1', [
      issue.id,
    ]);
    expect(updated[0].status).toBe('in_progress'); // from AI mock suggestion

    const comments = await http()
      .get(`/api/v1/issues/${issue.id}/comments`)
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(comments.body).toHaveLength(1);
    expect(comments.body[0].authorName).toContain('Empresa de gestão');
  });

  it('checks for duplicates (delegates to AI)', async () => {
    const res = await http()
      .post(`/api/v1/buildings/${building.id}/issues/check-duplicates`)
      .set('x-test-user', 'user_alice')
      .send({ title: 'Elevador', description: 'parado' })
      .expect(201);
    expect(res.body).toEqual([]);
    expect(ctx.ai.findDuplicates).toHaveBeenCalled();
  });

  it('returns issue stats with urgency/status breakdown', async () => {
    await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
      urgency: 'critical',
      status: 'reported',
    });
    await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
      urgency: 'normal',
      status: 'resolved',
      resolvedAt: new Date(),
    });

    const res = await http()
      .get(`/api/v1/buildings/${building.id}/issues/stats`)
      .set('x-test-user', 'user_alice')
      .expect(200);

    expect(res.body.total).toBe(2);
    expect(res.body.open).toBe(1);
    expect(res.body.resolved).toBe(1);
    expect(res.body.byUrgency.critical).toBe(1);
  });
});
