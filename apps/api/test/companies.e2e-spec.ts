import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import { resetDb } from './utils/db';

describe('Management companies', () => {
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

  it('requires authentication', async () => {
    await http().get('/api/v1/companies').expect(401);
  });

  it('adds a company (crowdsource) and finds it by search', async () => {
    const created = await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_alice')
      .send({ name: 'Condomínios do Norte', nif: '501234567', concelho: 'Porto' })
      .expect(201);
    expect(created.body.id).toBeDefined();
    expect(created.body.source).toBe('crowdsource');

    const byName = await http()
      .get('/api/v1/companies?q=norte')
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(byName.body).toHaveLength(1);
    expect(byName.body[0].name).toBe('Condomínios do Norte');

    const byNif = await http()
      .get('/api/v1/companies?q=50123')
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(byNif.body).toHaveLength(1);
  });

  it('rejects invalid input (missing name, bad NIF)', async () => {
    await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_alice')
      .send({ nif: '501234567' })
      .expect(400);
    await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_alice')
      .send({ name: 'X', nif: '123' })
      .expect(400);
  });

  it('deduplicates by NIF and fills blanks without nulling existing data', async () => {
    await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_alice')
      .send({ name: 'Gestão ABC', nif: '500000001', concelho: 'Lisboa' })
      .expect(201);
    await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_bob')
      .send({ name: 'Gestão ABC', nif: '500000001', email: 'geral@abc.pt' })
      .expect(201);

    const rows = await ctx.ds.query(
      'SELECT * FROM management_companies WHERE nif = $1',
      ['500000001'],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].email).toBe('geral@abc.pt');
    expect(rows[0].concelho).toBe('Lisboa');
  });

  it('deduplicates crowdsourced entries without a NIF by name', async () => {
    await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_alice')
      .send({ name: 'Loja do Condomínio' })
      .expect(201);
    await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_bob')
      .send({ name: 'loja do condomínio', phone: '+351210000000' })
      .expect(201);

    const rows = await ctx.ds.query(
      "SELECT * FROM management_companies WHERE LOWER(name) = LOWER('Loja do Condomínio')",
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].phone).toBe('+351210000000');
  });

  it('marks a crowdsourced company verified when an email is provided', async () => {
    await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_alice')
      .send({ name: 'Gestão Verificada', email: 'geral@gv.pt' })
      .expect(201);
    await http()
      .post('/api/v1/companies')
      .set('x-test-user', 'user_alice')
      .send({ name: 'Gestão Sem Email' })
      .expect(201);

    const rows = await ctx.ds.query(
      'SELECT name, verified FROM management_companies ORDER BY name',
    );
    const verifiedByName = Object.fromEntries(
      rows.map((r: any) => [r.name, r.verified]),
    );
    expect(verifiedByName['Gestão Verificada']).toBe(true);
    expect(verifiedByName['Gestão Sem Email']).toBe(false);
  });

  describe('bulk import (admin)', () => {
    const csv =
      'nome,website,distrito\nGestão Alfa,https://alfa.pt,Lisboa\n"Gestão Beta, Lda",,Porto\n';

    it('imports a CSV with the admin token', async () => {
      const res = await http()
        .post('/api/v1/companies/import')
        .set('x-admin-token', 'test-admin-token')
        .attach('file', Buffer.from(csv), {
          filename: 'companies.csv',
          contentType: 'text/csv',
        })
        .expect(201);
      expect(res.body.imported).toBe(2);

      const rows = await ctx.ds.query(
        'SELECT name, distrito, source FROM management_companies ORDER BY name',
      );
      expect(rows).toHaveLength(2);
      expect(rows[0]).toMatchObject({
        name: 'Gestão Alfa',
        distrito: 'Lisboa',
        source: 'import',
      });
    });

    it('rejects the import endpoint without a valid admin token', async () => {
      await http()
        .post('/api/v1/companies/import')
        .attach('file', Buffer.from(csv), { filename: 'c.csv' })
        .expect(403);
      await http()
        .post('/api/v1/companies/import')
        .set('x-admin-token', 'wrong')
        .attach('file', Buffer.from(csv), { filename: 'c.csv' })
        .expect(403);
    });

    it('re-importing the same CSV deduplicates by name (no duplicates)', async () => {
      const send = () =>
        http()
          .post('/api/v1/companies/import')
          .set('x-admin-token', 'test-admin-token')
          .attach('file', Buffer.from(csv), { filename: 'c.csv' })
          .expect(201);
      await send();
      await send();
      const rows = await ctx.ds.query(
        'SELECT count(*)::int AS n FROM management_companies',
      );
      expect(rows[0].n).toBe(2);
    });
  });
});
