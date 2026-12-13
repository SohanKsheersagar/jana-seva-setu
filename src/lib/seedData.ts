import { Prisma, PrismaClient } from "@prisma/client";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { hashPassword } from "@/lib/auth";
import { prisma as defaultPrisma } from "@/lib/prisma";

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

export async function seedUsers(client: PrismaClient = defaultPrisma) {
  const passwordHash = hashPassword("seva2026");

  for (const acc of DEMO_ACCOUNTS) {
    await client.user.upsert({
      where: { email: acc.user.email },
      update: {
        nameKn: acc.user.nameKn,
        nameEn: acc.user.nameEn,
        role: acc.user.role,
        roleKn: acc.user.roleKn,
        roleEn: acc.user.roleEn,
        jurisdictionKn: acc.user.jurisdictionKn,
        jurisdictionEn: acc.user.jurisdictionEn,
        passwordHash,
      },
      create: {
        id: acc.user.id,
        email: acc.user.email,
        passwordHash,
        nameKn: acc.user.nameKn,
        nameEn: acc.user.nameEn,
        role: acc.user.role,
        roleKn: acc.user.roleKn,
        roleEn: acc.user.roleEn,
        jurisdictionKn: acc.user.jurisdictionKn,
        jurisdictionEn: acc.user.jurisdictionEn,
      },
    });
  }
}

interface SeedApplicationInput {
  id: string;
  rdNumber: string;
  sakalaId: string;
  certificateType: "INCOME" | "CASTE_INCOME" | "RESIDENCE";
  applicantName: string;
  fatherOrSpouseName: string;
  mobile: string;
  aadhaarMasked: string;
  rationCardNo: string;
  village: string;
  hobli: string;
  taluk: string;
  district: string;
  declaredAnnualIncome: number;
  casteCategory?: string;
  yearsOfResidence?: number;
  purposeKn: string;
  purposeEn: string;
  slaDaysTotal: number;
  dueDate: Date;
  daysRemaining: number;
  priorityNoteKn?: string;
  priorityNoteEn?: string;
  currentStep: number;
  status: "PENDING" | "RETURNED" | "APPROVED" | "REJECTED";
  step1Completed?: boolean;
  step1OfficerName?: string;
  step1Remarks?: string;
  step1MismatchFlag?: boolean;
  step1Recommendation?: string;
  step1AiOutput?: Prisma.InputJsonValue;
  step1CheckedAt?: Date;
  step2Completed?: boolean;
  step2OfficerName?: string;
  step2VisitDate?: string;
  step2LocationTag?: string;
  step2WitnessName?: string;
  step2RoughNotes?: string;
  step2FieldReport?: string;
  step2ObservedIncome?: number;
  step2ObservedStatus?: string;
  step2AiCrossCheck?: Prisma.InputJsonValue;
  step2CheckedAt?: Date;
  step3Completed?: boolean;
  step3OfficerName?: string;
  step3Decision?: string;
  step3IssuedCertNo?: string;
  step3NoticeDraft?: string;
  step3DecisionNotes?: string;
  step3AiBrief?: Prisma.InputJsonValue;
  step3DecidedAt?: Date;
  submittedAt: Date;
  documents: Array<{
    docKey: string;
    nameKn: string;
    nameEn: string;
    maskedRef: string;
    extractedSummary: string;
    extractedSummaryEn: string;
    status: "PENDING" | "VERIFIED" | "MISMATCH" | "MISSING";
    officerNote?: string;
    sortOrder: number;
  }>;
  auditLogs: Array<{
    userId?: string;
    actorName: string;
    actorRole: string;
    actorRoleKn: string;
    step: number;
    actionType: string;
    actionKn: string;
    actionEn: string;
    details: string;
    aiAssisted?: boolean;
    aiSnapshot?: Prisma.InputJsonValue;
    createdAt: Date;
  }>;
}

