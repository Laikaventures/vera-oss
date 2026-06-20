import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import { resetDb, seedBuilding, seedMember } from './utils/db';

describe('Members', () => {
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
      status: 'approved',
    });
  });

  it('lets a user request to join via invite code (pending)', async () => {
    const res = await http()
      .post('/api/v1/members/join')
      .set('x-test-user', 'user_bob')
      .send({ inviteCode: building.invite_code, name: 'Bob', fracao: '2D' })
      .expect(201);

    expect(res.body.status).toBe('pending');
    expect(res.body.clerkUserId).toBe('user_bob');
  });

  it('rejects a duplicate join request (409)', async () => {
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_bob',
      status: 'pending',
    });
    await http()
      .post('/api/v1/members/join')
      .set('x-test-user', 'user_bob')
      .send({ inviteCode: building.invite_code })
      .expect(409);
  });

  it('lets a representante approve a pending member', async () => {
    const bob = await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_bob',
      status: 'pending',
    });

    const res = await http()
      .patch(`/api/v1/members/${bob.id}/approve`)
      .set('x-test-user', 'user_alice')
      .expect(200);

    expect(res.body.status).toBe('approved');
  });

  it('forbids a non-representante (approved condómino) from approving (403)', async () => {
    // Carol is an approved member (passes MembershipGuard) but only a condómino
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_carol',
      role: 'condomino',
      status: 'approved',
    });
    const bob = await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_bob',
      status: 'pending',
    });

    await http()
      .patch(`/api/v1/members/${bob.id}/approve`)
      .set('x-test-user', 'user_carol')
      .expect(403);
  });

  it('promotes a member to representante', async () => {
    const bob = await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_bob',
      role: 'condomino',
      status: 'approved',
    });
    const res = await http()
      .patch(`/api/v1/members/${bob.id}/promote`)
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(res.body.role).toBe('representante');
  });

  it('rejects a pending member', async () => {
    const bob = await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_bob',
      status: 'pending',
    });
    const res = await http()
      .patch(`/api/v1/members/${bob.id}/reject`)
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(res.body.status).toBe('rejected');
  });

  it('lists members of a building', async () => {
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_bob',
      status: 'approved',
    });
    const res = await http()
      .get(`/api/v1/buildings/${building.id}/members`)
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(res.body.length).toBe(2); // alice + bob
  });

  it('returns the caller’s own approved memberships', async () => {
    const res = await http()
      .get('/api/v1/members/me')
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].buildingId).toBe(building.id);
  });

  it('updates the caller’s own profile', async () => {
    const alice = await ctx.ds.query(
      'SELECT id FROM members WHERE clerk_user_id = $1',
      ['user_alice'],
    );
    const res = await http()
      .patch(`/api/v1/members/${alice[0].id}/profile`)
      .set('x-test-user', 'user_alice')
      .send({ phone: '+351911111111', fracao: '1E' })
      .expect(200);
    expect(res.body.phone).toBe('+351911111111');
    expect(res.body.fracao).toBe('1E');
  });
});
