import { translate } from "@/i18n/translate";
import type { AIAssistResult, ApplicationDTO } from "@/types/application";
import { extractFieldNotes, FIELD_REPORT_FIELDS } from "./fieldReport";
import { formatCurrencyINR } from "./localeDisplay";

export function buildFieldReport(app: ApplicationDTO, extraInput?: string): AIAssistResult {
  const type = app.certificateType;
  const rough = (extraInput ?? app.step2RoughNotes).trim();
  const fieldDraft = extractFieldNotes(type, rough);
  const fields = { ...fieldDraft.serviceFields, ...app.step2ServiceFields };
  const income = app.step2ObservedIncome ?? fieldDraft.observedIncome;
  const status = app.step2ObservedStatus || fieldDraft.observedStatus;
  const witness = app.step2WitnessName || fieldDraft.witnessName;
  const visitDate = app.step2VisitDate || "—";
  const address = [app.village, app.hobli, app.taluk, app.district].filter(Boolean).join(", ");
  const highlightsKn: string[] = [];
  const highlightsEn: string[] = [];
  const lines = [
    translate("kn", `certificates.${type}`),
    `ಅರ್ಜಿದಾರ: ${app.applicantName} • ಆರ್‌ಡಿ: ${app.rdNumber}`,
    `ಭೇಟಿ ದಿನಾಂಕ: ${visitDate} • ಸ್ಥಳ: ${app.step2LocationTag || address}`,
    `ಸಾಕ್ಷಿದಾರ: ${witness || "ನಮೂದಿಸಿಲ್ಲ"}`,
  ];

  if (type !== "RESIDENCE") {
    lines.push(`ಘೋಷಿತ ವಾರ್ಷಿಕ ಆದಾಯ: ${formatCurrencyINR(app.declaredAnnualIncome)}`);
    lines.push(`ಕ್ಷೇತ್ರದಲ್ಲಿ ನಮೂದಿಸಿದ ವಾರ್ಷಿಕ ಆದಾಯ: ${income == null ? "ನಮೂದಿಸಿಲ್ಲ" : formatCurrencyINR(income)}`);
    if (income != null && income !== app.declaredAnnualIncome) {
      highlightsKn.push(`ಆದಾಯದ ವ್ಯತ್ಯಾಸ: ಘೋಷಿತ ${formatCurrencyINR(app.declaredAnnualIncome)} / ಕ್ಷೇತ್ರ ${formatCurrencyINR(income)}.`);
      highlightsEn.push(`Income differs: declared ${formatCurrencyINR(app.declaredAnnualIncome)} / field ${formatCurrencyINR(income)}.`);
    }
  }
  if (type === "CASTE_INCOME") {
    lines.push(`ಘೋಷಿತ ಜಾತಿ/ಪ್ರವರ್ಗ: ${app.casteCategory || "ನಮೂದಿಸಿಲ್ಲ"}`);
    if (fields.observedCaste && app.casteCategory && fields.observedCaste.toLowerCase() !== app.casteCategory.toLowerCase()) {
      highlightsKn.push("ಘೋಷಿತ ಪ್ರವರ್ಗ ಮತ್ತು ಕ್ಷೇತ್ರದಲ್ಲಿ ನಮೂದಿಸಿದ ಜಾತಿಯನ್ನು ಶಾಲಾ ದಾಖಲೆಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ.");
      highlightsEn.push("Review the declared category and field-reported caste against the School TC.");
    }
  }
  if (type === "RESIDENCE") {
    lines.push(`ಅರ್ಜಿಯ ವಿಳಾಸ: ${address}`, `ಘೋಷಿತ ವಾಸಾವಧಿ (ವರ್ಷಗಳು): ${app.yearsOfResidence ?? "ನಮೂದಿಸಿಲ್ಲ"}`);
    if (fields.yearsAtAddress && app.yearsOfResidence != null && Number(fields.yearsAtAddress) !== app.yearsOfResidence) {
      highlightsKn.push("ಘೋಷಿತ ಮತ್ತು ಪರಿಶೀಲಿಸಿದ ವಾಸಾವಧಿ ಬೇರೆಬೇರೆಯಾಗಿದೆ.");
      highlightsEn.push("Declared and field-recorded years of residence differ.");
    }
  }

  for (const key of FIELD_REPORT_FIELDS[type]) {
    lines.push(`${translate("kn", `fieldReport.${key}`)}: ${fields[key] || "ನಮೂದಿಸಿಲ್ಲ"}`);
  }
  if (status) lines.push(`ಸ್ಥಳದ ಸ್ಥಿತಿ: ${status}`);
  if (rough) lines.push(`ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿ: ${rough}`);

  const relevantDocs = app.documents.filter(({ docKey }) => docKey !== "aadhaar");
  for (const document of relevantDocs) {
    const note = document.officerNote ? ` — ${document.officerNote}` : "";
    lines.push(`${document.nameKn}: ${document.maskedRef || "ಉಲ್ಲೇಖ ನಮೂದಿಸಿಲ್ಲ"} (${translate("kn", `docStatus.${document.status}`)})${note}`);
  }
  if (app.step1MismatchFlag || relevantDocs.some(({ status }) => status === "MISMATCH" || status === "MISSING")) {
    highlightsKn.push("ಹಂತ 1ರ ದಾಖಲೆ ಎಚ್ಚರಿಕೆಗಳ ಬಗ್ಗೆ ಮತ್ತೊಮ್ಮೆ ಪರಿಶೀಲಿಸಿ.");
    highlightsEn.push("Review the document flags from Step 1.");
  }
  if (app.step1Remarks) lines.push(`ಹಂತ 1ರ ಟಿಪ್ಪಣಿ: ${app.step1Remarks}`);

  return {
    titleKn: "ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ ಮತ್ತು ದಾಖಲೆ ತಾಳೆ",
    titleEn: "Field verification report and document review",
    summaryKn: "ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ ಸಂಬಂಧಿಸಿದ ವಿವರಗಳೊಂದಿಗೆ ಪರಿಶೀಲನೆಗಾಗಿ ಕರಡು ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ.",
    summaryEn: "Prepared a service-specific draft for officer review.",
    highlightsKn,
    highlightsEn,
    suggestedText: lines.join("\n"),
    suggestedTextLabelKn: "ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ (ಕರಡು)",
    suggestedTextLabelEn: "Field verification report (draft)",
    confidenceNoteKn: "ಸಲ್ಲಿಸುವ ಮೊದಲು ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಗತ್ಯ ತಿದ್ದುಪಡಿ ಮಾಡಿ.",
    confidenceNoteEn: "Review the extracted details and edit the draft before submitting.",
    provider: "fallback",
    modelUsed: "kannada-rule-engine",
    fieldDraft,
  };
}
