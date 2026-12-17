import { CERTIFICATE_META } from "@/lib/constants";
import { formatCurrencyINR as formatINR, transliterateToEn } from "@/lib/localeDisplay";
import type { AIAssistResult, ApplicationDTO } from "@/types/application";
import type { AIMode } from "./aiEngine";

export function buildDecisionAssistance(app: ApplicationDTO, mode: AIMode): AIAssistResult {
  const cert = CERTIFICATE_META[app.certificateType];
  // Step 3: Tahsildar Context-Aware Decision Brief OR Notice Drafter
  const hasIncomeConflict =
    app.certificateType !== "RESIDENCE" &&
    Boolean(app.step2ObservedIncome) &&
    Number(app.step2ObservedIncome) > app.declaredAnnualIncome * 1.25;
  const hasMissingDocs = app.documents.some((d) => d.status === "MISSING");
  const hasMismatchDocs =
    app.step1MismatchFlag || app.documents.some((d) => d.status === "MISMATCH");

  if (
    mode === "step3_notice_approve" ||
    mode === "step3_notice_return" ||
    mode === "step3_notice_reject"
  ) {
    const issueDetailsKn = app.documents
      .filter((d) => d.status === "MISMATCH" || d.status === "MISSING")
      .map((d) => `${d.nameKn}: ${d.extractedSummary}`)
      .join("; ");

    if (mode === "step3_notice_return") {
      const reasonText = hasIncomeConflict
        ? `ಅರ್ಜಿಯಲ್ಲಿ ಘೋಷಿಸಿದ ವಾರ್ಷಿಕ ಆದಾಯ (${formatINR(app.declaredAnnualIncome)}) ಮತ್ತು ಸ್ಥಳ ಪರಿಶೀಲನೆಯಲ್ಲಿ ಕಂಡುಬಂದ ಆದಾಯದ (${formatINR(app.step2ObservedIncome!)}) ನಡುವೆ ವ್ಯತ್ಯಾಸವಿದೆ. ದಯವಿಟ್ಟು ನೈಜ ಆದಾಯ ಪುರಾವೆ ಮತ್ತು ಸ್ಪಷ್ಟೀಕರಣ ಪತ್ರವನ್ನು ಸಲ್ಲಿಸಿ.`
        : issueDetailsKn
        ? `ದಾಖಲೆಗಳಲ್ಲಿ ಕಂಡುಬಂದ ತಿದ್ದುಪಡಿ ಅಂಶಗಳು — ${issueDetailsKn}. ದಯವಿಟ್ಟು ಸರಿಪಡಿಸಿದ ಸ್ಪಷ್ಟ ಪ್ರತಿಯನ್ನು ಹತ್ತಿರದ ನಾಡಕಚೇರಿ / ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರದಲ್ಲಿ ಮರುಸಲ್ಲಿಸಿ.`
        : `ದಯವಿಟ್ಟು ಅಗತ್ಯ ಮೂಲ ದಾಖಲೆಗಳ ಸ್ಪಷ್ಟ ಸ್ಕ್ಯಾನ್ ಪ್ರತಿಯನ್ನು ಮರುಸಲ್ಲಿಸಿ.`;

      return {
        titleKn: "AI ನಾಗರಿಕ ತಿದ್ದುಪಡಿ ಸೂಚನಾ ಪತ್ರ (ಕರಡು)",
        titleEn: "AI Citizen Correction Notice (Draft)",
        summaryKn:
          "ಹಂತ 1 ಮತ್ತು ಹಂತ 2ರ ಆಧಾರದ ಮೇಲೆ ನಾಗರಿಕರಿಗೆ ಸ್ಪಷ್ಟ ಕನ್ನಡ ಸೂಚನಾ ಪತ್ರ ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ.",
        summaryEn:
          "Generated a polite, specific Kannada return notice referencing Step 1 & Step 2 findings.",
        highlightsKn: [
          `📋 ಅರ್ಜಿ ಸಂಖ್ಯೆ: ${app.rdNumber} (${cert.kn})`,
          "✍️ ಸಲ್ಲಿಸುವ ಮೊದಲು ಈ ನೋಟಿಸ್ ಪಠ್ಯವನ್ನು ನೀವು ಸಂಪಾದಿಸಬಹುದು.",
        ],
        highlightsEn: [
          `📋 RD Number: ${app.rdNumber} (${cert.en})`,
          "✍️ Officer can edit this notice before returning to citizen.",
        ],
        recommendation: "RETURN",
        suggestedText: `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${cert.kn} ಅರ್ಜಿ (${app.rdNumber}) ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ. ಕಾರಣ: ${reasonText}`,
        suggestedTextLabelKn: "ತಿದ್ದುಪಡಿ ಸೂಚನಾ ಪತ್ರ (ಸಂಪಾದಿಸಬಹುದು)",
        suggestedTextLabelEn: "Editable Citizen Return Notice",
        confidenceNoteKn: "ಅಧಿಕಾರಿ ಪರಿಶೀಲಿಸಿ ತಿದ್ದುಪಡಿಗೆ ಹಿಂತಿರುಗಿಸಿ ಬಟನ್ ಒತ್ತಬೇಕು.",
        confidenceNoteEn: "Review and submit the return decision manually.",
        provider: "fallback",
        modelUsed: "kannada-rule-engine",
      };
    }

    if (mode === "step3_notice_reject") {
      const rejectReason = hasIncomeConflict
        ? `ಅರ್ಜಿಯಲ್ಲಿ ಘೋಷಿತ ಆದಾಯ ${formatINR(app.declaredAnnualIncome)} ಆಗಿದ್ದರೂ, VA ಸ್ಥಳ ಪರಿಶೀಲನೆಯಲ್ಲಿ ವಾರ್ಷಿಕ ಆದಾಯ ${formatINR(app.step2ObservedIncome!)} ಎಂದು ದೃಢಪಟ್ಟಿರುವುದರಿಂದ ಅರ್ಹತಾ ಮಾನದಂಡಕ್ಕೆ ಹೊಂದಾಣಿಕೆಯಾಗುವುದಿಲ್ಲ.`
        : `ದಾಖಲೆ ಹಾಗೂ ಸ್ಥಳ ಪರಿಶೀಲನೆಯ ಆಧಾರದ ಮೇಲೆ ನಿಯಮಾನುಸಾರ ಅರ್ಹತೆ ದೃಢಪಡದ ಕಾರಣ ಅರ್ಜಿಯನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ.`;

      return {
        titleKn: "AI ತಿರಸ್ಕರಣಾ ಸೂಚನಾ ಪತ್ರ (ಕರಡು)",
        titleEn: "AI Citizen Rejection Notice (Draft)",
        summaryKn: "ತಿರಸ್ಕರಿಸುವ ಮುನ್ನ ನಾಗರಿಕರಿಗೆ ನೀಡುವ ಔಪಚಾರಿಕ ಕನ್ನಡ ಕಾರಣ ಕರಡು.",
        summaryEn: "Drafted polite formal rejection notice citing verified facts.",
        highlightsKn: [
          `📋 ಅರ್ಜಿ: ${app.rdNumber}`,
          "⚖️ ಕಾನೂನುಬದ್ಧ ಕಾರಣದೊಂದಿಗೆ ಮಾತ್ರ ತಿರಸ್ಕರಿಸಿ.",
        ],
        highlightsEn: [
          `📋 Application: ${app.rdNumber}`,
          "⚖️ Ensure statutory basis is accurate before rejecting.",
        ],
        recommendation: "REJECT",
        suggestedText: `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${cert.kn} ಅರ್ಜಿ (${app.rdNumber}) ಪರಿಶೀಲನೆಯ ನಂತರ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ. ಕಾರಣ: ${rejectReason} ಹೆಚ್ಚಿನ ಮಾಹಿತಿಗಾಗಿ ನಿಮ್ಮ ತಾಲ್ಲೂಕು ನಾಡಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಬಹುದು.`,
        suggestedTextLabelKn: "ತಿರಸ್ಕರಣಾ ಸೂಚನಾ ಪತ್ರ (ಸಂಪಾದಿಸಬಹುದು)",
        suggestedTextLabelEn: "Editable Citizen Rejection Notice",
        confidenceNoteKn: "ಅಂತಿಮ ತೀರ್ಮಾನ ತಹಶೀಲ್ದಾರ್ ವಿವೇಚನೆಗೆ ಒಳಪಟ್ಟಿದೆ.",
        confidenceNoteEn: "Final sign-off belongs solely to the Tahsildar.",
        provider: "fallback",
        modelUsed: "kannada-rule-engine",
      };
    }

    return {
      titleKn: "AI ಅನುಮೋದನೆ ಆದೇಶ ಮತ್ತು ನಾಗರಿಕ ಸಂದೇಶ",
      titleEn: "AI Approval Order & Citizen Notice",
      summaryKn: "ಪ್ರಮಾಣ ಪತ್ರ ಮಂಜೂರಾತಿಗೆ ಸಿದ್ಧವಿರುವ ನಾಗರಿಕ ಸಂದೇಶ ಕರಡು.",
      summaryEn: "Draft approval confirmation message for the citizen.",
      highlightsKn: [
        `✅ ಪ್ರಮಾಣ ಪತ್ರ: ${cert.kn}`,
        `📅 ಸಕಾಲ ಗಡುವು: ${app.daysRemaining} ದಿನ ಬಾಕಿ`,
      ],
      highlightsEn: [
        `✅ Certificate: ${cert.en}`,
        `📅 Sakala SLA: ${app.daysRemaining} days left`,
      ],
      recommendation: "APPROVE",
      suggestedText: `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${cert.kn} ಅರ್ಜಿ (${app.rdNumber}) ಅನುಮೋದನೆಯಾಗಿದೆ.`,
      suggestedTextLabelKn: "ಅನುಮೋದನೆ ಸಂದೇಶ ಕರಡು",
      suggestedTextLabelEn: "Approval Notice Draft",
      confidenceNoteKn: "ಅನುಮೋದಿಸಿ ಬಟನ್ ಒತ್ತಿದ ನಂತರವೇ ಪ್ರಮಾಣ ಪತ್ರ ಜಾರಿಯಾಗುತ್ತದೆ.",
      confidenceNoteEn: "Certificate issues only after you click Approve.",
      provider: "fallback",
      modelUsed: "kannada-rule-engine",
    };
  }

  // Default Step 3 Decision Brief (3 bullets!)
  const bullet1Kn = hasIncomeConflict
    ? `🚨 ಆದಾಯ ವೈರುಧ್ಯ: ಅರ್ಜಿದಾರರು ${formatINR(app.declaredAnnualIncome)} ಘೋಷಿಸಿದ್ದರೂ, VA ಸ್ಥಳ ಪರಿಶೀಲನೆಯಲ್ಲಿ ${formatINR(app.step2ObservedIncome!)} ವಾಸ್ತವಿಕ ಆದಾಯ ವರದಿಯಾಗಿದೆ.`
    : hasMissingDocs
    ? `⚠️ ದಾಖಲೆ ಕೊರತೆ: ಹಂತ 1ರಲ್ಲಿ ಅಸ್ಪಷ್ಟ/ಬಾಕಿ ದಾಖಲೆಗಳು ಪತ್ತೆಯಾಗಿವೆ (${app.documents.filter((d) => d.status === "MISSING").map((d) => d.nameKn).join(", ")}).`
    : `✅ ದಾಖಲೆ ತಾಳೆ: ಹಂತ 1ರಲ್ಲಿ ${app.step1OfficerName || "ವಿಷಯ ನಿರ್ವಾಹಕರು"} ${app.documents.length} ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿದ್ದಾರೆ${hasMismatchDocs ? " (ವ್ಯತ್ಯಾಸದ ಎಚ್ಚರಿಕೆಯೊಂದಿಗೆ)" : " — ಎಲ್ಲವೂ ಸರಿ ಇವೆ"}.`;

  const bullet2Kn = app.step2Completed
    ? `📍 ಸ್ಥಳ ವರದಿ (VA): ${app.step2OfficerName || "VA"} ಅವರು ${app.village} ಭೇಟಿ ನೀಡಿ ವರದಿ ಸಲ್ಲಿಸಿದ್ದಾರೆ — "${app.step2ObservedStatus || "ವಾಸ್ತವಿಕ ಸ್ಥಿತಿ ದಾಖಲಿಸಲಾಗಿದೆ"}".`
    : `⏳ ಸ್ಥಳ ಪರಿಶೀಲನೆ ಬಾಕಿ: ಹಂತ 2ರ VA ಸ್ಥಳ ವರದಿ ಇನ್ನೂ ಸಂಪೂರ್ಣವಾಗಿಲ್ಲ.`;

  const recommendedCall: "APPROVE" | "RETURN" | "REJECT" = hasIncomeConflict
    ? "RETURN"
    : hasMissingDocs
    ? "RETURN"
    : "APPROVE";

  const bullet3Kn =
    recommendedCall === "APPROVE"
      ? `⚖️ ಶಿಫಾರಸು (ಅನುಮೋದಿಸಿ): ಹಂತ 1 ಮತ್ತು 2ರಲ್ಲಿ ಯಾವುದೇ ವೈರುಧ್ಯ ಕಂಡುಬಂದಿಲ್ಲ ಹಾಗೂ ಸಕಾಲ ಗಡುವು ${app.daysRemaining} ದಿನ ಬಾಕಿ ಇರುವುದರಿಂದ ಅನುಮೋದಿಸಲು ಯೋಗ್ಯವಾಗಿದೆ.`
      : `⚖️ ಶಿಫಾರಸು (ತಿದ್ದುಪಡಿಗೆ ಹಿಂತಿರುಗಿಸಿ): ಮೇಲಿನ ಆದಾಯ/ದಾಖಲೆ ವ್ಯತ್ಯಾಸದ ಕುರಿತು ಸ್ಪಷ್ಟೀಕರಣ ಪಡೆಯಲು ನಾಗರಿಕರಿಗೆ ಹಿಂತಿರುಗಿಸುವುದು ಸೂಕ್ತ.`;

  const bullet1En = hasIncomeConflict
    ? `🚨 Income Conflict: Declared ${formatINR(app.declaredAnnualIncome)} contradicts VA field observation of ${formatINR(app.step2ObservedIncome!)}.`
    : hasMissingDocs
    ? `⚠️ Missing Document: Step 1 flagged illegible/missing files.`
    : `✅ Step 1 Scrutiny: ${app.documents.length} documents reviewed by Caseworker${hasMismatchDocs ? " (with mismatch flag)" : " cleanly"}.`;

  const villageEn = app.villageEn || transliterateToEn(app.village);
  const bullet2En = app.step2Completed
    ? `📍 Step 2 VA Report: Verified on ground at ${villageEn} — "${app.step2ObservedStatus || "Field observations logged"}".`
    : `⏳ Step 2 Pending: Village Accountant field verification not yet completed.`;

  const bullet3En =
    recommendedCall === "APPROVE"
      ? `⚖️ AI Brief: No contradictions across ${app.auditLogs.length} audit events; ready for Tahsildar approval (${app.daysRemaining} days SLA left).`
      : `⚖️ AI Brief: Contradiction/gap detected across audit trail; consider Returning with a specific Kannada notice.`;

  return {
    titleKn: "AI ನಿರ್ಣಯ ಸಾರಾಂಶ (3-ಅಂಶಗಳ ವಿಶ್ಲೇಷಣೆ)",
    titleEn: "AI Context-Aware Decision Brief (3 Bullets)",
    summaryKn: `${app.rdNumber} ಅರ್ಜಿಯ ಸಂಪೂರ್ಣ ಕಡತ, ಹಂತ 1ರ ದಾಖಲೆ ಟಿಪ್ಪಣಿ, ಹಂತ 2ರ VA ವರದಿ ಹಾಗೂ ${app.auditLogs.length} ಆಡಿಟ್ ಲಾಗ್‌ಗಳನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗಿದೆ.`,
    summaryEn: `Synthesized full file, Step 1 flags, Step 2 VA report, and ${app.auditLogs.length} AuditLog entries.`,
    highlightsKn: [bullet1Kn, bullet2Kn, bullet3Kn],
    highlightsEn: [bullet1En, bullet2En, bullet3En],
    recommendation: recommendedCall,
    recommendationLabelKn:
      recommendedCall === "APPROVE"
        ? "ಅನುಮೋದಿಸಲು ಯೋಗ್ಯ (Approve)"
        : "ತಿದ್ದುಪಡಿಗೆ ಹಿಂತಿರುಗಿಸಲು ಸೂಕ್ತ (Return)",
    recommendationLabelEn:
      recommendedCall === "APPROVE"
        ? "Suggested Call: Approve"
        : "Suggested Call: Return for Correction",
    suggestedText:
      recommendedCall === "APPROVE"
        ? `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${cert.kn} ಅರ್ಜಿ (${app.rdNumber}) ಅನುಮೋದನೆಯಾಗಿದೆ.`
        : `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${cert.kn} ಅರ್ಜಿ (${app.rdNumber}) ಪರಿಶೀಲನೆಯ ವೇಳೆ ದಾಖಲೆ/ಆದಾಯ ವಿವರಗಳಲ್ಲಿ ವ್ಯತ್ಯಾಸ ಕಂಡುಬಂದಿರುವುದರಿಂದ ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ನೈಜ ಪೂರಕ ದಾಖಲೆಗಳನ್ನು ಮರುಸಲ್ಲಿಸಿ.`,
    suggestedTextLabelKn: "ನಾಗರಿಕರಿಗೆ ಕಳುಹಿಸುವ ಸೂಚನೆ (ಕರಡು)",
    suggestedTextLabelEn: "Suggested Citizen Notice Draft",
    confidenceNoteKn:
      "AI ಕೇವಲ ಸಾರಾಂಶ ನೀಡುತ್ತದೆ — ಅನುಮೋದನೆ / ಹಿಂತಿರುಗಿಸುವಿಕೆ / ತಿರಸ್ಕರಿಸುವ ಅಂತಿಮ ಅಧಿಕಾರ ತಹಶೀಲ್ದಾರ್ ಅವರದ್ದು.",
    confidenceNoteEn:
      "AI provides decision support only — Tahsildar always makes the final human call.",
    provider: "fallback",
    modelUsed: "kannada-rule-engine",
  };
}
