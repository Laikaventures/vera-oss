import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BillingService } from './billing.service';
import { resolveBuildingId } from '../auth/building-scope';

/**
 * Building-wide blackout. A building's access keys off its representante's
 * (owner's) subscription, not the current user's. When that plan has lapsed the
 * whole building goes dark: this guard throws 402 with code
 * `building_plan_expired` so any member is stopped from acting on it.
 *
 * Resolves the building from any building-scoped route (buildingId, issueId,
 * or :id on building/issue/email/deadline/member paths) via the shared
 * resolver, so it works on issue- and email-scoped routes too. Fails open only
 * when no building can be resolved (non-scoped endpoint).
 */
@Injectable()
export class BuildingActiveGuard implements CanActivate {
  constructor(
    private billing: BillingService,
    @InjectDataSource() private dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const buildingId =
      req.buildingId || (await resolveBuildingId(this.dataSource, req));
    if (!buildingId) return true; // non-scoped endpoint

    const rows = await this.dataSource.query(
      `SELECT clerk_user_id FROM members
        WHERE building_id = $1 AND role = 'representante' AND status = 'approved'
        LIMIT 1`,
      [buildingId],
    );
    const repId = rows?.[0]?.clerk_user_id;
    if (!repId) return true; // fail open: no representante resolvable

    const status = await this.billing.getStatus(repId);
    if (!status.active) {
      throw new HttpException(
        {
          statusCode: 402,
          message: 'O plano deste prédio expirou',
          code: 'building_plan_expired',
        },
        402,
      );
    }
    return true;
  }
}
