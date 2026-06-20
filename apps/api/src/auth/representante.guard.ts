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
 * Requires the authenticated user to be the APPROVED representante of the
 * building the request targets. Runs after ClerkGuard (sets req.clerkUserId).
 * Use on representante-only actions: editing/deleting a building, rotating the
 * invite code, etc.
 */
@Injectable()
export class RepresentanteGuard implements CanActivate {
  constructor(@InjectDataSource() private dataSource: DataSource) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const clerkUserId = req.clerkUserId;
    if (!clerkUserId) throw new ForbiddenException('Não autenticado');

    const buildingId =
      req.buildingId || (await resolveBuildingId(this.dataSource, req));
    if (!buildingId) throw new ForbiddenException('Prédio não encontrado');

    const rows = await this.dataSource.query(
      `SELECT 1 FROM members
        WHERE clerk_user_id = $1 AND building_id = $2
          AND role = 'representante' AND status = 'approved' LIMIT 1`,
      [clerkUserId, buildingId],
    );
    if (!rows || rows.length === 0) {
      throw new ForbiddenException('Apenas o representante pode fazer isto');
    }
    return true;
  }
}
