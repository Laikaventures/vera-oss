# Vera

**AI-powered condominium issue tracker.** Condóminos report building problems;
Vera drafts formal emails to the management company (*empresa de gestão*),
tracks delivery and opens, and auto-follows up until they respond — holding the
management company accountable.

> Open source (MIT). Self-host it for free, or use the hosted version and pay on
> the site. Fork it, run it for your building, make it your own.

## Features

- **Report issues** via the web app or WhatsApp (text, voice notes, photos).
- **AI-drafted formal emails** to the management company, in European Portuguese,
  with escalating follow-up tone.
- **Delivery & open tracking** + autonomous follow-ups until the company responds.
- **Accountability score** per management company (response rate, resolution time).
- **Documents**: upload minutes/quotes/invoices; AI extracts the key data and
  compares quotes.
- **Legal deadlines** with reminders (inspections, insurance, maintenance).
- **Multi-tenant**: every building is isolated; roles are *representante*
  (the champion condómino) and *condómino*. The management company is the
  target, not a user — it has no account.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | React + Vite + TypeScript + Tailwind + shadcn/ui (`apps/web`) |
| Backend | NestJS + TypeScript (`apps/api`) |
| Database | PostgreSQL (TypeORM) |
| Auth | [Clerk](https://clerk.com) |
| Email | [Resend](https://resend.com) (with open tracking) |
| WhatsApp | [Twilio](https://twilio.com) |
| AI | [DeepSeek](https://deepseek.com) (text) + [Gemini](https://ai.google.dev) (voice/PDF) |
| Payments | [Stripe](https://stripe.com) (optional) |

## Monorepo layout

```
apps/
  api/   NestJS API (REST, /api/v1)
  web/   React + Vite single-page app
.do/     Example DigitalOcean App Platform spec
```

## Quick start (local)

Prerequisites: Node 22+, a local PostgreSQL, and accounts for the services you
want to enable (the app degrades gracefully when a provider key is missing).

```bash
git clone https://github.com/<your-org>/vera.git
cd vera

# API
cd apps/api
cp .env.example .env        # fill in your keys + DB
npm install
npm run start:dev           # http://localhost:3000/api/v1

# Web (new terminal)
cd apps/web
cp .env.example .env        # VITE_CLERK_PUBLISHABLE_KEY + VITE_API_URL
npm install
npm run dev                 # http://localhost:5173
```

### Environment

All configuration is via environment variables — see
[`apps/api/.env.example`](apps/api/.env.example) and
[`apps/web/.env.example`](apps/web/.env.example). **Never commit real secrets.**
For production, set them as encrypted secrets in your host (e.g. the
DigitalOcean console), not in `.do/app.yaml`.

Webhooks are signature-verified: set `RESEND_WEBHOOK_SECRET` (Svix) and
`TWILIO_WHATSAPP_WEBHOOK_URL` for the email/WhatsApp webhooks to work.

## Tests

```bash
cd apps/api && npm run test:e2e   # needs a local Postgres; uses a `vera_test` DB
```

E2E tests hit the real HTTP stack and a real Postgres; only external boundaries
(AI, Resend, Twilio) are faked. Authorization (membership/role guards) is
genuinely exercised.

## Deploy

`.do/app.yaml` is an example [DigitalOcean App Platform](https://www.digitalocean.com/products/app-platform)
spec. Point it at your fork, set the secrets in the console, and deploy. Any
Node host works — the API is a standard NestJS app and the web app is a static
build.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: see
[SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Laikaventures.
