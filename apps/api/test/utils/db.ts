import { randomBytes } from 'crypto';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PendingStateService } from '../../src/whatsapp/pending-state.service';

const TABLES = [
  'comments',
  'documents',
  'emails',
  'legal_deadlines',
  'issues',
  'members',
  'buildings',
  'management_companies',
  'subscriptions',
];

/** Wipe every table between tests for full isolation. */
export async function resetDb(ds: DataSource): Promise<void> {
  await ds.query(
    `TRUNCATE TABLE ${TABLES.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`,
  );
}

/** Clear the in-memory WhatsApp conversation state (singleton in the app). */
export function clearPendingState(app: INestApplication): void {
  const ps = app.get(PendingStateService) as any;
  ps.emailApprovals?.clear?.();
  ps.issueConfirmations?.clear?.();
  ps.contextPending?.clear?.();
}

export function inviteCode(): string {
  return randomBytes(6).toString('hex');
}

export interface SeededBuilding {
  id: string;
  invite_code: string;
  empresa_email: string | null;
  [k: string]: any;
}

export async function seedBuilding(
  ds: DataSource,
  o: Partial<{
    address: string;
    name: string;
    empresaName: string | null;
    empresaEmail: string | null;
    managementType: string;
    concelho: string | null;
    autoFollowup: boolean;
    inviteCode: string;
  }> = {},
): Promise<SeededBuilding> {
  const rows = await ds.query(
    `INSERT INTO buildings
       (address, name, empresa_name, empresa_email, management_type, concelho, auto_followup, invite_code)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      o.address ?? 'Rua de Teste 10, Lisboa',
      o.name ?? 'Prédio Teste',
      o.empresaName === undefined ? 'Gestão XPTO Lda' : o.empresaName,
      o.empresaEmail === undefined ? 'empresa@xpto.pt' : o.empresaEmail,
      o.managementType ?? 'empresa',
      o.concelho ?? null,
      o.autoFollowup ?? false,
      o.inviteCode ?? inviteCode(),
    ],
  );
  return rows[0];
}

export async function seedMember(
  ds: DataSource,
  o: {
    buildingId: string;
    clerkUserId: string;
    role?: 'representante' | 'condomino';
    status?: 'pending' | 'approved' | 'rejected';
    name?: string | null;
    email?: string | null;
    phone?: string | null;
  },
): Promise<any> {
  const rows = await ds.query(
    `INSERT INTO members
       (building_id, clerk_user_id, role, status, name, email, phone)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      o.buildingId,
      o.clerkUserId,
      o.role ?? 'condomino',
      o.status ?? 'approved',
      o.name ?? null,
      o.email ?? null,
      o.phone ?? null,
    ],
  );
  return rows[0];
}

export async function seedIssue(
  ds: DataSource,
  o: {
    buildingId: string;
    reportedByClerkId: string;
    title?: string;
    description?: string;
    status?: string;
    urgency?: string;
    category?: string;
    resolvedAt?: Date | null;
    nextFollowupAt?: Date | null;
    affectedClerkIds?: string[] | null;
  },
): Promise<any> {
  const rows = await ds.query(
    `INSERT INTO issues
       (building_id, reported_by_clerk_id, title, description, status, urgency, category,
        resolved_at, next_followup_at, affected_clerk_ids)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING *`,
    [
      o.buildingId,
      o.reportedByClerkId,
      o.title ?? 'Problema de teste',
      o.description ?? 'Descrição do problema de teste.',
      o.status ?? 'reported',
      o.urgency ?? 'normal',
      o.category ?? 'outro',
      o.resolvedAt ?? null,
      o.nextFollowupAt ?? null,
      o.affectedClerkIds ?? [o.reportedByClerkId],
    ],
  );
  return rows[0];
}

export async function seedEmail(
  ds: DataSource,
  o: {
    issueId: string;
    subject?: string;
    bodyHtml?: string;
    sentTo?: string;
    status?: 'draft' | 'sent' | 'delivered' | 'opened' | 'bounced';
    resendId?: string | null;
    isFollowup?: boolean;
    followupNumber?: number;
    openedAt?: Date | null;
  },
): Promise<any> {
  const rows = await ds.query(
    `INSERT INTO emails
       (issue_id, subject, body_html, sent_to, status, resend_id, is_followup, followup_number, opened_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [
      o.issueId,
      o.subject ?? 'Assunto de teste',
      o.bodyHtml ?? '<p>Corpo</p>',
      o.sentTo ?? 'empresa@xpto.pt',
      o.status ?? 'draft',
      o.resendId ?? null,
      o.isFollowup ?? false,
      o.followupNumber ?? 0,
      o.openedAt ?? null,
    ],
  );
  return rows[0];
}

export async function seedDeadline(
  ds: DataSource,
  o: {
    buildingId: string;
    title?: string;
    nextDue: string; // YYYY-MM-DD
    alerted?: boolean;
    frequencyMonths?: number;
  },
): Promise<any> {
  const rows = await ds.query(
    `INSERT INTO legal_deadlines
       (building_id, title, next_due, alerted, frequency_months)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      o.buildingId,
      o.title ?? 'Inspeção de elevador',
      o.nextDue,
      o.alerted ?? false,
      o.frequencyMonths ?? 12,
    ],
  );
  return rows[0];
}

export async function seedCompany(
  ds: DataSource,
  o: {
    name?: string;
    nif?: string | null;
    concelho?: string | null;
    email?: string | null;
    verified?: boolean;
    source?: string;
  } = {},
): Promise<any> {
  const rows = await ds.query(
    `INSERT INTO management_companies (name, nif, concelho, email, verified, source)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      o.name ?? 'Gestão Teste Lda',
      o.nif ?? null,
      o.concelho ?? null,
      o.email ?? null,
      o.verified ?? false,
      o.source ?? 'crowdsource',
    ],
  );
  return rows[0];
}

export async function seedSubscription(
  ds: DataSource,
  o: {
    clerkUserId: string;
    status?: string;
    plan?: string;
    trialEndsAt?: Date | null;
  },
): Promise<any> {
  const rows = await ds.query(
    `INSERT INTO subscriptions (clerk_user_id, status, plan, trial_ends_at)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [
      o.clerkUserId,
      o.status ?? 'active',
      o.plan ?? 'monthly',
      o.trialEndsAt ?? null,
    ],
  );
  return rows[0];
}

/** supertest parser that accumulates a binary response (e.g. PDF) into a Buffer. */
export function binaryParser(res: any, cb: (err: any, body: Buffer) => void): void {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
  res.on('end', () => cb(null, Buffer.concat(chunks)));
}
