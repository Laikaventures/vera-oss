/**
 * Runs before every test file (jest `setupFiles`) and is also imported by the
 * global setup. Forces the process onto an isolated TEST database and fake
 * external credentials, so a stray production `.env` can never be touched and
 * the SDK clients instantiate (they are then replaced by the manual mocks /
 * provider overrides).
 */
process.env.NODE_ENV = 'test';

process.env.DB_HOST = process.env.TEST_DB_HOST || '127.0.0.1';
process.env.DB_PORT = process.env.TEST_DB_PORT || '5432';
process.env.DB_USERNAME =
  process.env.TEST_DB_USERNAME || process.env.USER || 'postgres';
process.env.DB_PASSWORD = process.env.TEST_DB_PASSWORD || '';
process.env.DB_NAME = process.env.TEST_DB_NAME || 'vera_test';
process.env.DB_SSL = 'false';

// External services — overridden by manual mocks (resend/twilio) and the
// AiService provider override. Values only need to be truthy.
process.env.CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY || 'sk_test_fake';
process.env.RESEND_API_KEY = 're_test_fake';
process.env.RESEND_FROM_EMAIL = 'vera@test.local';
process.env.TWILIO_ACCOUNT_SID = 'ACtest00000000000000000000000000000';
process.env.TWILIO_AUTH_TOKEN = 'test_token';
process.env.TWILIO_WHATSAPP_NUMBER = '+10000000000';
process.env.GEMINI_API_KEY = 'test';
process.env.DEEPSEEK_API_KEY = 'test';
process.env.RESEND_WEBHOOK_SECRET = 'whsec_dGVzdHNlY3JldHRlc3RzZWNyZXQ=';
process.env.ADMIN_IMPORT_TOKEN = 'test-admin-token';
process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_fake';
process.env.STRIPE_PRICE_MONTHLY = 'price_monthly_test';
process.env.STRIPE_PRICE_YEARLY = 'price_yearly_test';
process.env.STRIPE_PRICE_LIFETIME = 'price_lifetime_test';

// Hard safety net: never let the suite run against a non-test database.
if (!/test/i.test(process.env.DB_NAME || '')) {
  throw new Error(
    `Refusing to run E2E tests against non-test database "${process.env.DB_NAME}". ` +
      `Set TEST_DB_NAME to a database whose name contains "test".`,
  );
}
