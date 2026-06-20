import { DataSource } from 'typeorm';

/**
 * Resolve the building id a request operates on, from its route params.
 * Shared by MembershipGuard, RepresentanteGuard and BuildingActiveGuard so
 * every building-scoped guard sees the same building (issue/email/deadline/
 * member ids are dereferenced to their building). Returns null for
 * non-scoped endpoints (lists, dashboard, me, join, invite preview).
 */
export async function resolveBuildingId(
  dataSource: DataSource,
  req: any,
): Promise<string | null> {
  const p = req.params || {};
  const path: string = req.route?.path || req.url || '';

  if (p.buildingId) return p.buildingId;
  if (p.issueId) return buildingFromIssue(dataSource, p.issueId);

  if (p.id) {
    if (path.includes('/buildings/')) return p.id;
    if (path.includes('/issues/')) return buildingFromIssue(dataSource, p.id);
    if (path.includes('/emails/')) return buildingFromEmail(dataSource, p.id);
    if (path.includes('/deadlines/')) return buildingFromDeadline(dataSource, p.id);
    if (path.includes('/members/')) return buildingFromMember(dataSource, p.id);
  }
  return null;
}

async function firstVal(
  dataSource: DataSource,
  sql: string,
  params: any[],
): Promise<string | null> {
  try {
    const rows = await dataSource.query(sql, params);
    return rows?.[0]?.building_id || null;
  } catch {
    return null;
  }
}

const buildingFromIssue = (ds: DataSource, id: string) =>
  firstVal(ds, 'SELECT building_id FROM issues WHERE id = $1', [id]);
const buildingFromEmail = (ds: DataSource, id: string) =>
  firstVal(
    ds,
    'SELECT i.building_id FROM emails e JOIN issues i ON i.id = e.issue_id WHERE e.id = $1',
    [id],
  );
const buildingFromDeadline = (ds: DataSource, id: string) =>
  firstVal(ds, 'SELECT building_id FROM legal_deadlines WHERE id = $1', [id]);
const buildingFromMember = (ds: DataSource, id: string) =>
  firstVal(ds, 'SELECT building_id FROM members WHERE id = $1', [id]);
