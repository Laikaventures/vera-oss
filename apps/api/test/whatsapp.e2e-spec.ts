import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import { resetDb, seedBuilding, seedMember, clearPendingState } from './utils/db';

const twilioMock: any = require('twilio');
const resendMock: any = require('resend');

describe('WhatsApp webhook', () => {
  let ctx: TestCtx;
  let http: () => ReturnType<typeof request>;
  let building: any;
  const PHONE = '+351900000001';
  const FROM = `whatsapp:${PHONE}`;

  const lastMessage = () => twilioMock.__sent[twilioMock.__sent.length - 1]?.body || '';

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
    resendMock.__reset();
    clearPendingState(ctx.app);
    building = await seedBuilding(ctx.ds, { empresaEmail: 'gestao@xpto.pt' });
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_ana',
      status: 'approved',
      name: 'Ana',
      phone: PHONE,
    });
  });

  it('exposes the Vera WhatsApp number for the web CTA', async () => {
    const res = await http().get('/api/v1/whatsapp/number').expect(200);
    expect(res.body).toHaveProperty('number');
    expect(typeof res.body.number).toBe('string');
  });

  it('asks an unknown number to register', async () => {
    await http()
      .post('/api/v1/webhooks/whatsapp')
      .send({ From: 'whatsapp:+351999999999', Body: 'olá' })
      .expect(200);
    expect(lastMessage()).toContain('Não encontrei o seu número');
    expect(lastMessage()).toContain('registado');
  });

  it('replies with guidance for a non-issue message', async () => {
    ctx.ai.parseWhatsAppMessage.mockResolvedValueOnce({
      isIssue: false,
      title: '',
      description: '',
      location: null,
      urgency: 'normal',
    } as any);
    await http()
      .post('/api/v1/webhooks/whatsapp')
      .send({ From: FROM, Body: 'obrigado!' })
      .expect(200);
    expect(lastMessage()).toContain('Sou a Vera');
  });

  it('runs the full report → confirm → enrich → send flow', async () => {
    // 1) report a problem
    await http()
      .post('/api/v1/webhooks/whatsapp')
      .send({ From: FROM, Body: 'o elevador está avariado' })
      .expect(200);
    expect(lastMessage()).toContain('Elevador avariado');
    expect(lastMessage()).toContain('Sim');

    // 2) confirm → issue is created
    await http()
      .post('/api/v1/webhooks/whatsapp')
      .send({ From: FROM, Body: 'sim' })
      .expect(200);
    expect(lastMessage()).toContain('Ocorrência registada');

    const issues = await ctx.ds.query(
      'SELECT * FROM issues WHERE building_id = $1',
      [building.id],
    );
    expect(issues).toHaveLength(1);
    const issueId = issues[0].id;

    // 3) advance → Vera drafts the email
    await http()
      .post('/api/v1/webhooks/whatsapp')
      .send({ From: FROM, Body: 'avançar' })
      .expect(200);
    expect(lastMessage()).toContain('Email redigido pela Vera');

    const drafts = await ctx.ds.query(
      'SELECT * FROM emails WHERE issue_id = $1',
      [issueId],
    );
    expect(drafts).toHaveLength(1);

    // 4) approve send → email goes out via Resend
    await http()
      .post('/api/v1/webhooks/whatsapp')
      .send({ From: FROM, Body: 'enviar' })
      .expect(200);
    expect(lastMessage()).toContain('Email enviado');
    expect(resendMock.__sent.length).toBe(1);

    const sent = await ctx.ds.query(
      'SELECT status FROM emails WHERE issue_id = $1',
      [issueId],
    );
    expect(sent[0].status).toBe('sent');
  });

  it('cancels a reported issue on "não"', async () => {
    await http()
      .post('/api/v1/webhooks/whatsapp')
      .send({ From: FROM, Body: 'há uma fuga de água na garagem' })
      .expect(200);
    await http()
      .post('/api/v1/webhooks/whatsapp')
      .send({ From: FROM, Body: 'não' })
      .expect(200);
    expect(lastMessage()).toContain('cancelada');
    const issues = await ctx.ds.query(
      'SELECT * FROM issues WHERE building_id = $1',
      [building.id],
    );
    expect(issues).toHaveLength(0);
  });
});
