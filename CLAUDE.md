# Vera — Project Rules

## What is Vera?
AI-powered condominium issue tracker. Condóminos report building problems, Vera drafts formal emails to the empresa de gestão, tracks delivery/opens, and auto-follows up until they respond.

## Stack
- **Frontend:** React + Vite + TypeScript + Tailwind + shadcn/ui (`apps/web`)
- **Backend:** NestJS + TypeScript (`apps/api`)
- **Database:** DigitalOcean Managed PostgreSQL
- **Storage:** DigitalOcean Spaces
- **Auth:** Clerk
- **Email:** Resend (with open tracking)
- **WhatsApp:** Twilio
- **AI:** DeepSeek (text: emails, parsing, analysis) + Gemini (multimodal: voice transcription, PDF/image extraction)

## Commands
- `npm run dev:api` — start NestJS in dev mode
- `npm run dev:web` — start Vite dev server
- `npm run build` — build both apps
- `npm run lint` — lint both apps
- `npm test` — run backend E2E tests (needs local Postgres)

## Testing
- Backend E2E tests live in `apps/api/test/*.e2e-spec.ts` (supertest + real Postgres).
- They hit the real HTTP stack and a real `vera_test` DB; only the external
  boundaries are faked: `AiService` (provider override), Resend & Twilio
  (`apps/api/__mocks__`). The real `MembershipGuard` runs, so authorization is
  genuinely tested; only the Clerk JWT check is replaced by an `x-test-user` header.
- Run locally: `npm test` (creates/uses `vera_test` on local Postgres).
- CI (`.github/workflows/ci.yml`) runs them on every push/PR and gates deploy.
- When you add an endpoint, entity column, or autonomous behaviour, add/extend a spec.

## Rules
- Always `npm run build` after changes to verify
- Backend API prefix: `/api/v1`
- All database queries scoped by `building_id` (multi-tenant)
- Roles: `representante` (champion condómino) and `condómino`
- The empresa de gestão has NO account — they are the target, not a user
- Portuguese for user-facing strings, English for code
