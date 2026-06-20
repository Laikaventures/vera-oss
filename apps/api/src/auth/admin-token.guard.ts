import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'crypto';

/**
 * Protects ops endpoints (e.g. bulk company import) with a static shared
 * secret sent as `x-admin-token`, compared to ADMIN_IMPORT_TOKEN. Denies all
 * access when the token is not configured (safe default). The comparison is
 * constant-time to avoid leaking the token via timing.
 */
@Injectable()
export class AdminTokenGuard implements CanActivate {
  constructor(private config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const expected = this.config.get<string>('ADMIN_IMPORT_TOKEN');
    const provided = req.headers['x-admin-token'];
    if (!expected || typeof provided !== 'string' || !safeEqual(provided, expected)) {
      throw new ForbiddenException('Admin token em falta ou inválido');
    }
    return true;
  }
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}
