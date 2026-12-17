import type { CertificateType, FieldReportDraft } from "@/types/application";

const householdFields = ["earningMembers", "occupationLand", "rationCardAlignment"] as const;
export const FIELD_REPORT_FIELDS = {
  INCOME: householdFields,
  CASTE_INCOME: ["observedCaste", "schoolTcAlignment", ...householdFields],
  RESIDENCE: ["yearsAtAddress", "houseAddress", "utilityTaxEvidence"],
} as const;

const aliases = {
  witnessName: ["witness name", "witness", "ಸಾಕ್ಷಿದಾರರ ಹೆಸರು", "ಸಾಕ್ಷಿದಾರ", "ಸಾಕ್ಷಿ"],
  observedStatus: ["ground status", "observations", "status", "ಸ್ಥಳದ ಸ್ಥಿತಿ", "ಸ್ಥಳದ ವಿವರ", "ಸ್ಥಿತಿ"],
  observedIncome: ["verified annual income", "observed annual income", "annual income", "observed income", "income", "ಪರಿಶೀಲಿತ ವಾರ್ಷಿಕ ಆದಾಯ", "ವಾರ್ಷಿಕ ಆದಾಯ", "ಆದಾಯ"],
  earningMembers: ["earning members", "earners", "ದುಡಿಯುವ ಸದಸ್ಯರು"],
  occupationLand: ["occupation and land", "occupation", "land details", "rtc", "ವೃತ್ತಿ ಮತ್ತು ಜಮೀನು", "ವೃತ್ತಿ", "ಪಹಣಿ"],
  rationCardAlignment: ["ration card alignment", "ration card", "ಪಡಿತರ ಚೀಟಿ"],
  observedCaste: ["caste and sub-caste", "observed caste", "caste", "ಜಾತಿ ಮತ್ತು ಉಪಜಾತಿ", "ಜಾತಿ"],
  schoolTcAlignment: ["school tc alignment", "school tc", "school records", "ಶಾಲಾ ಟಿಸಿ", "ಶಾಲಾ ದಾಖಲೆ"],
  yearsAtAddress: ["verified years of residence", "years of residence", "years lived", "continuous residence", "ವಾಸದ ವರ್ಷಗಳು", "ನಿರಂತರ ವಾಸ"],
  houseAddress: ["verified house address", "house address", "address", "ಮನೆಯ ವಿಳಾಸ", "ವಿಳಾಸ"],
  utilityTaxEvidence: ["utility or house tax evidence", "house tax", "utility bill", "ವಿದ್ಯುತ್ ಬಿಲ್", "ಮನೆ ತೆರಿಗೆ"],
} as const;

const labels = Object.values(aliases).flat().sort((a, b) => b.length - a.length).join("|");
const maxFieldLength = 500;

export function normalizeDigits(value: string) {
  return value.replace(/[೦-೯]/g, (digit) => String(digit.charCodeAt(0) - 0x0ce6));
}

export function cleanServiceFields(type: CertificateType, fields: unknown): Record<string, string> {
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) return {};
  const input = fields as Record<string, unknown>;
  const entries: [string, string][] = [];
  for (const key of FIELD_REPORT_FIELDS[type]) {
    const raw = input[key];
    if (typeof raw !== "string" && typeof raw !== "number") continue;
    let value = String(raw).trim().slice(0, maxFieldLength);
    if (key === "yearsAtAddress" && value) {
      const digits = normalizeDigits(value);
      if (!/^\d{1,3}$/.test(digits) || Number(digits) > 150) continue;
      value = String(Number(digits));
    }
    if (value) entries.push([key, value]);
  }
  return Object.fromEntries(entries);
}

export function cleanFieldDraft(type: CertificateType, input: unknown): FieldReportDraft {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const draft = input as Record<string, unknown>;
  const text = (value: unknown) => typeof value === "string" ? value.trim().slice(0, maxFieldLength) || undefined : undefined;
  const income = draft.observedIncome;
  return {
    witnessName: text(draft.witnessName),
    observedStatus: text(draft.observedStatus),
    observedIncome: type !== "RESIDENCE" && typeof income === "number" &&
      Number.isInteger(income) && income >= 0 && income <= 2147483647 ? income : undefined,
    serviceFields: cleanServiceFields(type, draft.serviceFields),
  };
}

export function extractFieldNotes(type: CertificateType, notes: string): FieldReportDraft {
  // shortcut: the offline parser recognizes explicit field labels, extend only with tested phrasing.
  const matches = [...normalizeDigits(notes).matchAll(new RegExp(
    `(?<![\\p{L}\\p{N}])(${labels})(?![\\p{L}\\p{N}])(?:[ \\t]*(?:[:=–-]|\\bis\\b|\\bwas\\b)[ \\t]*|[ \\t]+)`,
    "giu"
  ))];
  const valueOf = (key: keyof typeof aliases) => {
    const index = matches.findIndex((match) => (aliases[key] as readonly string[]).includes(match[1].toLowerCase()));
    if (index < 0) return "";
    const start = matches[index].index + matches[index][0].length;
    return normalizeDigits(notes).slice(start, matches[index + 1]?.index)
      .trim().split(/[;\n]|\.(?!\d)/, 1)[0].replace(/[,\s]+$/, "");
  };
  const amount = valueOf("observedIncome").match(/^(?:₹\s*|Rs\.?\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakhs?|lacs?|ಲಕ್ಷ|thousand|ಸಾವಿರ)?(?:\s|$)/i);
  const units = amount?.[2]?.toLowerCase();
  const income = amount ? Number(amount[1].replace(/,/g, "")) * (units ? (["thousand", "ಸಾವಿರ"].includes(units) ? 1000 : 100000) : 1) : undefined;
  const fields = Object.fromEntries(FIELD_REPORT_FIELDS[type].map((key) => [key, valueOf(key)]));
  const years = fields.yearsAtAddress || normalizeDigits(notes).match(/(?:lived|resided).*?\bfor\s+(\d{1,3})\s+years\b/i)?.[1];
  if (years) fields.yearsAtAddress = years.match(/^\d{1,3}(?=\D|$)/)?.[0] ?? "";
  return cleanFieldDraft(type, {
    witnessName: valueOf("witnessName"),
    observedStatus: valueOf("observedStatus"),
    observedIncome: income === undefined ? undefined : Math.round(income),
    serviceFields: fields,
  });
}
