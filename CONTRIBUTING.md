# Contributing to Vera

Thanks for your interest! Vera is MIT-licensed — contributions, forks and
self-hosting are all welcome.

## Ground rules

- **User-facing strings in European Portuguese, code in English.**
- The app is **multi-tenant**: every building-scoped query must be scoped by
  `building_id`, and protected by the membership/role guards in
  `apps/api/src/auth`. Never trust a client-supplied id without re-checking
  membership.
- Roles are `representante` and `condómino`. The management company is the
  target, not a user — it never has an account.
- **Never commit secrets.** Use `.env` (gitignored) locally and encrypted host
  secrets in production. `.do/app.yaml` must stay secret-free.

## Workflow

1. Fork and create a branch (`feat/...`, `fix/...`).
2. Make your change. Run the build and tests:
   ```bash
   npm run build      # both apps must type-check
   cd apps/api && npm run test:e2e   # needs a local Postgres
   ```
3. When you add an endpoint, entity column, or autonomous behaviour, add or
   extend an E2E spec in `apps/api/test/*.e2e-spec.ts`. Security-relevant
   changes (authz, webhooks, uploads) should come with a regression test.
4. Open a pull request describing the change and how you tested it.

CI runs the E2E suite on every PR and must be green before merge.

## Reporting bugs / ideas

Open a GitHub issue with steps to reproduce (for bugs) or the problem you're
trying to solve (for features).
