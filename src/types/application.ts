export type UserRole = "CASEWORKER" | "VA" | "TAHSILDAR";

export type CertificateType = "INCOME" | "CASTE_INCOME" | "RESIDENCE";

export interface ApplicationIntake {
  certificateType: CertificateType;
  applicantName: string;
  fatherOrSpouseName: string;
  mobile: string;
  aadhaarLast4: string;
  rationCardNo: string;
  village: string;
  hobli: string;
  taluk: string;
  district: string;
  declaredAnnualIncome: number;
  casteCategory?: string;
  yearsOfResidence?: number;
  purposeKn: string;
  purposeEn?: string;
  documentRefs?: Record<string, string>;
}

export type FieldReportDraft = {
  witnessName?: string;
  observedStatus?: string;
  observedIncome?: number;
  serviceFields?: Record<string, string>;
};

export type ApplicationStatus =
  | "PENDING"
  | "RETURNED"
  | "APPROVED"
  | "REJECTED";

export type DocumentStatus = "PENDING" | "VERIFIED" | "MISMATCH" | "MISSING";

export type WorkflowStep = 1 | 2 | 3;

export type LanguageMode = "kn" | "en";

export interface OfficerUser {
  id: string;
  email: string;
  nameKn: string;
  nameEn: string;
  role: UserRole;
  roleKn: string;
  roleEn: string;
  jurisdictionKn: string;
  jurisdictionEn: string;
}

export interface DocumentCheckDTO {
  id: string;
  applicationId: string;
  docKey: string;
  nameKn: string;
  nameEn: string;
  maskedRef: string;
  extractedSummary: string;
  extractedSummaryEn: string;
  status: DocumentStatus;
  officerNote: string;
  sortOrder: number;
}

export interface AuditLogDTO {
  id: string;
  applicationId: string;
  userId?: string | null;
  actorName: string;
  actorRole: string;
  actorRoleKn: string;
  step: number;
  actionType: string;
  actionKn: string;
  actionEn: string;
  details: string;
  aiAssisted: boolean;
  aiSnapshot?: unknown;
  createdAt: string;
}

export interface AIAssistResult {
  titleKn: string;
  titleEn: string;
  summaryKn: string;
  summaryEn: string;
  highlightsKn: string[];
  highlightsEn: string[];
  recommendation?:
    | "FORWARD_TO_VA"
    | "RETURN_TO_CITIZEN"
    | "APPROVE"
    | "RETURN"
    | "REJECT";
  recommendationLabelKn?: string;
  recommendationLabelEn?: string;
  suggestedText: string;
  suggestedTextLabelKn: string;
  suggestedTextLabelEn: string;
  confidenceNoteKn: string;
  confidenceNoteEn: string;
  provider: "gemini" | "fallback";
  modelUsed?: string;
  fieldDraft?: FieldReportDraft;
}

export interface ApplicationDTO {
  id: string;
  rdNumber: string;
  sakalaId: string;
  certificateType: CertificateType;
  applicantName: string;
  applicantNameEn?: string;
  fatherOrSpouseName: string;
  fatherOrSpouseNameEn?: string;
  mobile: string;
  aadhaarMasked: string;
  rationCardNo: string;
  village: string;
  villageEn?: string;
  hobli: string;
  hobliEn?: string;
  taluk: string;
  talukEn?: string;
  district: string;
  districtEn?: string;
  declaredAnnualIncome: number;
  casteCategory?: string | null;
  yearsOfResidence?: number | null;
  purposeKn: string;
  purposeEn: string;
  slaDaysTotal: number;
  dueDate: string;
  daysRemaining: number;
  priorityNoteKn?: string | null;
  priorityNoteEn?: string | null;
  currentStep: WorkflowStep;
  status: ApplicationStatus;

  step1Completed: boolean;
  step1OfficerName?: string | null;
  step1Remarks: string;
  step1MismatchFlag: boolean;
  step1Recommendation: string;
  step1AiOutput?: AIAssistResult | null;
  step1CheckedAt?: string | null;

  step2Completed: boolean;
  step2OfficerName?: string | null;
  step2VisitDate: string;
  step2LocationTag: string;
  step2WitnessName: string;
  step2RoughNotes: string;
  step2FieldReport: string;
  step2ObservedIncome?: number | null;
  step2ObservedStatus: string;
  step2ServiceFields?: Record<string, string>;
  step2AiCrossCheck?: AIAssistResult | null;
  step2CheckedAt?: string | null;

  step3Completed: boolean;
  step3OfficerName?: string | null;
  step3Decision?: string | null;
  step3IssuedCertNo?: string | null;
  step3NoticeDraft: string;
  step3DecisionNotes: string;
  step3AiBrief?: AIAssistResult | null;
  step3DecidedAt?: string | null;

  documents: DocumentCheckDTO[];
  auditLogs: AuditLogDTO[];
  submittedAt: string;
  updatedAt: string;
}
