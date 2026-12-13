import { Application, AuditLog, DocumentCheck } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  AIAssistResult,
  ApplicationDTO,
  CertificateType,
  WorkflowStep,
} from "@/types/application";
import {
  buildDynamicChecklistTemplates,
  CERTIFICATE_META,
} from "@/lib/constants";
import { ensureDatabaseSeeded } from "@/lib/seedData";
import { transliterateToEn } from "@/lib/localeDisplay";

type ApplicationWithRelations = Application & {
  documents: DocumentCheck[];
  auditLogs: AuditLog[];
};

export function toApplicationDTO(
  row: ApplicationWithRelations
): ApplicationDTO {
  return {
    id: row.id,
    rdNumber: row.rdNumber,
    sakalaId: row.sakalaId,
    certificateType: row.certificateType as CertificateType,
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
    daysRemaining: row.daysRemaining,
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
    step2AiCrossCheck:
      (row.step2AiCrossCheck as unknown as AIAssistResult) || null,
    step2CheckedAt: row.step2CheckedAt ? row.step2CheckedAt.toISOString() : null,

    step3Completed: row.step3Completed,
    step3OfficerName: row.step3OfficerName,
    step3Decision: row.step3Decision,
    step3IssuedCertNo: row.step3IssuedCertNo,
    step3NoticeDraft: row.step3NoticeDraft,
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
    orderBy: [{ daysRemaining: "asc" }, { submittedAt: "desc" }],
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

export interface CreateApplicationPayload {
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
}

export async function createNewApplication(
  input: CreateApplicationPayload,
  actor?: { id: string; nameKn: string; role: string; roleKn: string }
): Promise<ApplicationDTO> {
  await ensureDatabaseSeeded();
  const meta = CERTIFICATE_META[input.certificateType];
  const randSuffix = Math.floor(100000000 + Math.random() * 899999999);
  const rdNumber = `RD0038${String(randSuffix).slice(0, 9)}`;
  const sakalaId = `SAK-KA-2026-${Math.floor(10000 + Math.random() * 89999)}`;
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + meta.slaDays);

  const templates = buildDynamicChecklistTemplates(input.certificateType);
  const docsToCreate = templates.map((tpl, idx) => ({
    docKey: tpl.docKey,
    nameKn: tpl.nameKn,
    nameEn: tpl.nameEn,
    maskedRef: tpl.placeholderRef({
      rationCardNo: input.rationCardNo || "KA-BPL-202601",
      aadhaarLast4: input.aadhaarLast4 || "1234",
    }),
    extractedSummary: tpl.defaultSummaryKn({
      applicantName: input.applicantName,
      village: input.village,
      taluk: input.taluk,
      declaredAnnualIncome: input.declaredAnnualIncome,
      casteCategory: input.casteCategory,
      yearsOfResidence: input.yearsOfResidence,
    }),
    extractedSummaryEn: tpl.defaultSummaryEn({
      applicantName: input.applicantName,
      village: input.village,
      taluk: input.taluk,
      declaredAnnualIncome: input.declaredAnnualIncome,
      casteCategory: input.casteCategory,
      yearsOfResidence: input.yearsOfResidence,
    }),
    status: "PENDING" as const,
    sortOrder: idx + 1,
  }));

  const created = await prisma.application.create({
    data: {
      rdNumber,
      sakalaId,
      certificateType: input.certificateType,
      applicantName: input.applicantName,
      fatherOrSpouseName: input.fatherOrSpouseName || "ನಮೂದಿಸಲಾಗಿಲ್ಲ",
      mobile: input.mobile || "9845000000",
      aadhaarMasked: `XXXX-XXXX-${input.aadhaarLast4 || "1234"}`,
      rationCardNo: input.rationCardNo || "KA-RC-2026-101",
      village: input.village,
      hobli: input.hobli || input.village,
      taluk: input.taluk,
      district: input.district,
      declaredAnnualIncome: Number(input.declaredAnnualIncome) || 120000,
      casteCategory: input.casteCategory || null,
      yearsOfResidence: input.yearsOfResidence || null,
      purposeKn: input.purposeKn || "ಸರ್ಕಾರಿ ಸೇವೆ",
      purposeEn: input.purposeEn || "Government Service",
      slaDaysTotal: meta.slaDays,
      dueDate,
      daysRemaining: meta.slaDays,
      priorityNoteKn: "ಹೊಸ ಅರ್ಜಿ — ಹಂತ 1 ದಾಖಲೆ ಪರಿಶೀಲನೆ ಬಾಕಿ",
      priorityNoteEn: "New application — Step 1 document scrutiny pending",
      currentStep: 1,
      status: "PENDING",
      step2LocationTag: `${input.village}, ${input.taluk}`,
      documents: { create: docsToCreate },
      auditLogs: {
        create: {
          userId: actor?.id,
          actorName: actor?.nameKn || "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ",
          actorRole: actor?.role || "CITIZEN_DESK",
          actorRoleKn: actor?.roleKn || "ನಾಡಕಚೇರಿ ಸ್ವೀಕೃತಿ ಕೇಂದ್ರ",
          step: 1,
          actionType: "SUBMITTED",
          actionKn: "ಹೊಸ ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ",
          actionEn: "New Application Registered",
          details: `${rdNumber} (${meta.kn}) ಅರ್ಜಿಯನ್ನು ${meta.slaDays} ದಿನಗಳ ಸಕಾಲ SLA ಅಡಿಯಲ್ಲಿ ದಾಖಲಿಸಲಾಗಿದೆ.`,
          aiAssisted: false,
        },
      },
    },
    include: {
      documents: { orderBy: { sortOrder: "asc" } },
      auditLogs: { orderBy: { createdAt: "asc" } },
    },
  });

  return toApplicationDTO(created);
}
