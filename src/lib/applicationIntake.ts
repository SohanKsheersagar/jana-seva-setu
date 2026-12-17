import { ApplicationDTO, ApplicationIntake } from "@/types/application";
import { buildDynamicChecklistTemplates, CERTIFICATE_META } from "@/lib/constants";
import { toApplicationDTO } from "@/lib/applications";
import { prisma } from "@/lib/prisma";
import { ensureDatabaseSeeded } from "@/lib/seedData";

export async function createNewApplication(
  input: ApplicationIntake,
  actor?: { id: string; nameKn: string; role: string; roleKn: string }
): Promise<ApplicationDTO> {
  await ensureDatabaseSeeded();
  const meta = CERTIFICATE_META[input.certificateType];
  const randSuffix = Math.floor(100000000 + Math.random() * 899999999);
  const rdNumber = `RD0038${String(randSuffix).slice(0, 9)}`;
  const sakalaId = `SAK-KA-2026-${Math.floor(10000 + Math.random() * 89999)}`;
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + meta.slaDays);

  const aadhaarMasked = input.aadhaarLast4 ? `XXXX-XXXX-${input.aadhaarLast4}` : "";
  const templates = buildDynamicChecklistTemplates(input.certificateType);
  const docsToCreate = templates.map((tpl, idx) => ({
    docKey: tpl.docKey,
    nameKn: tpl.nameKn,
    nameEn: tpl.nameEn,
    maskedRef:
      tpl.docKey === "aadhaar" ? aadhaarMasked :
      tpl.docKey === "ration_card" ? input.rationCardNo :
      input.documentRefs?.[tpl.docKey] ?? "",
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
      aadhaarMasked,
      rationCardNo: input.rationCardNo,
      village: input.village,
      hobli: input.hobli || input.village,
      taluk: input.taluk,
      district: input.district,
      declaredAnnualIncome: input.declaredAnnualIncome,
      casteCategory: input.casteCategory || null,
      yearsOfResidence: input.yearsOfResidence ?? null,
      purposeKn: input.purposeKn || "ಸರ್ಕಾರಿ ಸೇವೆ",
      purposeEn: input.purposeEn || input.purposeKn,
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
