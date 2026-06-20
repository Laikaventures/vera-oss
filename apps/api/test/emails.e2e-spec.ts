import request from 'supertest';
import { createTestApp, TestCtx } from './utils/test-app';
import {
  resetDb,
  seedBuilding,
  seedMember,
  seedIssue,
  seedEmail,
  seedSubscription,
} from './utils/db';
import { FollowupScheduler } from '../src/emails/followup.scheduler';

// The manual mock (apps/api/__mocks__/resend.js) exposes captured sends.
const resendMock: any = require('resend');

describe('Emails', () => {
  let ctx: TestCtx;
  let http: () => ReturnType<typeof request>;
  let building: any;
  let issue: any;

  beforeAll(async () => {
    ctx = await createTestApp();
    http = () => request(ctx.app.getHttpServer());
  });
  afterAll(async () => {
    await ctx.app.close();
  });
  beforeEach(async () => {
    await resetDb(ctx.ds);
    resendMock.__reset();
    building = await seedBuilding(ctx.ds, { empresaEmail: 'gestao@xpto.pt' });
    // reporter is a member with an email → should be CC'd on send
    await seedMember(ctx.ds, {
      buildingId: building.id,
      clerkUserId: 'user_alice',
      role: 'representante',
      email: 'alice@example.com',
    });
    // The building's representante is on an active plan so the building-active
    // guard on draft/send lets emails through.
    await seedSubscription(ctx.ds, { clerkUserId: 'user_alice' });
    issue = await seedIssue(ctx.ds, {
      buildingId: building.id,
      reportedByClerkId: 'user_alice',
    });
  });

  it('drafts an email for an issue via AI', async () => {
    const res = await http()
      .post(`/api/v1/issues/${issue.id}/emails/draft`)
      .set('x-test-user', 'user_alice')
      .expect(201);

    expect(res.body.status).toBe('draft');
    expect(res.body.sentTo).toBe('gestao@xpto.pt');
    expect(res.body.subject).toBe('Assunto de teste');
    expect(res.body.followupNumber).toBe(0);
    expect(ctx.ai.draftEmail).toHaveBeenCalled();
  });

  it('sends a draft: marks sent, stores resendId, CCs the reporter', async () => {
    const draft = await seedEmail(ctx.ds, {
      issueId: issue.id,
      sentTo: 'gestao@xpto.pt',
      status: 'draft',
    });

    const res = await http()
      .post(`/api/v1/emails/${draft.id}/send`)
      .set('x-test-user', 'user_alice')
      .expect(201);

    expect(res.body.status).toBe('sent');
    expect(res.body.resendId).toMatch(/^re_test_/);

    expect(resendMock.__sent).toHaveLength(1);
    const sent = resendMock.__sent[0];
    expect(sent.to).toEqual(['gestao@xpto.pt']);
    expect(sent.from).toContain('vera@test.local');
    expect(sent.cc).toEqual(['alice@example.com']);
  });

  it('every outbound email discloses Vera is writing on behalf of its named client (never "em nome do condomínio")', async () => {
    await ctx.ds.query(
      `UPDATE members SET name = $1 WHERE clerk_user_id = 'user_alice' AND building_id = $2`,
      ['Ana Silva', building.id],
    );
    const draft = await seedEmail(ctx.ds, {
      issueId: issue.id,
      sentTo: 'gestao@xpto.pt',
      status: 'draft',
      bodyHtml: '<p>Corpo do pedido.</p>',
    });

    await http()
      .post(`/api/v1/emails/${draft.id}/send`)
      .set('x-test-user', 'user_alice')
      .expect(201);

    const html = resendMock.__sent[0].html as string;
    expect(html).toContain('em nome do seu cliente');
    expect(html).toContain('Ana Silva');
    expect(html).toContain('Rua de Teste 10, Lisboa');
    expect(html).not.toContain('em nome do condomínio');
  });

  it('updates the email status when Resend reports opened', async () => {
    const sent = await seedEmail(ctx.ds, {
      issueId: issue.id,
      status: 'sent',
      resendId: 're_abc_123',
    });

    await http()
      .post('/api/v1/webhooks/resend')
      .send({ type: 'email.opened', data: { email_id: 're_abc_123' } })
      .expect(200);

    const rows = await ctx.ds.query(
      'SELECT status, opened_at FROM emails WHERE id = $1',
      [sent.id],
    );
    expect(rows[0].status).toBe('opened');
    expect(rows[0].opened_at).toBeTruthy();
  });

  it('ignores webhook events for unknown resend ids', async () => {
    await http()
      .post('/api/v1/webhooks/resend')
      .send({ type: 'email.opened', data: { email_id: 'does_not_exist' } })
      .expect(200);
  });

  describe('FollowupScheduler.checkFollowups (autonomous follow-up)', () => {
    async function seedOverdueIssueWithSentEmail(opts: { autoFollowup: boolean }) {
      const b = await seedBuilding(ctx.ds, {
        empresaEmail: 'gestao@auto.pt',
        autoFollowup: opts.autoFollowup,
      });
      await seedMember(ctx.ds, {
        buildingId: b.id,
        clerkUserId: 'user_rep',
        role: 'representante',
        phone: '+351900000009',
      });
      const overdue = await seedIssue(ctx.ds, {
        buildingId: b.id,
        reportedByClerkId: 'user_rep',
        status: 'waiting',
        nextFollowupAt: new Date(Date.now() - 60 * 60 * 1000), // 1h ago
      });
      await seedEmail(ctx.ds, {
        issueId: overdue.id,
        status: 'sent',
        resendId: 're_first',
        followupNumber: 0,
      });
      resendMock.__reset();
      return overdue;
    }

    it('auto-sends a follow-up when due, building opted-in and confidence is high', async () => {
      const overdue = await seedOverdueIssueWithSentEmail({ autoFollowup: true });

      await ctx.app.get(FollowupScheduler).checkFollowups();

      const followups = await ctx.ds.query(
        'SELECT * FROM emails WHERE issue_id = $1 AND is_followup = true',
        [overdue.id],
      );
      // Regression guard: the follow-up must survive (a stale-relation save
      // used to orphan-delete it). It must also be auto-sent.
      expect(followups).toHaveLength(1);
      expect(followups[0].status).toBe('sent');
      expect(resendMock.__sent.length).toBeGreaterThanOrEqual(1);
    });

    it('only drafts (does not send) when the building has not opted into auto follow-up', async () => {
      const overdue = await seedOverdueIssueWithSentEmail({ autoFollowup: false });

      await ctx.app.get(FollowupScheduler).checkFollowups();

      const followups = await ctx.ds.query(
        'SELECT * FROM emails WHERE issue_id = $1 AND is_followup = true',
        [overdue.id],
      );
      expect(followups).toHaveLength(1);
      expect(followups[0].status).toBe('draft'); // queued for review, not sent
      expect(resendMock.__sent.length).toBe(0);
    });
  });
});
