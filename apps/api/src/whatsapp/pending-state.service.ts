import { Injectable } from '@nestjs/common';

@Injectable()
export class PendingStateService {
  private emailApprovals = new Map<string, string>();
  private issueConfirmations = new Map<string, any>();
  private contextPending = new Map<string, { issueId: string; buildingId: string }>();

  getEmailApproval(phone: string) { return this.emailApprovals.get(phone); }
  setEmailApproval(phone: string, emailId: string) { this.emailApprovals.set(phone, emailId); }
  deleteEmailApproval(phone: string) { this.emailApprovals.delete(phone); }
  hasEmailApproval(phone: string) { return this.emailApprovals.has(phone); }

  getIssueConfirmation(phone: string) { return this.issueConfirmations.get(phone); }
  setIssueConfirmation(phone: string, data: any) { this.issueConfirmations.set(phone, data); }
  deleteIssueConfirmation(phone: string) { this.issueConfirmations.delete(phone); }
  hasIssueConfirmation(phone: string) { return this.issueConfirmations.has(phone); }

  getContext(phone: string) { return this.contextPending.get(phone); }
  setContext(phone: string, data: { issueId: string; buildingId: string }) { this.contextPending.set(phone, data); }
  deleteContext(phone: string) { this.contextPending.delete(phone); }
  hasContext(phone: string) { return this.contextPending.has(phone); }
}
