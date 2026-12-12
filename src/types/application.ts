export type CertificateType = "income" | "caste" | "domicile";

export type ApplicationStatus =
  | "pending"
  | "in_progress"
  | "returned"
  | "approved"
  | "rejected";

export type WorkflowStep = 1 | 2 | 3 | 4;

export type DocumentCheckStatus = "pending" | "verified" | "mismatch" | "missing";

export interface DocumentItem {
  id: string;
  nameKn: string;
  nameEn: string;
  extractedSummary: string;
  status: DocumentCheckStatus;
  note?: string;
}

export interface Step1Data {
  completed: boolean;
  officerName?: string;
  remarks: string;
  mismatchFlag: boolean;
  checkedAt?: string;
}

export interface Step2Data {
  completed: boolean;
  officerName?: string;
  visitDate: string;
  locationTag: string;
  witnessName: string;
  witnessRelation: string;
  roughNotes: string;
  mahajarReport: string;
  observedIncomeOrStatus: string;
  checkedAt?: string;
}

export interface Step3Data {
  completed: boolean;
  officerName?: string;
  eligibilityVerified: boolean;
  riRecommendation: "recommend_approve" | "return_to_va" | "recommend_reject" | "";
  remarks: string;
  checkedAt?: string;
}

export interface Step4Data {
  completed: boolean;
  officerName?: string;
  finalAction?: "approved" | "returned" | "rejected";
  certificateNumber?: string;
  returnReasons?: string[];
  decisionRemarks: string;
  citizenSmsDraft: string;
  decidedAt?: string;
}

export interface HistoryEvent {
  id: string;
  timestamp: string;
  actorName: string;
  actorRoleKn: string;
  step: WorkflowStep;
  actionKn: string;
  actionEn: string;
  details: string;
  aiAssisted?: boolean;
}

export interface Application {
  id: string;
  sakalaId: string;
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
  submittedAt: string;
  slaDaysTotal: number;
  daysRemaining: number;
  priorityReasonKn?: string;
  currentStep: WorkflowStep;
  status: ApplicationStatus;
  documents: DocumentItem[];
  step1: Step1Data;
  step2: Step2Data;
  step3: Step3Data;
  step4: Step4Data;
  history: HistoryEvent[];
}

export interface OfficerUser {
  id: string;
  email: string;
  nameKn: string;
  nameEn: string;
  role: "va" | "ri" | "tahsildar";
  roleKn: string;
  roleEn: string;
  jurisdictionKn: string;
}

export interface AIAssistResult {
  titleKn: string;
  summaryKn: string;
  highlights: string[];
  suggestedText?: string;
  suggestedTextLabelKn?: string;
  confidenceNoteKn: string;
  provider: "gemini" | "local-rules";
}
