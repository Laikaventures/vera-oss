import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import { resetDb, seedBuilding, seedMember, seedDeadline } from './utils/db';
import { ComplianceService } from '../src/compliance/compliance.service';

const twilioMock: any = require('twilio');

function ymd(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0];
}

describe('Compliance (legal deadlines & weather)', () => {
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
    twilioMock.__reset();
    building = await seedBuilding(ctx.ds, { concelho: 'Lisboa' });
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_rep',
      role: 'representante',
      phone: '+351900000077',
    });
  });

  it('creates, lists and deletes a legal deadline', async () => {
    const created = await http()
      .post(`/api/v1/buildings/${building.id}/deadlines`)
      .set('x-test-user', 'user_rep')
      .send({ title: 'Inspeção elevador', nextDue: ymd(60) })
      .expect(201);
    expect(created.body.title).toBe('Inspeção elevador');

    const list = await http()
      .get(`/api/v1/buildings/${building.id}/deadlines`)
      .set('x-test-user', 'user_rep')
      .expect(200);
    expect(list.body).toHaveLength(1);

    await http()
      .delete(`/api/v1/deadlines/${created.body.id}`)
      .set('x-test-user', 'user_rep')
      .expect(200);

    const after = await ctx.ds.query(
      'SELECT * FROM legal_deadlines WHERE building_id = $1',
      [building.id],
    );
    expect(after).toHaveLength(0);
  });

  it('checkDeadlines alerts representantes about an upcoming deadline (and marks it alerted)', async () => {
    const deadline = await seedDeadline(ctx.ds, {
      buildingId: building.id,
      title: 'Seguro do prédio',
      nextDue: ymd(10), // within the 30-day window
      alerted: false,
    });

    await ctx.app.get(ComplianceService).checkDeadlines();

    expect(twilioMock.__sent.length).toBeGreaterThanOrEqual(1);
    expect(twilioMock.__sent.some((m: any) => m.body.includes('Seguro do prédio'))).toBe(
      true,
    );

    const rows = await ctx.ds.query(
      'SELECT alerted FROM legal_deadlines WHERE id = $1',
      [deadline.id],
    );
    expect(rows[0].alerted).toBe(true);
  });

  it('does not re-alert a deadline already marked alerted', async () => {
    await seedDeadline(ctx.ds, {
      buildingId: building.id,
      nextDue: ymd(5),
      alerted: true,
    });
    await ctx.app.get(ComplianceService).checkDeadlines();
    expect(twilioMock.__sent.length).toBe(0);
  });

  it('checkWeather warns representantes when severe weather is forecast', async () => {
    ctx.weather.geocode.mockResolvedValue({ lat: 38.7, lon: -9.1 });
    ctx.weather.checkSevereWeather.mockResolvedValue({
      severe: true,
      reason: 'chuva forte prevista (40mm)',
    });

    await ctx.app.get(ComplianceService).checkWeather();

    expect(twilioMock.__sent.length).toBeGreaterThanOrEqual(1);
    expect(
      twilioMock.__sent.some((m: any) => m.body.includes('Alerta meteorológico')),
    ).toBe(true);
  });
});
