import { OfficerUser } from "@/types/application";

export interface DemoAccount {
  user: OfficerUser;
  password: string;
  badgeColor: string;
  ownsStepsKn: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    user: {
      id: "off-va-1",
      email: "va@nadakacheri.gov.in",
      nameKn: "ಮಂಜುನಾಥ್ ಗೌಡ",
      nameEn: "Manjunath Gowda",
      role: "va",
      roleKn: "ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿ (VA)",
      roleEn: "Village Accountant",
      jurisdictionKn: "ಕಿಕ್ಕೇರಿ ಹೋಬಳಿ, ಕೆ.ಆರ್. ಪೇಟೆ ತಾಲ್ಲೂಕು",
    },
    password: "seva2026",
    badgeColor: "bg-teal-100 text-teal-800 border-teal-300",
    ownsStepsKn: "ಹಂತ 1 & 2 (ದಾಖಲೆ + ಸ್ಥಳ ಪರಿಶೀಲನೆ)",
  },
  {
    user: {
      id: "off-ri-1",
      email: "ri@nadakacheri.gov.in",
      nameKn: "ಕವಿತಾ ಕುಲಕರ್ಣಿ",
      nameEn: "Kavitha Kulkarni",
      role: "ri",
      roleKn: "ಕಂದಾಯ ನಿರೀಕ್ಷಕರು (RI)",
      roleEn: "Revenue Inspector",
      jurisdictionKn: "ಕಿಕ್ಕೇರಿ ಹೋಬಳಿ ವೃತ್ತ",
    },
    password: "seva2026",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-300",
    ownsStepsKn: "ಹಂತ 3 (ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ಶಿಫಾರಸು)",
  },
  {
    user: {
      id: "off-tah-1",
      email: "tahsildar@nadakacheri.gov.in",
      nameKn: "ಡಾ. ರಮೇಶ್ ನಾಯಕ್",
      nameEn: "Dr. Ramesh Naik",
      role: "tahsildar",
      roleKn: "ತಹಶೀಲ್ದಾರ್ (Tahsildar)",
      roleEn: "Tahsildar",
      jurisdictionKn: "ಕೆ.ಆರ್. ಪೇಟೆ ತಾಲ್ಲೂಕು, ಮಂಡ್ಯ ಜಿಲ್ಲೆ",
    },
    password: "seva2026",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-300",
    ownsStepsKn: "ಹಂತ 4 (ಅಂತಿಮ ಆದೇಶ ಮತ್ತು ಎಲ್ಲ ಹಂತಗಳು)",
  },
];

export const CERTIFICATE_LABELS: Record<
  "income" | "caste" | "domicile",
  { kn: string; en: string; color: string; slaDays: number }
> = {
  income: {
    kn: "ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ",
    en: "Income Certificate",
    color: "bg-sky-50 text-sky-800 border-sky-200",
    slaDays: 7,
  },
  caste: {
    kn: "ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ",
    en: "Caste Certificate",
    color: "bg-purple-50 text-purple-800 border-purple-200",
    slaDays: 21,
  },
  domicile: {
    kn: "ನಿವಾಸ ಪ್ರಮಾಣಪತ್ರ",
    en: "Domicile Certificate",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    slaDays: 7,
  },
};

export const STEP_LABELS = [
  {
    step: 1 as const,
    kn: "ದಾಖಲೆ ಪರಿಶೀಲನೆ",
    en: "Document Check",
    roleKn: "ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿ",
  },
  {
    step: 2 as const,
    kn: "ಸ್ಥಳ ಪರಿಶೀಲನೆ (ಮಹಜರ್)",
    en: "Field Inspection",
    roleKn: "ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿ",
  },
  {
    step: 3 as const,
    kn: "ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ಶಿಫಾರಸು",
    en: "RI Review",
    roleKn: "ಕಂದಾಯ ನಿರೀಕ್ಷಕರು",
  },
  {
    step: 4 as const,
    kn: "ಅಂತಿಮ ಆದೇಶ",
    en: "Final Decision",
    roleKn: "ತಹಶೀಲ್ದಾರ್",
  },
];
