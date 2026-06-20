import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import { resetDb, seedBuilding, seedMember, seedSubscription } from './utils/db';

describe('Buildings', () => {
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
    // user_alice already has a plan, so creating a building won't start a trial
    // for them (startTrial no-ops when a plan exists).
    await seedSubscription(ctx.ds, { clerkUserId: 'user_alice' });
  });

  it('creating a building is free and starts a 7-day trial', async () => {
    await http()
      .post('/api/v1/buildings')
      .set('x-test-user', 'user_no_sub')
      .send({ address: 'Rua Sem Plano 1' })
      .expect(201);

    const res = await http()
      .get('/api/v1/billing/status')
      .set('x-test-user', 'user_no_sub')
      .expect(200);
    expect(res.body).toMatchObject({
      active: true,
      status: 'trialing',
      plan: 'trial',
    });
    expect(res.body.trialEndsAt).toBeTruthy();
  });

  it('creates a building and makes the creator an approved representante', async () => {
    const res = await http()
      .post('/api/v1/buildings')
      .set('x-test-user', 'user_alice')
      .send({ address: 'Av. da Liberdade 1, Lisboa', name: 'Prédio Novo' })
      .expect(201);

    expect(res.body.id).toBeDefined();
    expect(res.body.inviteCode).toHaveLength(12);

    const members = await ctx.ds.query(
      'SELECT * FROM members WHERE building_id = $1',
      [res.body.id],
    );
    expect(members).toHaveLength(1);
    expect(members[0].clerk_user_id).toBe('user_alice');
    expect(members[0].role).toBe('representante');
    expect(members[0].status).toBe('approved');
  });

  it('rejects creation with a missing address (400 from ValidationPipe)', async () => {
    await http()
      .post('/api/v1/buildings')
      .set('x-test-user', 'user_alice')
      .send({ name: 'Sem morada' })
      .expect(400);
  });

  it('strips unknown properties / rejects them (forbidNonWhitelisted)', async () => {
    await http()
      .post('/api/v1/buildings')
      .set('x-test-user', 'user_alice')
      .send({ address: 'Rua X', hacker: 'drop tables' })
      .expect(400);
  });

  it('lists only the buildings the user is an approved member of', async () => {
    const a = await seedBuilding(ctx.ds, { name: 'A' });
    const b = await seedBuilding(ctx.ds, { name: 'B' });
    await seedMember(ctx.ds, {
      buildingId: a.id,
      clerkUserId: 'user_alice',
      status: 'approved',
    });
    await seedMember(ctx.ds, {
      buildingId: b.id,
      clerkUserId: 'user_bob',
      status: 'approved',
    });

    const res = await http()
      .get('/api/v1/buildings')
      .set('x-test-user', 'user_alice')
      .expect(200);

    expect(res.body).toHaveLength(1);
    expect(res.body[0].id).toBe(a.id);
  });

  it('updates a building (representante)', async () => {
    const b = await seedBuilding(ctx.ds, { empresaEmail: 'old@xpto.pt' });
    await seedMember(ctx.ds, {
      buildingId: b.id,
      clerkUserId: 'user_alice',
      role: 'representante',
    });

    const res = await http()
      .patch(`/api/v1/buildings/${b.id}`)
      .set('x-test-user', 'user_alice')
      .send({ empresaEmail: 'new@xpto.pt' })
      .expect(200);

    expect(res.body.empresaEmail).toBe('new@xpto.pt');
  });

  it('regenerates the invite code', async () => {
    const b = await seedBuilding(ctx.ds);
    await seedMember(ctx.ds, {
      buildingId: b.id,
      clerkUserId: 'user_alice',
      role: 'representante',
    });

    const res = await http()
      .post(`/api/v1/buildings/${b.id}/regenerate-invite`)
      .set('x-test-user', 'user_alice')
      .expect(201);

    expect(res.body.inviteCode).not.toBe(b.invite_code);
  });

  it('looks up a building by invite code (any authenticated user)', async () => {
    const b = await seedBuilding(ctx.ds, { name: 'Convite' });
    const res = await http()
      .get(`/api/v1/buildings/invite/${b.invite_code}`)
      .set('x-test-user', 'user_random')
      .expect(200);
    expect(res.body.id).toBe(b.id);
  });

  it('deletes a building', async () => {
    const b = await seedBuilding(ctx.ds);
    await seedMember(ctx.ds, {
      buildingId: b.id,
      clerkUserId: 'user_alice',
      role: 'representante',
    });

    await http()
      .delete(`/api/v1/buildings/${b.id}`)
      .set('x-test-user', 'user_alice')
      .expect(200);

    const rows = await ctx.ds.query('SELECT * FROM buildings WHERE id = $1', [
      b.id,
    ]);
    expect(rows).toHaveLength(0);
  });
});
