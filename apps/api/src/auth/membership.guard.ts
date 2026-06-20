import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { resolveBuildingId } from './building-scope';

/**
 * Ensures the authenticated user is an APPROVED member of the building
 * that the requested resource belongs to. Runs after ClerkGuard.
 *
 * Resolves the building from route params:
 *  - :buildingId directly
 *  - :id on /buildings/:id routes
 *  - :id / :issueId on /issues routes (issue -> building)
 *  - :id on /emails routes (email -> issue -> building)
 *  - :id on /deadlines routes (deadline -> building)
 *  - :id on /members routes (member -> building)
 * If no building can be resolved (non-scoped endpoint), access is allowed.
 */
@Injectable()
export class MembershipGuard implements CanActivate {
  constructor(@InjectDataSource() private dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const clerkUserId = req.clerkUserId;
    if (!clerkUserId) throw new ForbiddenException('Não autenticado');

    const buildingId = await resolveBuildingId(this.dataSource, req);
    if (!buildingId) return true; // non-scoped endpoint (list, dashboard, me, join)

    const rows = await this.dataSource.query(
      `SELECT 1 FROM members WHERE clerk_user_id = $1 AND building_id = $2 AND status = 'approved' LIMIT 1`,
      [clerkUserId, buildingId],
    );
    if (!rows || rows.length === 0) {
      throw new ForbiddenException('Não é membro deste prédio');
    }
    // Expose the resolved building to downstream guards/handlers.
    req.buildingId = buildingId;
    return true;
  }
}
