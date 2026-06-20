export interface IssueStats {
  total: number;
  open: number;
  resolved: number;
  byUrgency: {
    critical: number;
    normal: number;
    low: number;
  };
  byStatus: Record<string, number>;
  avgResponseDays: number | null;
}
