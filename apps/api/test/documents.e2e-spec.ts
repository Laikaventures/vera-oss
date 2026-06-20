import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import {
  resetDb,
  seedBuilding,
  seedMember,
  seedIssue,
  binaryParser,
} from './utils/db';

const PDF = Buffer.from('%PDF-1.4\n%vera-test\n1 0 obj\n<<>>\nendobj\n');

describe('Documents & PDF generation', () => {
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

  it('uploads a PDF and extracts structured data via AI', async () => {
    const res = await http()
      .post(`/api/v1/buildings/${building.id}/documents`)
      .set('x-test-user', 'user_alice')
      .attach('documents', PDF, { filename: 'ata.pdf', contentType: 'application/pdf' })
      .expect(201);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body[0].docType).toBe('ata'); // from AI mock
    expect(res.body[0].extractedData.summary).toBeTruthy();
    expect(ctx.ai.extractFromPdf).toHaveBeenCalled();
  });

  it('lists documents for a building', async () => {
    await http()
      .post(`/api/v1/buildings/${building.id}/documents`)
      .set('x-test-user', 'user_alice')
      .attach('documents', PDF, { filename: 'doc.pdf', contentType: 'application/pdf' })
      .expect(201);

    const res = await http()
      .get(`/api/v1/buildings/${building.id}/documents`)
      .set('x-test-user', 'user_alice')
      .expect(200);
    expect(res.body).toHaveLength(1);
  });

  it('compares quotes via AI', async () => {
    const res = await http()
      .post('/api/v1/documents/compare-quotes')
      .set('x-test-user', 'user_alice')
      .attach('quotes', PDF, { filename: 'q1.pdf', contentType: 'application/pdf' })
      .attach('quotes', PDF, { filename: 'q2.pdf', contentType: 'application/pdf' })
      .expect(201);
    expect(res.body.recommendation).toBe('Recomendação de teste.');
    expect(ctx.ai.compareQuotes).toHaveBeenCalled();
  });

  it('generates an assembleia report as a PDF', async () => {
    await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
    });
    const res = await http()
      .get(`/api/v1/buildings/${building.id}/assembleia-report`)
      .set('x-test-user', 'user_alice')
      .buffer()
      .parse(binaryParser)
      .expect(200);

    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.body.length).toBeGreaterThan(100);
    expect(res.body.slice(0, 4).toString()).toBe('%PDF');
  });

  it('generates an insurance claim as a PDF', async () => {
    const issue = await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
    });
    const res = await http()
      .get(`/api/v1/issues/${issue.id}/insurance-claim`)
      .set('x-test-user', 'user_alice')
      .buffer()
      .parse(binaryParser)
      .expect(200);

    expect(res.headers['content-type']).toContain('application/pdf');
    expect(res.body.slice(0, 4).toString()).toBe('%PDF');
  });
});
