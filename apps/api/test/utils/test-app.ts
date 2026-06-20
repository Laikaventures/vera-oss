import {
  ExecutionContext,
  INestApplication,
  UnauthorizedException,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SchedulerRegistry } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { AiService } from '../../src/ai/ai.service';
import { ClerkGuard } from '../../src/auth/clerk.guard';
import { OnboardingService } from '../../src/whatsapp/onboarding.service';
import { WeatherService } from '../../src/compliance/weather.service';
import { AllExceptionsFilter } from '../../src/common/all-exceptions.filter';

/**
 * Deterministic, offline stand-in for every Gemini call. Each method is a
 * jest.fn so individual tests can override a single call with
 * `ctx.ai.<method>.mockResolvedValueOnce(...)`.
 */
export function createAiMock() {
  return {
    detectAndTranslate: jest.fn(async (text: string) => ({
      originalLanguage: 'pt',
      isPortuguese: true,
      translated: text,
    })),
    categorizeIssue: jest.fn(async () => 'elevador'),
    estimateCost: jest.fn(async () => ({
      min: 500,
      max: 2000,
      note: 'estimativa de teste',
    })),
    detectPatterns: jest.fn(async () => ({
      hasPattern: false,
      insight: '',
      recommendation: '',
    })),
    findDuplicates: jest.fn(async () => [] as any[]),
    draftEmail: jest.fn(async () => ({
      subject: 'Assunto de teste',
      bodyHtml: '<p>Corpo de teste gerado pela Vera.</p>',
    })),
    parseWhatsAppMessage: jest.fn(async (message: string) => ({
      isIssue: true,
      title: 'Elevador avariado',
      description: message,
      location: 'elevador',
      urgency: 'critical' as const,
    })),
    transcribeAudio: jest.fn(async () => 'o elevador está avariado'),
    analyzeEmpresaReply: jest.fn(async () => ({
      classification: 'compromisso' as const,
      summary: 'A empresa comprometeu-se a resolver.',
      suggestedStatus: 'in_progress' as const,
      recommendation: 'Aguardar a intervenção.',
    })),
    extractFromPdf: jest.fn(async () => ({
      docType: 'ata',
      summary: 'Resumo de teste da ata.',
      dates: ['2026-01-15'],
      amounts: ['1.500€'],
      decisions: ['Aprovar orçamento'],
      actionItems: ['Pedir orçamentos'],
    })),
    compareQuotes: jest.fn(async () => ({
      comparison: [],
      recommendation: 'Recomendação de teste.',
    })),
  };
}

export type AiMock = ReturnType<typeof createAiMock>;

/**
 * Replaces ONLY the Clerk JWT check: a request authenticates by sending an
 * `x-test-user` header that becomes `req.clerkUserId`. The real MembershipGuard
 * still runs against the test database, so authorization is genuinely tested.
 */
const fakeClerkGuard = {
  canActivate: (context: ExecutionContext): boolean => {
    const req = context.switchToHttp().getRequest();
    const header = req.headers['x-test-user'];
    if (!header) {
      throw new UnauthorizedException('Missing authorization token');
    }
    req.clerkUserId = Array.isArray(header) ? header[0] : header;
    return true;
  },
};

export interface TestCtx {
  app: INestApplication;
  ds: DataSource;
  ai: AiMock;
  weather: { geocode: jest.Mock; checkSevereWeather: jest.Mock };
}

export async function createTestApp(): Promise<TestCtx> {
  const ai = createAiMock();
  const weather = {
    geocode: jest.fn(async () => null as { lat: number; lon: number } | null),
    checkSevereWeather: jest.fn(async () => ({ severe: false, reason: '' })),
  };

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(AiService)
    .useValue(ai)
    .overrideProvider(WeatherService)
    .useValue(weather)
    // Onboarding fires WhatsApp messages with real 2s delays — no-op in tests.
    .overrideProvider(OnboardingService)
    .useValue({ onboardMember: jest.fn(async () => {}) })
    .overrideGuard(ClerkGuard)
    .useValue(fakeClerkGuard)
    .compile();

  const app = moduleRef.createNestApplication({ rawBody: true });
  // Mirror the production bootstrap (main.ts) so routes, validation and the
  // exception filter behave identically under test.
  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.init();

  // Stop scheduled cron jobs so they can't fire mid-suite.
  try {
    const registry = app.get(SchedulerRegistry, { strict: false });
    registry.getCronJobs().forEach((job) => {
      try {
        job.stop();
      } catch {
        /* noop */
      }
    });
  } catch {
    /* no schedulers registered */
  }

  const ds = app.get(DataSource);
  return { app, ds, ai, weather };
}
