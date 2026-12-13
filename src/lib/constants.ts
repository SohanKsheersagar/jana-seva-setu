import { CertificateType, OfficerUser, UserRole } from "@/types/application";

export interface DemoAccountInfo {
  user: OfficerUser;
  passwordHint: string;
  ownsStep: 1 | 2 | 3;
  ownsStepKn: string;
  ownsStepEn: string;
  badgeCls: string;
}

export const DEMO_ACCOUNTS: DemoAccountInfo[] = [
  {
    user: {
      id: "usr-caseworker-1",
      email: "caseworker@nadakacheri.gov.in",
      nameKn: "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.",
      nameEn: "Anitha K.",
      role: "CASEWORKER",
      roleKn: "ವಿಷಯ ನಿರ್ವಾಹಕರು (Caseworker)",
      roleEn: "Caseworker / Operator",
      jurisdictionKn: "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ • ನಾಡಕಚೇರಿ",
      jurisdictionEn: "Atalji Janasnehi Kendra • Nadakacheri",
    },
    passwordHint: "seva2026",
    ownsStep: 1,
    ownsStepKn: "ಹಂತ 1: ದಾಖಲೆ ಪರಿಶೀಲನೆ",
    ownsStepEn: "Step 1: Document Scrutiny",
    badgeCls: "bg-sky-100 text-sky-900 border-sky-300",
  },
  {
    user: {
      id: "usr-va-1",
      email: "va@nadakacheri.gov.in",
      nameKn: "ಮಂಜುನಾಥ್ ಗೌಡ",
      nameEn: "Manjunath Gowda",
      role: "VA",
      roleKn: "ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ (VA)",
      roleEn: "Village Accountant (Field Officer)",
      jurisdictionKn: "ಕ್ಷೇತ್ರ ಪರಿಶೀಲನಾ ವೃತ್ತ • ಕಂದಾಯ ಇಲಾಖೆ",
      jurisdictionEn: "Field Verification Circle • Revenue Dept",
    },
    passwordHint: "seva2026",
    ownsStep: 2,
    ownsStepKn: "ಹಂತ 2: ಸ್ಥಳ ಪರಿಶೀಲನೆ",
    ownsStepEn: "Step 2: Ground Verification",
    badgeCls: "bg-amber-100 text-amber-900 border-amber-300",
  },
  {
    user: {
      id: "usr-tahsildar-1",
      email: "tahsildar@nadakacheri.gov.in",
      nameKn: "ಡಾ. ರಮೇಶ್ ನಾಯಕ್",
      nameEn: "Dr. Ramesh Naik",
      role: "TAHSILDAR",
      roleKn: "ತಹಶೀಲ್ದಾರ್ (Tahsildar)",
      roleEn: "Deputy Tahsildar / Tahsildar",
      jurisdictionKn: "ತಾಲ್ಲೂಕು ಕಚೇರಿ • ಅಂತಿಮ ಅನುಮೋದನೆ",
      jurisdictionEn: "Taluk Office • Final Sign-off",
    },
    passwordHint: "seva2026",
    ownsStep: 3,
    ownsStepKn: "ಹಂತ 3: ಅಂತಿಮ ನಿರ್ಣಯ",
    ownsStepEn: "Step 3: Final Decision & Sign-off",
    badgeCls: "bg-emerald-100 text-emerald-900 border-emerald-300",
  },
];

export const CERTIFICATE_META: Record<
  CertificateType,
  {
    kn: string;
    en: string;
    slaDays: number;
    badgeCls: string;
    formLabel: string;
  }
> = {
  INCOME: {
    kn: "ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ",
    en: "Income Certificate",
    slaDays: 21,
    badgeCls: "bg-sky-50 text-sky-900 border-sky-200",
    formLabel: "21 ದಿನ ಸಕಾಲ SLA",
  },
  CASTE_INCOME: {
    kn: "ಜಾತಿ ಮತ್ತು ಆದಾಯ ಪ್ರಮಾಣ ಪತ್ರ",
    en: "Caste & Income Certificate (Form F)",
    slaDays: 21,
    badgeCls: "bg-purple-50 text-purple-900 border-purple-200",
    formLabel: "Form F • 21 ದಿನ ಸಕಾಲ SLA",
  },
  RESIDENCE: {
    kn: "ವಾಸಸ್ಥಳ ಪ್ರಮಾಣ ಪತ್ರ",
    en: "Residence Certificate",
    slaDays: 14,
    badgeCls: "bg-emerald-50 text-emerald-900 border-emerald-200",
    formLabel: "14 ದಿನ ಸಕಾಲ SLA",
  },
};

export const WORKFLOW_STEPS = [
  {
    step: 1 as const,
    role: "CASEWORKER" as UserRole,
    kn: "ದಾಖಲೆ ಪರಿಶೀಲನೆ",
    en: "Document Scrutiny",
    ownerKn: "ವಿಷಯ ನಿರ್ವಾಹಕರು",
    ownerEn: "Caseworker",
  },
  {
    step: 2 as const,
    role: "VA" as UserRole,
    kn: "ಸ್ಥಳ ಪರಿಶೀಲನೆ",
    en: "Field Verification",
    ownerKn: "ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ (VA)",
    ownerEn: "Village Accountant",
  },
  {
    step: 3 as const,
    role: "TAHSILDAR" as UserRole,
    kn: "ಅಂತಿಮ ನಿರ್ಣಯ",
    en: "Final Decision",
    ownerKn: "ತಹಶೀಲ್ದಾರ್",
    ownerEn: "Tahsildar",
  },
];

export const ROLE_TO_STEP: Record<UserRole, 1 | 2 | 3> = {
  CASEWORKER: 1,
  VA: 2,
  TAHSILDAR: 3,
};