function buildSeedRecords(): SeedApplicationInput[] {
  return [
    // 1. Urgent Income Certificate with 2 days left on Sakala SLA (Bengaluru Rural)
    {
      id: "app-rd-101",
      rdNumber: "RD0038123456789",
      sakalaId: "SAK-BLR-2026-04182",
      certificateType: "INCOME",
      applicantName: "ಲಕ್ಷ್ಮಿ ದೇವಮ್ಮ",
      fatherOrSpouseName: "ಕೆ.ಎಸ್. ಸಿದ್ದೇಗೌಡ",
      mobile: "9845120001",
      aadhaarMasked: "XXXX-XXXX-4821",
      rationCardNo: "BLR-BPL-883410",
      village: "ವಿಜಯಪುರ",
      hobli: "ವಿಜಯಪುರ",
      taluk: "ದೇವನಹಳ್ಳಿ",
      district: "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
      declaredAnnualIncome: 85000,
      purposeKn: "ಮಗಳ ಪದವಿ ವಿದ್ಯಾರ್ಥಿವೇತನ (SSP Scholarship)",
      purposeEn: "Daughter's Degree Scholarship (SSP)",
      slaDaysTotal: 21,
      dueDate: daysFromNow(2),
      daysRemaining: 2,
      priorityNoteKn: "ಸಕಾಲ ಗಡುವು ಕೇವಲ 2 ದಿನ ಬಾಕಿ — ತಕ್ಷಣ ದಾಖಲೆ ಪರಿಶೀಲಿಸಿ",
      priorityNoteEn: "Only 2 days left on 21-day Sakala SLA",
      currentStep: 1,
      status: "PENDING",
      submittedAt: hoursAgo(456),
      documents: [
        {
          docKey: "aadhaar",
          nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್ (Masked)",
          nameEn: "Aadhaar Card (Masked)",
          maskedRef: "XXXX-XXXX-4821",
          extractedSummary:
            "ಹೆಸರು: ಲಕ್ಷ್ಮಿ ದೇವಮ್ಮ, ವಿಳಾಸ: ವಾರ್ಡ್ 4, ವಿಜಯಪುರ, ದೇವನಹಳ್ಳಿ ತಾಲ್ಲೂಕು",
          extractedSummaryEn:
            "Name: Lakshmi Devamma, Address: Ward 4, Vijayapura, Devanahalli Taluk",
          status: "VERIFIED",
          sortOrder: 1,
        },
        {
          docKey: "ration_card",
          nameKn: "ಪಡಿತರ ಚೀಟಿ (BPL)",
          nameEn: "BPL Ration Card",
          maskedRef: "BLR-BPL-883410",
          extractedSummary:
            "BPL ಕಾರ್ಡ್ ಸಕ್ರಿಯವಾಗಿದೆ; ನಮೂದಿತ ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ: ₹82,000",
          extractedSummaryEn:
            "Active BPL card; recorded family annual income: ₹82,000",
          status: "PENDING",
          sortOrder: 2,
        },
        {
          docKey: "income_proof",
          nameKn: "ಕೃಷಿ ಜಮೀನು ಪಹಣಿ (RTC)",
          nameEn: "Land RTC Extract",
          maskedRef: "RTC-DEV-42/2",
          extractedSummary:
            "ಸರ್ವೆ ನಂ. 42/2 — 1 ಎಕರೆ 10 ಗುಂಟೆ ಮಳೆಯಾಶ್ರಿತ ಖುಷ್ಕಿ ಜಮೀನು",
          extractedSummaryEn:
            "Survey No. 42/2 — 1 acre 10 gunta rain-fed dry agricultural land",
          status: "PENDING",
          sortOrder: 3,
        },
      ],
      auditLogs: [
        {
          actorName: "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ವಿಜಯಪುರ)",
          actorRole: "CITIZEN_DESK",
          actorRoleKn: "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ",
          step: 1,
          actionType: "SUBMITTED",
          actionKn: "ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ",
          actionEn: "Application Submitted",
          details:
            "RD0038123456789 ಸಂಖ್ಯೆಯಡಿ ₹85,000 ವಾರ್ಷಿಕ ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರಕ್ಕಾಗಿ ಅರ್ಜಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ (21 ದಿನ ಸಕಾಲ SLA).",
          createdAt: hoursAgo(456),
        },
      ],
    },

    // 2. Caste & Income Certificate (Form F) with spelling mismatch between Ration Card & School TC
    {
      id: "app-rd-102",
      rdNumber: "RD0038123456790",
      sakalaId: "SAK-MYS-2026-04209",
      certificateType: "CASTE_INCOME",
      applicantName: "ಪ್ರವೀಣ್ ಕುಮಾರ್ ಬಿ.ಎನ್.",
      fatherOrSpouseName: "ನಂಜುಂಡಯ್ಯ ಬಿ.ಕೆ.",
      mobile: "9900450002",
      aadhaarMasked: "XXXX-XXXX-7719",
      rationCardNo: "MYS-APL-310944",
      village: "ಹುಲ್ಲಹಳ್ಳಿ",
      hobli: "ಹುಲ್ಲಹಳ್ಳಿ",
      taluk: "ನಂಜನಗೂಡು",
      district: "ಮೈಸೂರು",
      declaredAnnualIncome: 240000,
      casteCategory: "ಪ್ರವರ್ಗ-2A (ಕುರುಬ / Kuruba)",
      purposeKn: "KEA ಸರ್ಕಾರಿ ನೇಮಕಾತಿ ಮತ್ತು ಶುಲ್ಕ ರಿಯಾಯಿತಿ (Form F)",
      purposeEn: "KEA Recruitment & Fee Concession (Form F)",
      slaDaysTotal: 21,
      dueDate: daysFromNow(6),
      daysRemaining: 6,
      priorityNoteKn: "ಪಡಿತರ ಚೀಟಿ ಮತ್ತು ಶಾಲಾ TC ನಡುವೆ ಹೆಸರಿನ ಅಕ್ಷರ ವ್ಯತ್ಯಾಸ ಪತ್ತೆ",
      priorityNoteEn: "Name spelling mismatch between Ration Card and School TC",
      currentStep: 1,
      status: "PENDING",
      step1MismatchFlag: true,
      submittedAt: hoursAgo(360),
      documents: [
        {
          docKey: "aadhaar",
          nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್ (Masked)",
          nameEn: "Aadhaar Card (Masked)",
          maskedRef: "XXXX-XXXX-7719",
          extractedSummary:
            "ಹೆಸರು: ಪ್ರವೀಣ್ ಕುಮಾರ್ ಬಿ.ಎನ್. (Praveen Kumar B.N.), ಹುಲ್ಲಹಳ್ಳಿ",
          extractedSummaryEn:
            "Name: Praveen Kumar B.N., Hullahalli, Nanjangud",
          status: "VERIFIED",
          sortOrder: 1,
        },
        {
          docKey: "ration_card",
          nameKn: "ಪಡಿತರ ಚೀಟಿ (Ration Card)",
          nameEn: "Ration Card",
          maskedRef: "MYS-APL-310944",
          extractedSummary:
            "ಎಚ್ಚರಿಕೆ: ಕಾರ್ಡ್‌ನಲ್ಲಿ 'ಪ್ರವಿನ್ ಕುಮಾರ್' (Pravin Kumar) ಎಂದು ಮುದ್ರಿತವಾಗಿದೆ — 'Praveen Kumar B.N.' ಜೊತೆ ಅಕ್ಷರ ವ್ಯತ್ಯಾಸವಿದೆ. ವಾರ್ಷಿಕ ಆದಾಯ: ₹2,40,000.",
          extractedSummaryEn:
            "Mismatch: Card lists 'Pravin Kumar' instead of 'Praveen Kumar B.N.'. Recorded income: ₹2,40,000.",
          status: "MISMATCH",
          sortOrder: 2,
        },
        {
          docKey: "school_tc",
          nameKn: "ಶಾಲಾ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ (School TC)",
          nameEn: "School Transfer Certificate (TC)",
          maskedRef: "TC-MYS-2021-409",
          extractedSummary:
            "ಸರ್ಕಾರಿ ಪ್ರೌಢಶಾಲೆ ಹುಲ್ಲಹಳ್ಳಿ — ಹೆಸರು: Praveen Kumar B.N., ಜಾತಿ: ಕುರುಬ (ಪ್ರವರ್ಗ-2A).",
          extractedSummaryEn:
            "Govt High School Hullahalli — Name: Praveen Kumar B.N., Caste: Kuruba (Cat-2A).",
          status: "VERIFIED",
          sortOrder: 3,
        },
        {
          docKey: "income_proof",
          nameKn: "ಕುಟುಂಬದ ಆದಾಯ ಪ್ರಮಾಣ / ಪಹಣಿ (RTC)",
          nameEn: "Family Income Proof / RTC",
          maskedRef: "RTC-NANJ-118/3",
          extractedSummary:
            "ತಂದೆ ನಂಜುಂಡಯ್ಯ ಹೆಸರಿನಲ್ಲಿ 2 ಎಕರೆ ಜಮೀನು, ಅಂದಾಜು ಆದಾಯ ₹2,40,000.",
          extractedSummaryEn:
            "2 acres agricultural land in father Nanjundaiah's name; estimated income ₹2,40,000.",
          status: "PENDING",
          sortOrder: 4,
        },
      ],
      auditLogs: [
        {
          actorName: "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಹುಲ್ಲಹಳ್ಳಿ)",
          actorRole: "CITIZEN_DESK",
          actorRoleKn: "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ",
          step: 1,
          actionType: "SUBMITTED",
          actionKn: "Form F ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ",
          actionEn: "Form F Application Submitted",
          details:
            "ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ (Form F — ಪ್ರವರ್ಗ 2A) ಅರ್ಜಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ.",
          createdAt: hoursAgo(360),
        },
      ],
    },

    // 3. Residence Certificate ready for Tahsildar approval (Step 3, Mandya)
    {
      id: "app-rd-103",
      rdNumber: "RD0038123456791",
      sakalaId: "SAK-MND-2026-04115",
      certificateType: "RESIDENCE",
      applicantName: "ಸುಮತಿ ಆರ್.",
      fatherOrSpouseName: "ರಾಘವೇಂದ್ರ ಎಂ. (ಪತಿ)",
      mobile: "9741220003",
      aadhaarMasked: "XXXX-XXXX-3390",
      rationCardNo: "MND-BPL-552019",
      village: "ಆನೆಗೊಳ",
      hobli: "ಕಿಕ್ಕೇರಿ",
      taluk: "ಕೆ.ಆರ್. ಪೇಟೆ",
      district: "ಮಂಡ್ಯ",
      declaredAnnualIncome: 110000,
      yearsOfResidence: 8,
      purposeKn: "ಅಂಗನವಾಡಿ ಕಾರ್ಯಕರ್ತೆ ನೇಮಕಾತಿ",
      purposeEn: "Anganwadi Worker Recruitment",
      slaDaysTotal: 14,
      dueDate: daysFromNow(5),
      daysRemaining: 5,
      priorityNoteKn: "ಸ್ಥಳ ಪರಿಶೀಲನೆ ಪೂರ್ಣ — ತಹಶೀಲ್ದಾರ್ ಅಂತಿಮ ಅನುಮೋದನೆಗೆ ಸಿದ್ಧ",
      priorityNoteEn: "Field verification complete — Ready for Tahsildar approval",
      currentStep: 3,
      status: "PENDING",
      step1Completed: true,
      step1OfficerName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
      step1Remarks:
        "ಆಧಾರ್, ಪಡಿತರ ಚೀಟಿ ಮತ್ತು ವಿದ್ಯುತ್/ಮನೆ ತೆರಿಗೆ ರಸೀದಿಗಳು ಸಂಪೂರ್ಣವಾಗಿ ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತವೆ. VA ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
      step1MismatchFlag: false,
      step1Recommendation: "FORWARD_TO_VA",
      step1CheckedAt: hoursAgo(120),
      step2Completed: true,
      step2OfficerName: "ಮಂಜುನಾಥ್ ಗೌಡ",
      step2VisitDate: new Date(Date.now() - 2 * 86400000)
        .toISOString()
        .slice(0, 10),
      step2LocationTag: "ಆನೆಗೊಳ ವಾರ್ಡ್-1 (12.6805° N, 76.5011° E)",
      step2WitnessName: "ಬಸವರಾಜು ಎಸ್. ಮತ್ತು ಕಮಲಮ್ಮ (ನೆರೆಹೊರೆಯವರು)",
      step2RoughNotes:
        "ಆನೆಗೊಳ ಮನೆ ಸಂಖ್ಯೆ 48 ಭೇಟಿ. 8 ವರ್ಷಗಳಿಂದ ಪತಿ ರಾಘವೇಂದ್ರ ಜೊತೆ ವಾಸ. ವಿದ್ಯುತ್ ಬಿಲ್ ಮತ್ತು ನೆರೆಹೊರೆ ದೃಢೀಕರಣ ಸರಿ ಇದೆ.",
      step2FieldReport:
        "ಆನೆಗೊಳ ಗ್ರಾಮದ ಮನೆ ಸಂಖ್ಯೆ 48ಕ್ಕೆ ಸ್ಥಳ ಭೇಟಿ ನೀಡಿ ಪರಿಶೀಲನೆ ನಡೆಸಲಾಯಿತು. ಅರ್ಜಿದಾರರಾದ ಶ್ರೀಮತಿ ಸುಮತಿ ಆರ್. ಅವರು ಕಳೆದ 8 ವರ್ಷಗಳಿಂದ ತಮ್ಮ ಪತಿ ಶ್ರೀ ರಾಘವೇಂದ್ರ ಎಂ. ಅವರೊಂದಿಗೆ ಇಲ್ಲಿಯೇ ಶಾಶ್ವತವಾಗಿ ವಾಸವಿರುವುದು ನೆರೆಹೊರೆಯ ಸಾಕ್ಷಿದಾರರಾದ ಶ್ರೀ ಬಸವರಾಜು ಎಸ್. ಹಾಗೂ ಶ್ರೀಮತಿ ಕಮಲಮ್ಮ ಅವರ ಹೇಳಿಕೆ ಮತ್ತು ಮನೆ ತೆರಿಗೆ/ವಿದ್ಯುತ್ ರಸೀದಿಯಿಂದ ದೃಢಪಟ್ಟಿದೆ. ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರ ಮಂಜೂರಾತಿಗೆ ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ.",
      step2ObservedStatus: "8 ವರ್ಷಗಳಿಂದ ಶಾಶ್ವತ ವಾಸ — ನಿಯಮಾನುಸಾರ ಅರ್ಹರು",
      step2CheckedAt: hoursAgo(48),
      submittedAt: hoursAgo(216),
      documents: [
        {
          docKey: "aadhaar",
          nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್ (Masked)",
          nameEn: "Aadhaar Card (Masked)",
          maskedRef: "XXXX-XXXX-3390",
          extractedSummary: "ಸುಮತಿ ಆರ್., ಆನೆಗೊಳ ಗ್ರಾಮ — 2018ರಿಂದ ಇದೇ ವಿಳಾಸ",
          extractedSummaryEn: "Sumathi R., Anegola Village — same address since 2018",
          status: "VERIFIED",
          sortOrder: 1,
        },
        {
          docKey: "ration_card",
          nameKn: "ಪಡಿತರ ಚೀಟಿ (Ration Card)",
          nameEn: "Ration Card",
          maskedRef: "MND-BPL-552019",
          extractedSummary: "ಪತಿ ರಾಘವೇಂದ್ರ ಎಂ. ಮತ್ತು ಸುಮತಿ ಆರ್. ಹೆಸರುಗಳು ದಾಖಲಾಗಿವೆ",
          extractedSummaryEn: "Both Raghavendra M. and Sumathi R. listed at Anegola",
          status: "VERIFIED",
          sortOrder: 2,
        },
        {
          docKey: "utility_bill",
          nameKn: "ವಿದ್ಯುತ್ ಬಿಲ್ / ಮನೆ ತೆರಿಗೆ ರಸೀದಿ",
          nameEn: "Utility Bill / House Tax Receipt",
          maskedRef: "CESC-MND-6620",
          extractedSummary: "2020–2026 ಅವಧಿಯ ಮನೆ ತೆರಿಗೆ ಮತ್ತು ವಿದ್ಯುತ್ ಪಾವತಿ ರಸೀದಿ",
          extractedSummaryEn: "House tax & electricity receipts covering 2020–2026",
          status: "VERIFIED",
          sortOrder: 3,
        },
      ],
      auditLogs: [
        {
          actorName: "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಕಿಕ್ಕೇರಿ)",
          actorRole: "CITIZEN_DESK",
          actorRoleKn: "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ",
          step: 1,
          actionType: "SUBMITTED",
          actionKn: "ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ",
          actionEn: "Application Submitted",
          details: "14-ದಿನಗಳ ಸಕಾಲ ಸೇವೆಯಡಿ ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರ ಅರ್ಜಿ ಸಲ್ಲಿಕೆ.",
          createdAt: hoursAgo(216),
        },
        {
          userId: "usr-caseworker-1",
          actorName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
          actorRole: "CASEWORKER",
          actorRoleKn: "ವಿಷಯ ನಿರ್ವಾಹಕರು (Caseworker)",
          step: 1,
          actionType: "FORWARD_TO_VA",
          actionKn: "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಪೂರ್ಣ — VAಗೆ ರವಾನೆ",
          actionEn: "Documents Verified — Forwarded to VA",
          details: "ಎಲ್ಲಾ 3 ದಾಖಲೆಗಳು ಸರಿ ಇವೆ; ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(120),
        },
        {
          userId: "usr-va-1",
          actorName: "ಮಂಜುನಾಥ್ ಗೌಡ",
          actorRole: "VA",
          actorRoleKn: "ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ (VA)",
          step: 2,
          actionType: "FIELD_VERIFIED",
          actionKn: "ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ ಸಲ್ಲಿಕೆ",
          actionEn: "Field Verification Report Submitted",
          details: "8 ವರ್ಷದ ಶಾಶ್ವತ ವಾಸ ದೃಢಪಟ್ಟಿದ್ದು, ತಹಶೀಲ್ದಾರ್ ಅನುಮೋದನೆಗೆ ಸಲ್ಲಿಸಲಾಗಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(48),
        },
      ],
    },

    // 4. Income Certificate where declared income conflicts with field findings (Step 3, Bengaluru Rural)
    {
      id: "app-rd-104",
      rdNumber: "RD0038123456792",
      sakalaId: "SAK-BLR-2026-04098",
      certificateType: "INCOME",
      applicantName: "ರಮೇಶ್ ಬಾಬು ಎಂ.",
      fatherOrSpouseName: "ಮುನಿಯಪ್ಪ ಎಂ.",
      mobile: "9611880004",
      aadhaarMasked: "XXXX-XXXX-9042",
      rationCardNo: "BLR-APL-774120",
      village: "ಮಧುರೆ",
      hobli: "ಮಧುರೆ",
      taluk: "ದೊಡ್ಡಬಳ್ಳಾಪುರ",
      district: "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
      declaredAnnualIncome: 90000,
      purposeKn: "ಶೈಕ್ಷಣಿಕ ವಿದ್ಯಾರ್ಥಿವೇತನ (₹1 ಲಕ್ಷದ ಒಳಗಿನ ಮಿತಿ)",
      purposeEn: "Post-Matric Scholarship (< ₹1L Income Bracket)",
      slaDaysTotal: 21,
      dueDate: daysFromNow(3),
      daysRemaining: 3,
      priorityNoteKn: "ವೈರುಧ್ಯ ಎಚ್ಚರಿಕೆ: ಘೋಷಿತ ₹90,000 vs ಸ್ಥಳ ಪರಿಶೀಲನೆ ₹2,40,000",
      priorityNoteEn: "Income Conflict: Declared ₹90,000 vs Field Finding ₹2,40,000",
      currentStep: 3,
      status: "PENDING",
      step1Completed: true,
      step1OfficerName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
      step1Remarks:
        "ಪಡಿತರ ಚೀಟಿ APL ವರ್ಗದಲ್ಲಿದ್ದು, ಅರ್ಜಿದಾರರು ₹90,000 ಘೋಷಿಸಿದ್ದಾರೆ. ವಾಸ್ತವಿಕ ಆದಾಯದ ಕುರಿತು VA ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಸೂಚಿಸಲಾಗಿದೆ.",
      step1MismatchFlag: true,
      step1Recommendation: "FORWARD_TO_VA",
      step1CheckedAt: hoursAgo(144),
      step2Completed: true,
      step2OfficerName: "ಮಂಜುನಾಥ್ ಗೌಡ",
      step2VisitDate: new Date(Date.now() - 1 * 86400000)
        .toISOString()
        .slice(0, 10),
      step2LocationTag: "ಮಧುರೆ ಮುಖ್ಯ ರಸ್ತೆ (13.2145° N, 77.4192° E)",
      step2WitnessName: "ನಾರಾಯಣಸ್ವಾಮಿ (ಗ್ರಾಮ ಪಂಚಾಯತ್ ಸದಸ್ಯರು)",
      step2RoughNotes:
        "ಮನೆ ಭೇಟಿ ಮಾಡಿದಾಗ ಕುಟುಂಬವು ಕಿರಾಣಿ ಅಂಗಡಿ ಮತ್ತು 1 ಬಾಡಿಗೆ ಸರಕು ಆಟೋ ಹೊಂದಿರುವುದು ಕಂಡುಬಂದಿದೆ. ವಾರ್ಷಿಕ ಆದಾಯ ಅಂದಾಜು ₹2.40 ಲಕ್ಷ ಇದೆ.",
      step2FieldReport:
        "ಮಧುರೆ ಗ್ರಾಮದಲ್ಲಿ ಅರ್ಜಿದಾರರಾದ ಶ್ರೀ ರಮೇಶ್ ಬಾಬು ಎಂ. ಅವರ ನಿವಾಸಕ್ಕೆ ಸ್ಥಳ ಭೇಟಿ ನೀಡಿ ಪರಿಶೀಲಿಸಲಾಯಿತು. ಅರ್ಜಿಯಲ್ಲಿ ₹90,000 ವಾರ್ಷಿಕ ಆದಾಯ ಘೋಷಿಸಿದ್ದರೂ, ಸ್ಥಳ ಪರಿಶೀಲನೆಯ ವೇಳೆ ಕುಟುಂಬವು ಸ್ವಂತ ಕಿರಾಣಿ ಅಂಗಡಿ ಹಾಗೂ ವಾಣಿಜ್ಯ ಸರಕು ವಾಹನದಿಂದ ಆದಾಯ ಪಡೆಯುತ್ತಿರುವುದು ಕಂಡುಬಂದಿದೆ. ಸ್ಥಳೀಯ ವಿಚಾರಣೆಯಂತೆ ಕುಟುಂಬದ ವಾಸ್ತವಿಕ ವಾರ್ಷಿಕ ಆದಾಯ ಅಂದಾಜು ₹2,40,000 ಆಗಿರುತ್ತದೆ.",
      step2ObservedIncome: 240000,
      step2ObservedStatus: "ಘೋಷಿತ ₹90,000 ಗಿಂತ ಹೆಚ್ಚು — ಅಂದಾಜು ₹2,40,000",
      step2CheckedAt: hoursAgo(24),
      submittedAt: hoursAgo(432),
      documents: [
        {
          docKey: "aadhaar",
          nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್ (Masked)",
          nameEn: "Aadhaar Card (Masked)",
          maskedRef: "XXXX-XXXX-9042",
          extractedSummary: "ರಮೇಶ್ ಬಾಬು ಎಂ., ಮಧುರೆ, ದೊಡ್ಡಬಳ್ಳಾಪುರ",
          extractedSummaryEn: "Ramesh Babu M., Madhure, Doddaballapura",
          status: "VERIFIED",
          sortOrder: 1,
        },
        {
          docKey: "ration_card",
          nameKn: "ಪಡಿತರ ಚೀಟಿ (APL)",
          nameEn: "APL Ration Card",
          maskedRef: "BLR-APL-774120",
          extractedSummary:
            "APL ಕಾರ್ಡ್ — ಆದಾಯ ಕಾಲಂ ₹1,80,000 ಎಂದು ಹಳೆಯ ದಾಖಲೆಯಲ್ಲಿದೆ (ಅರ್ಜಿಯಲ್ಲಿ ₹90,000).",
          extractedSummaryEn:
            "APL card records ₹1,80,000 previously (applicant declared ₹90,000).",
          status: "MISMATCH",
          sortOrder: 2,
        },
        {
          docKey: "income_proof",
          nameKn: "ಸ್ವಯಂ ಘೋಷಣೆ / ವಾಣಿಜ್ಯ ಪರವಾನಗಿ",
          nameEn: "Self-Declaration / Trade Record",
          maskedRef: "GP-MDH-2026-14",
          extractedSummary: "ಅರ್ಜಿದಾರರಿಂದ ₹90,000 ಸ್ವಯಂ ಘೋಷಣೆ ಪತ್ರ ಮಾತ್ರ ಲಗತ್ತಿಸಲಾಗಿದೆ.",
          extractedSummaryEn: "Only ₹90,000 self-declaration attached by applicant.",
          status: "MISMATCH",
          sortOrder: 3,
        },
      ],
      auditLogs: [
        {
          actorName: "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಮಧುರೆ)",
          actorRole: "CITIZEN_DESK",
          actorRoleKn: "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ",
          step: 1,
          actionType: "SUBMITTED",
          actionKn: "ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ",
          actionEn: "Application Submitted",
          details: "₹90,000 ವಾರ್ಷಿಕ ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರಕ್ಕಾಗಿ ಅರ್ಜಿ ಸಲ್ಲಿಕೆ.",
          createdAt: hoursAgo(432),
        },
        {
          userId: "usr-caseworker-1",
          actorName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
          actorRole: "CASEWORKER",
          actorRoleKn: "ವಿಷಯ ನಿರ್ವಾಹಕರು (Caseworker)",
          step: 1,
          actionType: "FORWARD_TO_VA",
          actionKn: "ಆದಾಯ ವ್ಯತ್ಯಾಸ ಗುರುತಿಸಿ VAಗೆ ರವಾನೆ",
          actionEn: "Flagged APL Discrepancy — Sent to VA",
          details:
            "APL ಪಡಿತರ ಚೀಟಿ ಮತ್ತು ₹90,000 ಘೋಷಣೆಯ ನಡುವೆ ವ್ಯತ್ಯಾಸವಿರುವುದರಿಂದ ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(144),
        },
        {
          userId: "usr-va-1",
          actorName: "ಮಂಜುನಾಥ್ ಗೌಡ",
          actorRole: "VA",
          actorRoleKn: "ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ (VA)",
          step: 2,
          actionType: "FIELD_VERIFIED",
          actionKn: "ಸ್ಥಳ ವರದಿಯಲ್ಲಿ ₹2,40,000 ಆದಾಯ ದಾಖಲು",
          actionEn: "Field Report Recorded ₹2,40,000 Income",
          details:
            "ಕಿರಾಣಿ ಅಂಗಡಿ ಮತ್ತು ಸರಕು ಆಟೋ ಆದಾಯ ಕಂಡುಬಂದಿದ್ದು, ವಾಸ್ತವಿಕ ಆದಾಯ ₹2,40,000 ಎಂದು ತಹಶೀಲ್ದಾರ್ ಗಮನಕ್ಕೆ ಸಲ್ಲಿಸಲಾಗಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(24),
        },
      ],
    },

    // 5. Approved Application with Complete Audit Timeline (Mandya / Maddur)
    {
      id: "app-rd-105",
      rdNumber: "RD0038123456793",
      sakalaId: "SAK-MND-2026-03701",
      certificateType: "RESIDENCE",
      applicantName: "ವೆಂಕಟೇಶ್ ಪಿ.",
      fatherOrSpouseName: "ಪುಟ್ಟಸ್ವಾಮಿ",
      mobile: "9880760005",
      aadhaarMasked: "XXXX-XXXX-6218",
      rationCardNo: "MND-BPL-119044",
      village: "ಕೆಸ್ತೂರು",
      hobli: "ಆತಗೂರು",
      taluk: "ಮದ್ದೂರು",
      district: "ಮಂಡ್ಯ",
      declaredAnnualIncome: 95000,
      yearsOfResidence: 15,
      purposeKn: "ಪೊಲೀಸ್ ಕಾನ್ಸ್‌ಟೇಬಲ್ ನೇಮಕಾತಿ",
      purposeEn: "Police Constable Recruitment",
      slaDaysTotal: 14,
      dueDate: daysFromNow(9),
      daysRemaining: 9,
      priorityNoteKn: "ಅನುಮೋದಿತ — ಡಿಜಿಟಲ್ ಪ್ರಮಾಣ ಪತ್ರ ಜಾರಿಯಾಗಿದೆ",
      priorityNoteEn: "Approved — Certificate Issued",
      currentStep: 3,
      status: "APPROVED",
      step1Completed: true,
      step1OfficerName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
      step1Remarks: "ಆಧಾರ್, ಪಡಿತರ ಚೀಟಿ ಮತ್ತು ವಿದ್ಯುತ್ ಬಿಲ್ ಎಲ್ಲವೂ ಸರಿ ಇವೆ.",
      step1MismatchFlag: false,
      step1Recommendation: "FORWARD_TO_VA",
      step1CheckedAt: hoursAgo(72),
      step2Completed: true,
      step2OfficerName: "ಮಂಜುನಾಥ್ ಗೌಡ",
      step2VisitDate: new Date(Date.now() - 2 * 86400000)
        .toISOString()
        .slice(0, 10),
      step2LocationTag: "ಕೆಸ್ತೂರು (12.6012° N, 76.9981° E)",
      step2WitnessName: "ನಾಗರಾಜು (ನೆರೆಹೊರೆಯವರು)",
      step2RoughNotes: "15 ವರ್ಷಗಳಿಂದ ಕುಟುಂಬ ಕೆಸ್ತೂರಿನಲ್ಲಿ ವಾಸವಾಗಿದೆ.",
      step2FieldReport:
        "ಕೆಸ್ತೂರು ಗ್ರಾಮದಲ್ಲಿ ಸ್ಥಳ ಪರಿಶೀಲನೆ ನಡೆಸಲಾಗಿ ಅರ್ಜಿದಾರರಾದ ಶ್ರೀ ವೆಂಕಟೇಶ್ ಪಿ. ಅವರು 15 ವರ್ಷಗಳಿಂದ ಶಾಶ್ವತವಾಗಿ ವಾಸವಿರುವುದು ದೃಢಪಟ್ಟಿದೆ.",
      step2ObservedStatus: "15 ವರ್ಷಗಳ ಶಾಶ್ವತ ವಾಸ ದೃಢಪಟ್ಟಿದೆ",
      step2CheckedAt: hoursAgo(30),
      step3Completed: true,
      step3OfficerName: "ಡಾ. ರಮೇಶ್ ನಾಯಕ್",
      step3Decision: "APPROVED",
      step3IssuedCertNo: "RD0038123456793",
      step3DecisionNotes:
        "ಎಲ್ಲಾ ದಾಖಲೆಗಳು ಮತ್ತು VA ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿಯ ಆಧಾರದ ಮೇಲೆ ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರ ಅನುಮೋದಿಸಲಾಗಿದೆ.",
      step3NoticeDraft:
        "ಪ್ರಿಯ ವೆಂಕಟೇಶ್ ಪಿ., ನಿಮ್ಮ ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರ ಅರ್ಜಿ (RD0038123456793) ಅನುಮೋದನೆಯಾಗಿದೆ.",
      step3DecidedAt: hoursAgo(2),
      submittedAt: hoursAgo(120),
      documents: [
        {
          docKey: "aadhaar",
          nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್ (Masked)",
          nameEn: "Aadhaar Card (Masked)",
          maskedRef: "XXXX-XXXX-6218",
          extractedSummary: "ವೆಂಕಟೇಶ್ ಪಿ., ಕೆಸ್ತೂರು, ಮದ್ದೂರು ತಾಲ್ಲೂಕು",
          extractedSummaryEn: "Venkatesh P., Kestur, Maddur Taluk",
          status: "VERIFIED",
          sortOrder: 1,
        },
        {
          docKey: "ration_card",
          nameKn: "ಪಡಿತರ ಚೀಟಿ (Ration Card)",
          nameEn: "Ration Card",
          maskedRef: "MND-BPL-119044",
          extractedSummary: "ಕೆಸ್ತೂರು ವಿಳಾಸದ ಕುಟುಂಬ ಕಾರ್ಡ್ ದೃಢಪಟ್ಟಿದೆ",
          extractedSummaryEn: "Family ration card confirmed at Kestur address",
          status: "VERIFIED",
          sortOrder: 2,
        },
        {
          docKey: "utility_bill",
          nameKn: "ವಿದ್ಯುತ್ ಬಿಲ್ / ಮನೆ ತೆರಿಗೆ ರಸೀದಿ",
          nameEn: "Utility Bill / House Tax Receipt",
          maskedRef: "CESC-KST-1102",
          extractedSummary: "10+ ವರ್ಷಗಳ ನಿರಂತರ ಮನೆ ತೆರಿಗೆ ಪಾವತಿ ದಾಖಲೆ",
          extractedSummaryEn: "10+ years continuous house tax receipts",
          status: "VERIFIED",
          sortOrder: 3,
        },
      ],
      auditLogs: [
        {
          actorName: "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಆತಗೂರು)",
          actorRole: "CITIZEN_DESK",
          actorRoleKn: "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ",
          step: 1,
          actionType: "SUBMITTED",
          actionKn: "ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ",
          actionEn: "Application Submitted",
          details: "ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರಕ್ಕಾಗಿ ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ.",
          createdAt: hoursAgo(120),
        },
        {
          userId: "usr-caseworker-1",
          actorName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
          actorRole: "CASEWORKER",
          actorRoleKn: "ವಿಷಯ ನಿರ್ವಾಹಕರು (Caseworker)",
          step: 1,
          actionType: "FORWARD_TO_VA",
          actionKn: "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಪೂರ್ಣ",
          actionEn: "Document Scrutiny Completed",
          details: "ದಾಖಲೆಗಳು ಸರಿ ಇವೆ; VAಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
          createdAt: hoursAgo(72),
        },
        {
          userId: "usr-va-1",
          actorName: "ಮಂಜುನಾಥ್ ಗೌಡ",
          actorRole: "VA",
          actorRoleKn: "ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ (VA)",
          step: 2,
          actionType: "FIELD_VERIFIED",
          actionKn: "ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ ಸಲ್ಲಿಕೆ",
          actionEn: "Field Report Submitted",
          details: "15 ವರ್ಷದ ಶಾಶ್ವತ ವಾಸ ದೃಢಪಟ್ಟಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(30),
        },
        {
          userId: "usr-tahsildar-1",
          actorName: "ಡಾ. ರಮೇಶ್ ನಾಯಕ್",
          actorRole: "TAHSILDAR",
          actorRoleKn: "ತಹಶೀಲ್ದಾರ್ (Tahsildar)",
          step: 3,
          actionType: "APPROVED",
          actionKn: "ಅರ್ಜಿ ಅನುಮೋದಿತ (RD0038123456793)",
          actionEn: "Application Approved (RD0038123456793)",
          details: "ಡಿಜಿಟಲ್ ಸಹಿ ಸಹಿತ ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರ ಮಂಜೂರು ಮಾಡಲಾಗಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(2),
        },
      ],
    },

    // 6. Returned Application with Complete Audit Timeline (Mysuru / T. Narasipura)
    {
      id: "app-rd-106",
      rdNumber: "RD0038123456794",
      sakalaId: "SAK-MYS-2026-03812",
      certificateType: "CASTE_INCOME",
      applicantName: "ಕಾವ್ಯ ಎಚ್.ಎಂ.",
      fatherOrSpouseName: "ಮಂಜೇಗೌಡ ಎಚ್.",
      mobile: "9448110006",
      aadhaarMasked: "XXXX-XXXX-1105",
      rationCardNo: "MYS-APL-609211",
      village: "ಬನ್ನೂರು",
      hobli: "ಬನ್ನೂರು",
      taluk: "ಟಿ. ನರಸೀಪುರ",
      district: "ಮೈಸೂರು",
      declaredAnnualIncome: 450000,
      casteCategory: "ಪ್ರವರ್ಗ-3A (ಒಕ್ಕಲಿಗ / Vokkaliga)",
      purposeKn: "ವೈದ್ಯಕೀಯ ಸೀಟು (NEET Counselling)",
      purposeEn: "Medical Seat (NEET Counselling)",
      slaDaysTotal: 21,
      dueDate: daysFromNow(11),
      daysRemaining: 11,
      priorityNoteKn: "ಸ್ಪಷ್ಟ ಶಾಲಾ TC ಸಲ್ಲಿಸಲು ನಾಗರಿಕರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ",
      priorityNoteEn: "Returned to citizen for clear School TC upload",
      currentStep: 1,
      status: "RETURNED",
      step1Completed: true,
      step1OfficerName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
      step1Remarks: "ಶಾಲಾ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ (TC) ಸ್ಕ್ಯಾನ್ ಅಸ್ಪಷ್ಟವಾಗಿದೆ.",
      step1MismatchFlag: true,
      step1Recommendation: "RETURN_TO_CITIZEN",
      step1CheckedAt: hoursAgo(96),
      step2Completed: true,
      step2OfficerName: "ಮಂಜುನಾಥ್ ಗೌಡ",
      step2VisitDate: new Date(Date.now() - 3 * 86400000)
        .toISOString()
        .slice(0, 10),
      step2LocationTag: "ಬನ್ನೂರು (12.3318° N, 76.8614° E)",
      step2WitnessName: "ಶಿವಕುಮಾರ್ (ನೆರೆಹೊರೆಯವರು)",
      step2RoughNotes: "ಕುಟುಂಬ ಬನ್ನೂರು ನಿವಾಸಿ, ಆದರೆ ಮೂಲ ಶಾಲಾ TC ಪ್ರತಿ ಪರಿಶೀಲನೆಗೆ ಲಭ್ಯವಿರಲಿಲ್ಲ.",
      step2FieldReport:
        "ಬನ್ನೂರು ಗ್ರಾಮದ ನಿವಾಸ ದೃಢಪಟ್ಟಿದೆ; ಆದರೆ ಜಾತಿ ದೃಢೀಕರಣಕ್ಕಾಗಿ ಸ್ಪಷ್ಟವಾದ ಶಾಲಾ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರದ ಮೂಲ ಪ್ರತಿ ಸಲ್ಲಿಕೆ ಅಗತ್ಯವಿದೆ.",
      step2ObservedStatus: "ಮೂಲ ಶಾಲಾ TC ಪ್ರತಿ ಅಗತ್ಯ",
      step2CheckedAt: hoursAgo(64),
      step3Completed: false,
      step3OfficerName: "ಡಾ. ರಮೇಶ್ ನಾಯಕ್",
      step3Decision: "RETURNED",
      step3DecisionNotes:
        "ಶಾಲಾ TC ಜಾತಿ ಕಾಲಂ ಓದಲು ಸಾಧ್ಯವಾಗದ ಕಾರಣ ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ.",
      step3NoticeDraft:
        "ಪ್ರಿಯ ಕಾವ್ಯ ಎಚ್.ಎಂ., ನಿಮ್ಮ ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ ಅರ್ಜಿ (RD0038123456794) ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಜಾತಿ ವಿವರ ಸ್ಪಷ್ಟವಾಗಿ ಕಾಣುವ ಶಾಲಾ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರದ (TC) ಸ್ಕ್ಯಾನ್ ಪ್ರತಿಯನ್ನು ನಿಮ್ಮ ಹತ್ತಿರದ ನಾಡಕಚೇರಿ / ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರದಲ್ಲಿ ಮರುಅಪ್‌ಲೋಡ್ ಮಾಡಿ.",
      step3DecidedAt: hoursAgo(3),
      submittedAt: hoursAgo(240),
      documents: [
        {
          docKey: "aadhaar",
          nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್ (Masked)",
          nameEn: "Aadhaar Card (Masked)",
          maskedRef: "XXXX-XXXX-1105",
          extractedSummary: "ಕಾವ್ಯ ಎಚ್.ಎಂ., ಬನ್ನೂರು, ಟಿ. ನರಸೀಪುರ",
          extractedSummaryEn: "Kavya H.M., Bannur, T. Narasipura",
          status: "VERIFIED",
          sortOrder: 1,
        },
        {
          docKey: "ration_card",
          nameKn: "ಪಡಿತರ ಚೀಟಿ (Ration Card)",
          nameEn: "Ration Card",
          maskedRef: "MYS-APL-609211",
          extractedSummary: "ಮಂಜೇಗೌಡ ಎಚ್. ಕುಟುಂಬ — ವಾರ್ಷಿಕ ಆದಾಯ ₹4,50,000",
          extractedSummaryEn: "Manjegowda H. family — Annual income ₹4,50,000",
          status: "VERIFIED",
          sortOrder: 2,
        },
        {
          docKey: "school_tc",
          nameKn: "ಶಾಲಾ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ (School TC)",
          nameEn: "School Transfer Certificate (TC)",
          maskedRef: "TC-MYS-2020-112",
          extractedSummary:
            "ಅಸ್ಪಷ್ಟ ಸ್ಕ್ಯಾನ್ ಪ್ರತಿ — ಜಾತಿ ಕಾಲಂ ಭಾಗಶಃ ಕತ್ತರಿಸಲ್ಪಟ್ಟಿದೆ/ಓದಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ.",
          extractedSummaryEn:
            "Blurry/cropped scan — Caste column is illegible.",
          status: "MISSING",
          sortOrder: 3,
        },
        {
          docKey: "income_proof",
          nameKn: "ಕುಟುಂಬದ ಆದಾಯ ಪ್ರಮಾಣ / ಪಹಣಿ (RTC)",
          nameEn: "Family Income Proof / RTC",
          maskedRef: "RTC-BNR-88/1",
          extractedSummary: "ಕೃಷಿ ಹಾಗೂ ತೋಟಗಾರಿಕೆ ಆದಾಯ ₹4,50,000",
          extractedSummaryEn: "Agriculture & horticulture income ₹4,50,000",
          status: "VERIFIED",
          sortOrder: 4,
        },
      ],
      auditLogs: [
        {
          actorName: "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಬನ್ನೂರು)",
          actorRole: "CITIZEN_DESK",
          actorRoleKn: "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ",
          step: 1,
          actionType: "SUBMITTED",
          actionKn: "ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ",
          actionEn: "Application Submitted",
          details: "NEET ಕೌನ್ಸೆಲಿಂಗ್‌ಗಾಗಿ Form F ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ ಅರ್ಜಿ.",
          createdAt: hoursAgo(240),
        },
        {
          userId: "usr-caseworker-1",
          actorName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
          actorRole: "CASEWORKER",
          actorRoleKn: "ವಿಷಯ ನಿರ್ವಾಹಕರು (Caseworker)",
          step: 1,
          actionType: "FLAGGED_ISSUE",
          actionKn: "ಅಸ್ಪಷ್ಟ TC ದಾಖಲೆ ಗುರುತು",
          actionEn: "Flagged Illegible School TC",
          details: "ಶಾಲಾ TC ಜಾತಿ ಕಾಲಂ ಅಸ್ಪಷ್ಟವಾಗಿದೆ ಎಂದು ದಾಖಲಿಸಲಾಗಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(96),
        },
        {
          userId: "usr-va-1",
          actorName: "ಮಂಜುನಾಥ್ ಗೌಡ",
          actorRole: "VA",
          actorRoleKn: "ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ (VA)",
          step: 2,
          actionType: "FIELD_VERIFIED",
          actionKn: "ಸ್ಥಳ ವರದಿ ಸಲ್ಲಿಕೆ (ಮೂಲ TC ಬಾಕಿ)",
          actionEn: "Field Report Submitted (Original TC Pending)",
          details: "ನಿವಾಸ ದೃಢಪಟ್ಟರೂ ಮೂಲ ಶಾಲಾ TC ಪ್ರತಿ ಪರಿಶೀಲನೆ ಬಾಕಿ ಇರುವುದಾಗಿ ವರದಿ.",
          createdAt: hoursAgo(64),
        },
        {
          userId: "usr-tahsildar-1",
          actorName: "ಡಾ. ರಮೇಶ್ ನಾಯಕ್",
          actorRole: "TAHSILDAR",
          actorRoleKn: "ತಹಶೀಲ್ದಾರ್ (Tahsildar)",
          step: 3,
          actionType: "RETURNED",
          actionKn: "ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ",
          actionEn: "Returned to Citizen for Correction",
          details:
            "ಸ್ಪಷ್ಟವಾದ ಶಾಲಾ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ (TC) ಮರುಅಪ್‌ಲೋಡ್ ಮಾಡಲು ನಾಗರಿಕರಿಗೆ ಕನ್ನಡ ಸೂಚನಾ ಪತ್ರ ಕಳುಹಿಸಲಾಗಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(3),
        },
      ],
    },

    // 7. Income Certificate forwarded from Step 1 — Ready for VA Field Verification (Step 2, Yelahanka)
    {
      id: "app-rd-107",
      rdNumber: "RD0038123456795",
      sakalaId: "SAK-BLR-2026-04231",
      certificateType: "INCOME",
      applicantName: "ಮಂಜುಳಾ ಎಸ್.",
      fatherOrSpouseName: "ಶಿವಣ್ಣ ಕೆ.",
      mobile: "9945220007",
      aadhaarMasked: "XXXX-XXXX-5534",
      rationCardNo: "BLR-BPL-912045",
      village: "ಹೆಸರಘಟ್ಟ",
      hobli: "ಹೆಸರಘಟ್ಟ",
      taluk: "ಯಲಹಂಕ",
      district: "ಬೆಂಗಳೂರು ನಗರ",
      declaredAnnualIncome: 75000,
      purposeKn: "ಸರ್ಕಾರಿ ವಸತಿ ಯೋಜನೆ (ಆಶ್ರಯ / BPL)",
      purposeEn: "Government Housing Scheme (Ashraya)",
      slaDaysTotal: 21,
      dueDate: daysFromNow(4),
      daysRemaining: 4,
      priorityNoteKn: "ಹಂತ 1 ಪೂರ್ಣ — VA ಸ್ಥಳ ಪರಿಶೀಲನೆ ಬಾಕಿ",
      priorityNoteEn: "Step 1 complete — VA field verification pending",
      currentStep: 2,
      status: "PENDING",
      step1Completed: true,
      step1OfficerName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
      step1Remarks:
        "ಆಧಾರ್ ಕಾರ್ಡ್, BPL ಪಡಿತರ ಚೀಟಿ ಮತ್ತು ಸ್ವಯಂ ಘೋಷಣೆ ತಾಳೆ ಸರಿ ಇವೆ. ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿಗಳ (VA) ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ರವಾನಿಸಲಾಗಿದೆ.",
      step1MismatchFlag: false,
      step1Recommendation: "FORWARD_TO_VA",
      step1CheckedAt: hoursAgo(36),
      submittedAt: hoursAgo(168),
      documents: [
        {
          docKey: "aadhaar",
          nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್ (Masked)",
          nameEn: "Aadhaar Card (Masked)",
          maskedRef: "XXXX-XXXX-5534",
          extractedSummary:
            "ಮಂಜುಳಾ ಎಸ್., ಹೆಸರಘಟ್ಟ ಗ್ರಾಮ, ಯಲಹಂಕ ತಾಲ್ಲೂಕು",
          extractedSummaryEn:
            "Manjula S., Hesaraghatta Village, Yelahanka Taluk",
          status: "VERIFIED",
          sortOrder: 1,
        },
        {
          docKey: "ration_card",
          nameKn: "ಪಡಿತರ ಚೀಟಿ (BPL)",
          nameEn: "BPL Ration Card",
          maskedRef: "BLR-BPL-912045",
          extractedSummary:
            "ಸಕ್ರಿಯ BPL ಕಾರ್ಡ್; ಕುಟುಂಬದ ವಾರ್ಷಿಕ ಆದಾಯ ₹75,000 ಎಂದು ದಾಖಲಾಗಿದೆ",
          extractedSummaryEn:
            "Active BPL card; recorded family annual income: ₹75,000",
          status: "VERIFIED",
          sortOrder: 2,
        },
        {
          docKey: "income_proof",
          nameKn: "ಆದಾಯ ಪುರಾವೆ / ಕೂಲಿ ದೃಢೀಕರಣ",
          nameEn: "Income Proof / Wage Record",
          maskedRef: "INC-YEL-2026-88",
          extractedSummary:
            "ದಿನಗೂಲಿ ಹಾಗೂ ಗಾರ್ಮೆಂಟ್ಸ್ ಉದ್ಯೋಗದ ವಾರ್ಷಿಕ ಆದಾಯ ₹75,000 ಘೋಷಣೆ",
          extractedSummaryEn:
            "Daily-wage & garment work annual income declared at ₹75,000",
          status: "VERIFIED",
          sortOrder: 3,
        },
      ],
      auditLogs: [
        {
          actorName: "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಹೆಸರಘಟ್ಟ)",
          actorRole: "CITIZEN_DESK",
          actorRoleKn: "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ",
          step: 1,
          actionType: "SUBMITTED",
          actionKn: "ಅರ್ಜಿ ದಾಖಲಾಗಿದೆ",
          actionEn: "Application Submitted",
          details:
            "RD0038123456795 ಸಂಖ್ಯೆಯಡಿ ₹75,000 ವಾರ್ಷಿಕ ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ ಅರ್ಜಿ ಸ್ವೀಕರಿಸಲಾಗಿದೆ (21 ದಿನ ಸಕಾಲ SLA).",
          createdAt: hoursAgo(168),
        },
        {
          userId: "usr-caseworker-1",
          actorName: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
          actorRole: "CASEWORKER",
          actorRoleKn: "ವಿಷಯ ನಿರ್ವಾಹಕರು (Caseworker)",
          step: 1,
          actionType: "FORWARD_TO_VA",
          actionKn: "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಪೂರ್ಣ — VAಗೆ ರವಾನೆ",
          actionEn: "Documents Verified — Forwarded to VA",
          details:
            "ಆಧಾರ್ ಮತ್ತು BPL ಕಾರ್ಡ್ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಂಡಿದ್ದು, ಸ್ಥಳ ಪರಿಶೀಲನೆಗಾಗಿ VAಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
          aiAssisted: true,
          createdAt: hoursAgo(36),
        },
      ],
    },
  ];
}

export async function seedSampleApplications(
  client: PrismaClient = defaultPrisma,
  options: { reset?: boolean } = {}
) {
  await seedUsers(client);

  if (options.reset) {
    await client.auditLog.deleteMany();
    await client.documentCheck.deleteMany();
    await client.application.deleteMany();
  } else {
    const existingCount = await client.application.count();
    if (existingCount > 0) {
      return;
    }
  }

  const records = buildSeedRecords();
  for (const rec of records) {
    const { documents, auditLogs, ...appFields } = rec;
    await client.application.create({
      data: {
        ...appFields,
        documents: {
          create: documents,
        },
        auditLogs: {
          create: auditLogs,
        },
      },
    });
  }
}

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded() {
  if (!seedPromise) {
    seedPromise = seedSampleApplications(defaultPrisma, { reset: false }).finally(
      () => {
        seedPromise = null;
      }
    );
  }
  await seedPromise;
}
