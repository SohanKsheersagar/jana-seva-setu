import { ApplicationDTO, LanguageMode } from "@/types/application";
import { translate } from "@/i18n/translate";

const KN_TO_EN_DISPLAY: Record<string, string> = {
  // Applicant names (seeded)
  "ಲಕ್ಷ್ಮಿ ದೇವಮ್ಮ": "Lakshmi Devamma",
  "ಪ್ರವೀಣ್ ಕುಮಾರ್ ಬಿ.ಎನ್.": "Praveen Kumar B.N.",
  "ಸುಮತಿ ಆರ್.": "Sumathi R.",
  "ರಮೇಶ್ ಬಾಬು ಎಂ.": "Ramesh Babu M.",
  "ವೆಂಕಟೇಶ್ ಪಿ.": "Venkatesh P.",
  "ಕಾವ್ಯ ಎಚ್.ಎಂ.": "Kavya H.M.",
  "ಮಂಜುಳಾ ಎಸ್.": "Manjula S.",

  // Father / Spouse names (seeded & defaults)
  "ಕೆ.ಎಸ್. ಸಿದ್ದೇಗೌಡ": "K.S. Siddegowda",
  "ನಂಜುಂಡಯ್ಯ ಬಿ.ಕೆ.": "Nanjundaiah B.K.",
  "ರಾಘವೇಂದ್ರ ಎಂ. (ಪತಿ)": "Raghavendra M. (Spouse)",
  "ಮುನಿಯಪ್ಪ ಎಂ.": "Muniappa M.",
  "ಪುಟ್ಟಸ್ವಾಮಿ": "Puttaswamy",
  "ಮಂಜೇಗೌಡ ಎಚ್.": "Manjegowda H.",
  "ಶಿವಣ್ಣ ಕೆ.": "Shivanna K.",
  "ನಮೂದಿಸಲಾಗಿಲ್ಲ": "Not specified",

  // Villages & Hoblis
  "ವಿಜಯಪುರ": "Vijayapura",
  "ಹುಲ್ಲಹಳ್ಳಿ": "Hullahalli",
  "ಆನೆಗೊಳ": "Anegola",
  "ಕಿಕ್ಕೇರಿ": "Kikkeri",
  "ಮಧುರೆ": "Madhure",
  "ಕೆಸ್ತೂರು": "Kestur",
  "ಆತಗೂರು": "Ataguru",
  "ಬನ್ನೂರು": "Bannur",
  "ಹೆಸರಘಟ್ಟ": "Hesaraghatta",

  // Taluks
  "ದೇವನಹಳ್ಳಿ": "Devanahalli",
  "ನಂಜನಗೂಡು": "Nanjangud",
  "ಕೆ.ಆರ್. ಪೇಟೆ": "K.R. Pete",
  "ದೊಡ್ಡಬಳ್ಳಾಪುರ": "Doddaballapura",
  "ಮದ್ದೂರು": "Maddur",
  "ಟಿ. ನರಸೀಪುರ": "T. Narasipura",
  "ಯಲಹಂಕ": "Yelahanka",

  // Districts
  "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ": "Bengaluru Rural",
  "ಮೈಸೂರು": "Mysuru",
  "ಮಂಡ್ಯ": "Mandya",
  "ಬೆಂಗಳೂರು ನಗರ": "Bengaluru Urban",

  // Caste categories
  "ಪ್ರವರ್ಗ-2A (ಕುರುಬ / Kuruba)": "Category-2A (Kuruba)",
  "ಪ್ರವರ್ಗ-3A (ಒಕ್ಕಲಿಗ / Vokkaliga)": "Category-3A (Vokkaliga)",
  "ಪ್ರವರ್ಗ-2A (ಕುರುಬ)": "Category-2A (Kuruba)",

  // Seeded officers & citizen desks (for audit timeline)
  "ಶ್ರೀಮತಿ ಅನಿತಾ ಕೆ.": "Anitha K.",
  "ಮಂಜುನಾಥ್ ಗೌಡ": "Manjunath Gowda",
  "ಡಾ. ರಮೇಶ್ ನಾಯಕ್": "Dr. Ramesh Naik",
  "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ವಿಜಯಪುರ)": "Nadakacheri Desk (Vijayapura)",
  "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಹುಲ್ಲಹಳ್ಳಿ)": "Nadakacheri Desk (Hullahalli)",
  "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಕಿಕ್ಕೇರಿ)": "Nadakacheri Desk (Kikkeri)",
  "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಮಧುರೆ)": "Nadakacheri Desk (Madhure)",
  "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಆತಗೂರು)": "Nadakacheri Desk (Ataguru)",
  "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಬನ್ನೂರು)": "Nadakacheri Desk (Bannur)",
  "ನಾಡಕಚೇರಿ ಕೇಂದ್ರ (ಹೆಸರಘಟ್ಟ)": "Nadakacheri Desk (Hesaraghatta)",
  "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ": "Atalji Janasnehi Kendra",
};

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function transliterateToEn(value: string): string {
  const trimmed = value.trim();
  return KN_TO_EN_DISPLAY[trimmed] ?? value;
}

export function formatCurrencyINR(amount: number): string {
  return inrFormatter.format(amount);
}

export function formatDateTime(iso: string, lang: LanguageMode): string {
  return new Intl.DateTimeFormat(lang === "en" ? "en-IN" : "kn-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function remainingSlaDays(dueDate: Date, now: Date): number {
  const milliseconds = dueDate.getTime() - now.getTime();
  const days = milliseconds / 86_400_000;
  return days < 0 ? Math.floor(days) : Math.ceil(days);
}

export function formatSlaDays(daysRemaining: number, lang: LanguageMode): string {
  if (daysRemaining < 0) return translate(lang, "sla.overdue");
  return translate(lang, daysRemaining === 1 ? "sla.dayLeft" : "sla.daysLeft", {
    days: daysRemaining,
  });
}

export function getLocalizedAppDisplay(
  app: Pick<
    ApplicationDTO,
    | "applicantName"
    | "applicantNameEn"
    | "fatherOrSpouseName"
    | "fatherOrSpouseNameEn"
    | "village"
    | "villageEn"
    | "hobli"
    | "hobliEn"
    | "taluk"
    | "talukEn"
    | "district"
    | "districtEn"
    | "casteCategory"
  >,
  lang: LanguageMode
) {
  if (lang === "kn") {
    return {
      applicantName: app.applicantName,
      fatherOrSpouseName: app.fatherOrSpouseName,
      village: app.village,
      hobli: app.hobli,
      taluk: app.taluk,
      district: app.district,
      casteCategory: app.casteCategory ?? null,
    };
  }

  return {
    applicantName: app.applicantNameEn || transliterateToEn(app.applicantName),
    fatherOrSpouseName:
      app.fatherOrSpouseNameEn || transliterateToEn(app.fatherOrSpouseName),
    village: app.villageEn || transliterateToEn(app.village),
    hobli: app.hobliEn || transliterateToEn(app.hobli),
    taluk: app.talukEn || transliterateToEn(app.taluk),
    district: app.districtEn || transliterateToEn(app.district),
    casteCategory: app.casteCategory
      ? transliterateToEn(app.casteCategory)
      : null,
  };
}
