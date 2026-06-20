import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import helmet from 'helmet';
import type { ServerResponse } from 'http';
import { AppModule } from './app.module';
import { initDatabase } from './init-db';
import { AllExceptionsFilter } from './common/all-exceptions.filter';

async function bootstrap() {
  await initDatabase();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true, // Stripe/Resend webhook signature verification needs the raw body
  });

  app.use(helmet());

  app.setGlobalPrefix('api/v1');

  // Serve user uploads as untrusted downloads: nosniff + attachment so a
  // crafted SVG/HTML can never be rendered/executed inline from our origin.
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
    setHeaders: (res: ServerResponse) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'attachment');
    },
  });

  const allowedOrigins = [
    'http://localhost:5173',
    'https://speakwithkora.ai',
    'https://app.speakwithkora.ai',
    'https://vera-32mhw.ondigitalocean.app',
    process.env.FRONTEND_URL,
  ].filter(Boolean);

  app.enableCors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) {
        cb(null, true);
      } else {
        cb(null, false);
      }
    },
    credentials: true,
  });

  app.useGlobalFilters(new AllExceptionsFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
