# Security Policy

## Reporting a vulnerability

Please **do not** open a public issue for security vulnerabilities. Instead,
report them privately via GitHub's [private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)
("Report a vulnerability" on the Security tab), or email the maintainers.

We aim to acknowledge reports within a few days and will keep you updated on the
fix and disclosure timeline.

## Handling secrets

- Configuration is via environment variables only. `.env` files are gitignored
  and `.do/app.yaml` is kept secret-free — set real values as encrypted host
  secrets.
- If you self-host, generate your **own** keys for every provider (Clerk,
  Resend, Gemini, DeepSeek, Twilio, Stripe). Do not reuse keys from anywhere.
- Webhooks (Stripe, Resend, Twilio) are signature-verified; set the
  corresponding signing secrets so forged events are rejected.

## Hardening notes

The backend enforces multi-tenant authorization via membership/role guards,
rate-limits expensive AI endpoints, sanitizes outbound email HTML, restricts
file uploads to images/PDFs served as non-renderable attachments, and validates
all inbound webhooks. When extending the app, keep these invariants.
