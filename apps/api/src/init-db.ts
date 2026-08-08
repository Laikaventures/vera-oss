import { DataSource } from 'typeorm';
import { getSslConfig } from './config/database.config';

export async function initDatabase() {
  const ds = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: getSslConfig(),
  });

  await ds.initialize();

  await ds.query(`
    CREATE TABLE IF NOT EXISTS "buildings" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "address" varchar NOT NULL,
      "name" varchar,
      "postal_code" varchar,
      "concelho" varchar,
      "freguesia" varchar,
      "num_fracoes" int,
      "year_built" int,
      "nif" varchar,
      "management_type" varchar DEFAULT 'empresa',
      "empresa_name" varchar,
      "empresa_email" varchar,
      "empresa_nif" varchar,
      "empresa_phone" varchar,
      "empresa_address" varchar,
      "empresa_website" varchar,
      "empresa_emails" jsonb DEFAULT '[]',
      "notify_all_updates" boolean DEFAULT true,
      "notify_resolved_only" boolean DEFAULT false,
      "notify_own_issues_only" boolean DEFAULT false,
      "auto_followup" boolean DEFAULT false,
      "invite_code" varchar UNIQUE NOT NULL,
      "created_at" timestamp DEFAULT now(),
      "updated_at" timestamp DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "members" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "clerk_user_id" varchar NOT NULL,
      "building_id" uuid REFERENCES "buildings"("id") ON DELETE CASCADE,
      "role" varchar DEFAULT 'condomino',
      "status" varchar DEFAULT 'pending',
      "name" varchar,
      "email" varchar,
      "phone" varchar,
      "fracao" varchar,
      "ownership_type" varchar,
      "permilagem" numeric(5,2),
      "created_at" timestamp DEFAULT now(),
      "updated_at" timestamp DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "issues" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "building_id" uuid REFERENCES "buildings"("id") ON DELETE CASCADE,
      "reported_by_clerk_id" varchar NOT NULL,
      "title" varchar NOT NULL,
      "description" text NOT NULL,
      "location" varchar,
      "urgency" varchar DEFAULT 'normal',
      "status" varchar DEFAULT 'reported',
      "category" varchar DEFAULT 'outro',
      "photo_urls" text[] DEFAULT '{}',
      "affected_count" int DEFAULT 1,
      "affected_clerk_ids" text[] DEFAULT '{}',
      "resolved_at" timestamp,
      "checkin_sent" boolean DEFAULT false,
      "original_language" varchar,
      "original_text" text,
      "cost_estimate" jsonb,
      "pattern_insight" text,
      "last_reply_analysis" jsonb,
      "next_followup_at" timestamp,
      "followup_count" int DEFAULT 0,
      "created_at" timestamp DEFAULT now(),
      "updated_at" timestamp DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "emails" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "issue_id" uuid REFERENCES "issues"("id") ON DELETE CASCADE,
      "resend_id" varchar,
      "subject" varchar NOT NULL,
      "body_html" text NOT NULL,
      "sent_to" varchar NOT NULL,
      "status" varchar DEFAULT 'draft',
      "is_followup" boolean DEFAULT false,
      "followup_number" int DEFAULT 0,
      "opened_at" timestamp,
      "delivered_at" timestamp,
      "created_at" timestamp DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "legal_deadlines" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "building_id" uuid REFERENCES "buildings"("id") ON DELETE CASCADE,
      "title" varchar NOT NULL,
      "description" text,
      "last_date" date,
      "next_due" date NOT NULL,
      "frequency_months" int DEFAULT 12,
      "alerted" boolean DEFAULT false,
      "created_at" timestamp DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "documents" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "building_id" uuid REFERENCES "buildings"("id") ON DELETE CASCADE,
      "issue_id" uuid REFERENCES "issues"("id") ON DELETE CASCADE,
      "uploaded_by_clerk_id" varchar NOT NULL,
      "filename" varchar NOT NULL,
      "url" varchar NOT NULL,
      "doc_type" varchar DEFAULT 'outro',
      "extracted_data" jsonb,
      "created_at" timestamp DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "comments" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "issue_id" uuid REFERENCES "issues"("id") ON DELETE CASCADE,
      "author_clerk_id" varchar NOT NULL,
      "author_name" varchar,
      "content" text NOT NULL,
      "created_at" timestamp DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS "management_companies" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "name" varchar NOT NULL,
      "nif" varchar UNIQUE,
      "email" varchar,
      "phone" varchar,
      "address" varchar,
      "postal_code" varchar,
      "concelho" varchar,
      "distrito" varchar,
      "website" varchar,
      "cae" varchar DEFAULT '68322',
      "source" varchar DEFAULT 'crowdsource',
      "verified" boolean DEFAULT false,
      "created_at" timestamp DEFAULT now(),
      "updated_at" timestamp DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS "idx_mgmt_companies_name" ON "management_companies" ("name");

    CREATE TABLE IF NOT EXISTS "subscriptions" (
      "id" uuid DEFAULT gen_random_uuid() PRIMARY KEY,
      "clerk_user_id" varchar UNIQUE NOT NULL,
      "status" varchar DEFAULT 'none',
      "plan" varchar,
      "stripe_customer_id" varchar,
      "stripe_subscription_id" varchar,
      "current_period_end" timestamp,
      "created_at" timestamp DEFAULT now(),
      "updated_at" timestamp DEFAULT now()
    );
  `);

  // Add columns to existing tables (safe — IF NOT EXISTS / catches errors)
  const alterQueries = [
    'ALTER TABLE buildings ADD COLUMN IF NOT EXISTS "auto_followup" boolean DEFAULT false',
    'ALTER TABLE issues ADD COLUMN IF NOT EXISTS "original_language" varchar',
    'ALTER TABLE issues ADD COLUMN IF NOT EXISTS "original_text" text',
    'ALTER TABLE issues ADD COLUMN IF NOT EXISTS "cost_estimate" jsonb',
    'ALTER TABLE issues ADD COLUMN IF NOT EXISTS "pattern_insight" text',
    'ALTER TABLE issues ADD COLUMN IF NOT EXISTS "last_reply_analysis" jsonb',
    'ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS "trial_ends_at" timestamp',
  ];
  for (const q of alterQueries) {
    try { await ds.query(q); } catch {}
  }

  console.log('DB tables verified/created');
  await ds.destroy();
}
