export interface AuditPayload {
  step: number;
  actionType: string;
  actionKn: string;
  actionEn: string;
  details: string;
}

export class WorkflowError extends Error {
  constructor(readonly messageKn: string, messageEn: string) {
    super(messageEn);
  }
}

export function invalidWorkflow(messageKn: string, messageEn: string): never {
  throw new WorkflowError(messageKn, messageEn);
}