export interface ChecklistTemplateItem {
  docKey: string;
  nameKn: string;
  nameEn: string;
  placeholderRef: (input: { rationCardNo: string; aadhaarLast4: string }) => string;
  defaultSummaryKn: (input: {
    applicantName: string;
    village: string;
    taluk: string;
    declaredAnnualIncome: number;
    casteCategory?: string;
    yearsOfResidence?: number;
  }) => string;
  defaultSummaryEn: (input: {
    applicantName: string;
    village: string;
    taluk: string;
    declaredAnnualIncome: number;
    casteCategory?: string;
    yearsOfResidence?: number;
  }) => string;
}

export function buildDynamicChecklistTemplates(
  type: CertificateType
): ChecklistTemplateItem[] {
  const baseAadhaar: ChecklistTemplateItem = {
    docKey: "aadhaar",
    nameKn: "ಆಧಾರ್ ಕಾರ್ಡ್ (Masked)",
    nameEn: "Aadhaar Card (Masked)",
    placeholderRef: ({ aadhaarLast4 }) => `XXXX-XXXX-${aadhaarLast4}`,
    defaultSummaryKn: ({ applicantName, village, taluk }) =>
      `ಹೆಸರು: ${applicantName}, ವಿಳಾಸ: ${village}, ${taluk}`,
    defaultSummaryEn: ({ applicantName, village, taluk }) =>
      `Name: ${applicantName}, Address: ${village}, ${taluk}`,
  };

  const rationCard: ChecklistTemplateItem = {
    docKey: "ration_card",
    nameKn: "ಪಡಿತರ ಚೀಟಿ (Ration Card)",
    nameEn: "Ration Card",
    placeholderRef: ({ rationCardNo }) => rationCardNo,
    defaultSummaryKn: ({ applicantName, declaredAnnualIncome }) =>
      `ಕುಟುಂಬದ ಸದಸ್ಯರು: ${applicantName}; ನಮೂದಿತ ಆದಾಯ: ₹${declaredAnnualIncome.toLocaleString("en-IN")}`,
    defaultSummaryEn: ({ applicantName, declaredAnnualIncome }) =>
      `Member: ${applicantName}; Recorded household income: ₹${declaredAnnualIncome.toLocaleString("en-IN")}`,
  };

  if (type === "INCOME") {
    return [
      baseAadhaar,
      rationCard,
      {
        docKey: "income_proof",
        nameKn: "ಆದಾಯ ಪುರಾವೆ / ಕೃಷಿ ಪಹಣಿ (RTC)",
        nameEn: "Income Proof / Land RTC",
        placeholderRef: () => "RTC-SY-2026-41",
        defaultSummaryKn: ({ declaredAnnualIncome, village }) =>
          `${village} ಗ್ರಾಮದ ಆದಾಯ ಘೋಷಣೆ/ಪಹಣಿ ವಿವರ: ₹${declaredAnnualIncome.toLocaleString("en-IN")}`,
        defaultSummaryEn: ({ declaredAnnualIncome, village }) =>
          `Declared income / RTC extract at ${village}: ₹${declaredAnnualIncome.toLocaleString("en-IN")}`,
      },
    ];
  }

  if (type === "CASTE_INCOME") {
    return [
      baseAadhaar,
      rationCard,
      {
        docKey: "school_tc",
        nameKn: "ಶಾಲಾ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ (School TC)",
        nameEn: "School Transfer Certificate (TC)",
        placeholderRef: () => "TC-ED-2022-884",
        defaultSummaryKn: ({ applicantName, casteCategory }) =>
          `ಹೆಸರು: ${applicantName}; ಶಾಲಾ ದಾಖಲೆ ಪ್ರವರ್ಗ: ${casteCategory || "ನಮೂದಿಸಲಾಗಿದೆ"}`,
        defaultSummaryEn: ({ applicantName, casteCategory }) =>
          `Student: ${applicantName}; Recorded category: ${casteCategory || "Specified"}`,
      },
      {
        docKey: "income_proof",
        nameKn: "ಕುಟುಂಬದ ಆದಾಯ ಪ್ರಮಾಣ / ಪಹಣಿ (RTC)",
        nameEn: "Family Income Proof / RTC",
        placeholderRef: () => "INC-REF-2026-19",
        defaultSummaryKn: ({ declaredAnnualIncome }) =>
          `ಘೋಷಿತ ವಾರ್ಷಿಕ ಆದಾಯ: ₹${declaredAnnualIncome.toLocaleString("en-IN")}`,
        defaultSummaryEn: ({ declaredAnnualIncome }) =>
          `Declared annual income: ₹${declaredAnnualIncome.toLocaleString("en-IN")}`,
      },
    ];
  }

  // RESIDENCE
  return [
    baseAadhaar,
    rationCard,
    {
      docKey: "utility_bill",
      nameKn: "ವಿದ್ಯುತ್ ಬಿಲ್ / ಮನೆ ತೆರಿಗೆ ರಸೀದಿ",
      nameEn: "Utility Bill / House Tax Receipt",
      placeholderRef: () => "BESCOM-RR-7741",
      defaultSummaryKn: ({ village, yearsOfResidence }) =>
        `${village} ವಿಳಾಸದಲ್ಲಿ ${yearsOfResidence || 5}+ ವರ್ಷಗಳ ನಿರಂತರ ಬಳಕೆ ದಾಖಲೆ`,
      defaultSummaryEn: ({ village, yearsOfResidence }) =>
        `Continuous utility/tax record at ${village} for ${yearsOfResidence || 5}+ years`,
    },
  ];
}
