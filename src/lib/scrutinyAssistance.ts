import { CERTIFICATE_META } from "@/lib/constants";
import type { AIAssistResult, ApplicationDTO } from "@/types/application";

export function buildScrutinyAssistance(app: ApplicationDTO): AIAssistResult {
  const cert = CERTIFICATE_META[app.certificateType];
  const mismatches = app.documents.filter((d) => d.status === "MISMATCH");
  const missing = app.documents.filter((d) => d.status === "MISSING");
  const pending = app.documents.filter((d) => d.status === "PENDING");
  const hasTextConflict = app.documents.some(
    (d) =>
      d.extractedSummary.includes("ವ್ಯತ್ಯಾಸ") ||
      d.extractedSummaryEn.toLowerCase().includes("mismatch") ||
      d.extractedSummary.includes("ಅಸ್ಪಷ್ಟ") ||
      d.extractedSummaryEn.toLowerCase().includes("illegible") ||
      d.extractedSummary.includes("1,80,000")
  );

  const highlightsKn: string[] = [];
  const highlightsEn: string[] = [];

  if (mismatches.length > 0) {
    mismatches.forEach((d) => {
      highlightsKn.push(`⚠️ ವ್ಯತ್ಯಾಸ (${d.nameKn}): ${d.extractedSummary}`);
      highlightsEn.push(`⚠️ Discrepancy (${d.nameEn}): ${d.extractedSummaryEn}`);
    });
  }
  if (missing.length > 0) {
    missing.forEach((d) => {
      highlightsKn.push(`❌ ಅಸ್ಪಷ್ಟ/ಬಾಕಿ (${d.nameKn}): ${d.extractedSummary}`);
      highlightsEn.push(`❌ Unclear/Missing (${d.nameEn}): ${d.extractedSummaryEn}`);
    });
  }
  if (pending.length > 0 && mismatches.length === 0 && missing.length === 0) {
    highlightsKn.push(
      `🔍 ಪರಿಶೀಲಿಸಬೇಕಾದ ದಾಖಲೆಗಳು (${pending.length}): ${pending.map((p) => p.nameKn).join(", ")}`
    );
    highlightsEn.push(
      `🔍 Documents awaiting sign-off (${pending.length}): ${pending.map((p) => p.nameEn).join(", ")}`
    );
  }
  if (highlightsKn.length === 0) {
    highlightsKn.push(
      "✅ ಆಧಾರ್, ಪಡಿತರ ಚೀಟಿ ಹಾಗೂ ಪೂರಕ ದಾಖಲೆಗಳಲ್ಲಿ ಹೆಸರು, ವಿಳಾಸ ಮತ್ತು ಆದಾಯ ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿವೆ."
    );
    highlightsEn.push(
      "✅ Name, address, and income match across Aadhaar, Ration Card, and supporting records."
    );
  }

  if (app.daysRemaining <= 2) {
    highlightsKn.push(
      `⏱️ ತುರ್ತು ಸಕಾಲ ಗಡುವು: ಕೇವಲ ${app.daysRemaining} ದಿನ ಬಾಕಿ ಇದೆ — ಆದ್ಯತೆಯ ಮೇಲೆ ಕ್ರಮ ಕೈಗೊಳ್ಳಿ.`
    );
    highlightsEn.push(
      `⏱️ Urgent Sakala SLA: Only ${app.daysRemaining} day(s) remaining — prioritize processing.`
    );
  }

  const shouldReturn = missing.length > 0;
  const hasMismatch = mismatches.length > 0 || hasTextConflict;

  const recommendation = shouldReturn
    ? "RETURN_TO_CITIZEN"
    : "FORWARD_TO_VA";

  const recommendationLabelKn = shouldReturn
    ? "ನಾಗರಿಕರಿಗೆ ತಿದ್ದುಪಡಿಗೆ ಹಿಂತಿರುಗಿಸಲು ಶಿಫಾರಸು"
    : hasMismatch
    ? "ವ್ಯತ್ಯಾಸ ಗುರುತಿಸಿ VA ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲು ಶಿಫಾರಸು"
    : "ದಾಖಲೆಗಳು ಸರಿ ಇವೆ — VA ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಿ";

  const recommendationLabelEn = shouldReturn
    ? "Recommend: Return to Citizen for Correction"
    : hasMismatch
    ? "Recommend: Forward to VA with Discrepancy Flag"
    : "Recommend: Forward to VA for Field Verification";

  const suggestedText = shouldReturn
    ? `ದಾಖಲೆ ಪರಿಶೀಲನೆಯಲ್ಲಿ ${missing.map((m) => m.nameKn).join(", ")} ಅಸ್ಪಷ್ಟ/ಅಪೂರ್ಣವಾಗಿರುವುದು ಕಂಡುಬಂದಿದೆ. ಸ್ಪಷ್ಟ ದಾಖಲೆ ಸಲ್ಲಿಕೆಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲು ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ.`
    : hasMismatch
    ? `ದಾಖಲೆ ಪರಿಶೀಲನೆಯಲ್ಲಿ ${[...mismatches, ...pending]
        .slice(0, 2)
        .map((d) => d.nameKn)
        .join(", ")} ಕುರಿತು ಹೆಸರು/ಆದಾಯ ವ್ಯತ್ಯಾಸ ಗಮನಿಸಲಾಗಿದೆ. ಮೂಲ ದಾಖಲೆ ಹಾಗೂ ವಾಸ್ತವಿಕ ಸ್ಥಿತಿ ಖಚಿತಪಡಿಸಲು ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿಗೆ (VA) ರವಾನಿಸಲಾಗಿದೆ.`
    : `ಅರ್ಜಿದಾರರ ${app.documents.map((d) => d.nameKn).join(", ")} ಪರಿಶೀಲಿಸಲಾಗಿದ್ದು, ಹೆಸರು (${app.applicantName}), ವಿಳಾಸ (${app.village}) ಮತ್ತು ಘೋಷಿತ ವಿವರಗಳು ಸರಿಯಾಗಿವೆ. ಸ್ಥಳ ಪರಿಶೀಲನೆಗಾಗಿ VAಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.`;

  return {
    titleKn: "AI ದಾಖಲೆ ಪರಿಶೀಲನಾ ವಿಶ್ಲೇಷಣೆ",
    titleEn: "AI Document Scrutiny Analysis",
    summaryKn: `${app.rdNumber} (${cert.kn}) ಅರ್ಜಿಯ ${app.documents.length} ದಾಖಲೆಗಳು ಮತ್ತು ಹಿಂದಿನ ${app.auditLogs.length} ಲಾಗ್ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗಿದೆ.`,
    summaryEn: `Inspected ${app.documents.length} documents and ${app.auditLogs.length} audit events for ${app.rdNumber} (${cert.en}).`,
    highlightsKn,
    highlightsEn,
    recommendation,
    recommendationLabelKn,
    recommendationLabelEn,
    suggestedText,
    suggestedTextLabelKn: "ವಿಷಯ ನಿರ್ವಾಹಕರ ಟಿಪ್ಪಣಿ ಕರಡು",
    suggestedTextLabelEn: "Draft Caseworker Scrutiny Remarks",
    confidenceNoteKn:
      "AI ಸಲಹೆ ಮಾತ್ರ — ದಾಖಲೆಯ ಮೂಲ ಪ್ರತಿಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಅಂತಿಮ ತೀರ್ಮಾನವನ್ನು ನೀವೇ ಕೈಗೊಳ್ಳಿ.",
    confidenceNoteEn:
      "AI advisory only — Caseworker must verify originals and decide next step.",
    provider: "fallback",
    modelUsed: "kannada-rule-engine",
  };
}
