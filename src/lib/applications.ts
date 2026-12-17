import { Application, AuditLog, DocumentCheck } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  AIAssistResult,
  ApplicationDTO,
  WorkflowStep,
} from "@/types/application";
import { ensureDatabaseSeeded } from "@/lib/seedData";
import { cleanServiceFields } from "@/lib/fieldReport";
import { remainingSlaDays, transliterateToEn } from "@/lib/localeDisplay";

type ApplicationWithRelations = Application & {
  documents: DocumentCheck[];
  auditLogs: AuditLog[];
};

export function toApplicationDTO(
  row: ApplicationWithRelations
): ApplicationDTO {
  const decided = row.status === "APPROVED" || row.status === "REJECTED";
  const slaReference = (decided && row.step3DecidedAt) || new Date();
  return {
    id: row.id,
    rdNumber: row.rdNumber,
    sakalaId: row.sakalaId,
    certificateType: row.certificateType,
    applicantName: row.applicantName,
    applicantNameEn: transliterateToEn(row.applicantName),
    fatherOrSpouseName: row.fatherOrSpouseName,
    fatherOrSpouseNameEn: transliterateToEn(row.fatherOrSpouseName),
    mobile: row.mobile,
    aadhaarMasked: row.aadhaarMasked,
    rationCardNo: row.rationCardNo,
    village: row.village,
    villageEn: transliterateToEn(row.village),
    hobli: row.hobli,
    hobliEn: transliterateToEn(row.hobli),
    taluk: row.taluk,
    talukEn: transliterateToEn(row.taluk),
    district: row.district,
    districtEn: transliterateToEn(row.district),
    declaredAnnualIncome: row.declaredAnnualIncome,
    casteCategory: row.casteCategory,
    yearsOfResidence: row.yearsOfResidence,
    purposeKn: row.purposeKn,
    purposeEn: row.purposeEn,
    slaDaysTotal: row.slaDaysTotal,
    dueDate: row.dueDate.toISOString(),
    daysRemaining: remainingSlaDays(row.dueDate, slaReference),
    priorityNoteKn: row.priorityNoteKn,
    priorityNoteEn: row.priorityNoteEn,
    currentStep: Math.min(3, Math.max(1, row.currentStep)) as WorkflowStep,
    status: row.status,

    step1Completed: row.step1Completed,
    step1OfficerName: row.step1OfficerName,
    step1Remarks: row.step1Remarks,
    step1MismatchFlag: row.step1MismatchFlag,
    step1Recommendation: row.step1Recommendation,
    step1AiOutput: (row.step1AiOutput as unknown as AIAssistResult) || null,
    step1CheckedAt: row.step1CheckedAt ? row.step1CheckedAt.toISOString() : null,

    step2Completed: row.step2Completed,
    step2OfficerName: row.step2OfficerName,
    step2VisitDate: row.step2VisitDate,
    step2LocationTag: row.step2LocationTag,
    step2WitnessName: row.step2WitnessName,
    step2RoughNotes: row.step2RoughNotes,
    step2FieldReport: row.step2FieldReport,
    step2ObservedIncome: row.step2ObservedIncome,
    step2ObservedStatus: row.step2ObservedStatus,
    step2ServiceFields: cleanServiceFields(row.certificateType, row.step2ServiceFields),
    step2AiCrossCheck:
      (row.step2AiCrossCheck as unknown as AIAssistResult) || null,
    step2CheckedAt: row.step2CheckedAt ? row.step2CheckedAt.toISOString() : null,

    step3Completed: row.step3Completed,
    step3OfficerName: row.step3OfficerName,
    step3Decision: row.step3Decision,
    step3IssuedCertNo: row.step3IssuedCertNo,
    step3NoticeDraft: row.status === "PENDING" ? "" : row.step3NoticeDraft,
    step3DecisionNotes: row.step3DecisionNotes,
    step3AiBrief: (row.step3AiBrief as unknown as AIAssistResult) || null,
    step3DecidedAt: row.step3DecidedAt ? row.step3DecidedAt.toISOString() : null,

    documents: row.documents.map((d) => ({
      id: d.id,
      applicationId: d.applicationId,
      docKey: d.docKey,
      nameKn: d.nameKn,
      nameEn: d.nameEn,
      maskedRef: d.maskedRef,
      extractedSummary: d.extractedSummary,
      extractedSummaryEn: d.extractedSummaryEn,
      status: d.status,
      officerNote: d.officerNote,
      sortOrder: d.sortOrder,
    })),
    auditLogs: row.auditLogs.map((log) => ({
      id: log.id,
      applicationId: log.applicationId,
      userId: log.userId,
      actorName: log.actorName,
      actorRole: log.actorRole,
      actorRoleKn: log.actorRoleKn,
      step: log.step,
      actionType: log.actionType,
      actionKn: log.actionKn,
      actionEn: log.actionEn,
      details: log.details,
      aiAssisted: log.aiAssisted,
      aiSnapshot: log.aiSnapshot,
      createdAt: log.createdAt.toISOString(),
    })),
    submittedAt: row.submittedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listApplications(): Promise<ApplicationDTO[]> {
  await ensureDatabaseSeeded();
  const rows = await prisma.application.findMany({
    include: {
      documents: { orderBy: { sortOrder: "asc" } },
      auditLogs: { orderBy: { createdAt: "asc" } },
    },
    orderBy: [{ dueDate: "asc" }, { submittedAt: "desc" }],
  });
  return rows.map(toApplicationDTO);
}

export async function getApplicationById(
  id: string
): Promise<ApplicationDTO | null> {
  await ensureDatabaseSeeded();
  const row = await prisma.application.findUnique({
    where: { id },
    include: {
      documents: { orderBy: { sortOrder: "asc" } },
      auditLogs: { orderBy: { createdAt: "asc" } },
    },
  });
  return row ? toApplicationDTO(row) : null;
}
