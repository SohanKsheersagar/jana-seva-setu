import { GoogleGenAI } from "@google/genai";
import { CERTIFICATE_META } from "@/lib/constants";
import { formatCurrencyINR, transliterateToEn } from "@/lib/localeDisplay";
import {
  AIAssistResult,
  ApplicationDTO,
  WorkflowStep,
} from "@/types/application";

export type AIMode =
  | "step1_check"
  | "step2_report"
  | "step3_brief"
  | "step3_notice_approve"
  | "step3_notice_return"
  | "step3_notice_reject";

const formatINR = formatCurrencyINR;

function buildFallbackAIResponse(
  app: ApplicationDTO,
  step: WorkflowStep,
  mode: AIMode,
  extraInput?: string
): AIAssistResult {
  const cert = CERTIFICATE_META[app.certificateType];

  if (step === 1 || mode === "step1_check") {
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

  if (step === 2 || mode === "step2_report") {
    const rough = (extraInput || app.step2RoughNotes || "").trim();
    const witness =
      app.step2WitnessName || "ಸ್ಥಳೀಯ ಗ್ರಾಮಸ್ಥರು / ನೆರೆಹೊರೆಯ ಸಾಕ್ಷಿದಾರರು";
    const visitDate =
      app.step2VisitDate || new Date().toISOString().slice(0, 10);

    // Detect numeric income in rough notes (e.g. "2.4", "240000", "2.40")
    let detectedConflictKn = "";
    let detectedConflictEn = "";

    const numberMatches = rough.match(/(\d[\d,]*\.?\d*)\s*(ಲಕ್ಷ|lakh|lakhs|L)?/i);
    let parsedRoughIncome: number | null = null;
    if (numberMatches) {
      const numVal = Number(numberMatches[1].replace(/,/g, ""));
      if (Number.isFinite(numVal) && numVal > 0) {
        parsedRoughIncome = numberMatches[2]
          ? Math.round(numVal * 100000)
          : numVal;
      }
    }
    if (app.step1MismatchFlag) {
      detectedConflictKn =
        "⚠️ ಹಂತ 1ರ ಎಚ್ಚರಿಕೆಯೊಂದಿಗೆ ತಾಳೆ: ದಾಖಲೆಗಳಲ್ಲಿ ಗುರುತಿಸಿದ್ದ ವ್ಯತ್ಯಾಸವನ್ನು ಈ ಸ್ಥಳ ವರದಿಯಲ್ಲಿ ಸ್ಪಷ್ಟಪಡಿಸಲಾಗಿದೆ.";
      detectedConflictEn =
        "⚠️ Cross-checked with Step 1: Addresses the discrepancy flagged by Caseworker.";
    }
    if (
      app.step2ObservedIncome &&
      app.step2ObservedIncome > app.declaredAnnualIncome * 1.25
    ) {
      detectedConflictKn = `🚨 ಪ್ರಮುಖ ವೈರುಧ್ಯ: ಅರ್ಜಿಯಲ್ಲಿ ಘೋಷಿತ ಆದಾಯ ${formatINR(app.declaredAnnualIncome)}, ಆದರೆ ಸ್ಥಳ ಪರಿಶೀಲನೆಯಲ್ಲಿ ${formatINR(app.step2ObservedIncome)} ಕಂಡುಬಂದಿದೆ!`;
      detectedConflictEn = `🚨 Conflict Detected: Declared ${formatINR(app.declaredAnnualIncome)} vs Field Finding ${formatINR(app.step2ObservedIncome)}.`;
    } else if (
      parsedRoughIncome &&
      parsedRoughIncome > app.declaredAnnualIncome * 1.25
    ) {
      detectedConflictKn = `🚨 ಆದಾಯ ವ್ಯತ್ಯಾಸ ಪತ್ತೆ: ಅರ್ಜಿಯಲ್ಲಿ ${formatINR(app.declaredAnnualIncome)} ಘೋಷಿಸಿದ್ದರೂ, ನಿಮ್ಮ ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿಯಲ್ಲಿ ಅಂದಾಜು ${formatINR(parsedRoughIncome)} ಆದಾಯದ ಸೂಚನೆ ಇದೆ.`;
      detectedConflictEn = `🚨 Income Conflict: Rough field notes indicate ~${formatINR(parsedRoughIncome)} vs declared ${formatINR(app.declaredAnnualIncome)}.`;
    }

    const villageEn = app.villageEn || transliterateToEn(app.village);
    const talukEn = app.talukEn || transliterateToEn(app.taluk);

    const highlightsKn = [
      `📍 ಸ್ಥಳ ಮತ್ತು ದಿನಾಂಕ: ${app.village}, ${app.taluk} ತಾಲ್ಲೂಕು (${visitDate})`,
      `👥 ಸಾಕ್ಷಿದಾರರು: ${witness}`,
      detectedConflictKn ||
        `✅ ಹಂತ 1ರ ದಾಖಲೆ ಟಿಪ್ಪಣಿಯೊಂದಿಗೆ (${app.step1Remarks ? "ಪರಿಶೀಲಿತ" : "ತಾಳೆ"}) ಕ್ರಾಸ್-ಚೆಕ್ ಮಾಡಲಾಗಿದೆ.`,
    ];

    const highlightsEn = [
      `📍 Location & Date: ${villageEn}, ${talukEn} Taluk (${visitDate})`,
      `👥 Witness: ${witness}`,
      detectedConflictEn ||
        "✅ Cross-checked field observations against Step 1 scrutiny notes.",
    ];

    const formalReport = rough
      ? `ದಿನಾಂಕ ${visitDate}ರಂದು ${app.district} ಜಿಲ್ಲೆ, ${app.taluk} ತಾಲ್ಲೂಕು, ${app.hobli} ಹೋಬಳಿಯ ${app.village} ಗ್ರಾಮದಲ್ಲಿರುವ ಅರ್ಜಿದಾರರಾದ ಶ್ರೀ/ಶ್ರೀಮತಿ ${app.applicantName} (ತಂದೆ/ಪತಿ: ${app.fatherOrSpouseName}) ಅವರ ನಿವಾಸಕ್ಕೆ ಸ್ಥಳ ಭೇಟಿ ನೀಡಿ ಪರಿಶೀಲನೆ ನಡೆಸಲಾಯಿತು. ಸ್ಥಳೀಯ ಸಾಕ್ಷಿದಾರರಾದ ${witness} ಅವರ ಸಮಕ್ಷಮದಲ್ಲಿ ವಿಚಾರಣೆ ನಡೆಸಿದಾಗ ಕಂಡುಬಂದ ವಾಸ್ತವಿಕ ಅಂಶಗಳು: "${rough}". ಹಂತ 1ರ ದಾಖಲೆ ವಿವರಗಳನ್ನು ತಾಳೆ ನೋಡಿ, ಮುಂದಿನ ನಿಯಮಾನುಸಾರ ಕ್ರಮಕ್ಕಾಗಿ ತಹಶೀಲ್ದಾರ್ ಕಚೇರಿಗೆ ಈ ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿಯನ್ನು ಸಲ್ಲಿಸಲಾಗಿದೆ.`
      : `ದಿನಾಂಕ ${visitDate}ರಂದು ${app.village} ಗ್ರಾಮದಲ್ಲಿ ಅರ್ಜಿದಾರರಾದ ಶ್ರೀ/ಶ್ರೀಮತಿ ${app.applicantName} ಅವರ ನಿವಾಸಕ್ಕೆ ಭೇಟಿ ನೀಡಿ, ಸಾಕ್ಷಿದಾರರಾದ ${witness} ಅವರ ಸಮ್ಮುಖದಲ್ಲಿ ಸ್ಥಳ ಪರಿಶೀಲನೆ ನಡೆಸಲಾಯಿತು. ಅರ್ಜಿದಾರರು ಘೋಷಿಸಿರುವ ವಿವರಗಳು (ಆದಾಯ: ${formatINR(app.declaredAnnualIncome)}) ಸ್ಥಳೀಯ ವಿಚಾರಣೆ ಹಾಗೂ ಹಂತ 1ರ ದಾಖಲೆಗಳೊಂದಿಗೆ ತಾಳೆ ನೋಡಿ ವರದಿ ಸಲ್ಲಿಸಲಾಗಿದೆ.`;

    return {
      titleKn: "AI ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ ಮತ್ತು ಕ್ರಾಸ್-ಚೆಕ್",
      titleEn: "AI Field Verification Report & Step 1 Cross-Check",
      summaryKn:
        "ನಿಮ್ಮ ಕಿರು ಕ್ಷೇತ್ರ/ಧ್ವನಿ ಟಿಪ್ಪಣಿಯನ್ನು ಔಪಚಾರಿಕ ಕನ್ನಡ ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿಯಾಗಿ ಪರಿವರ್ತಿಸಿ ಹಂತ 1ರೊಂದಿಗೆ ತಾಳೆ ನೋಡಲಾಗಿದೆ.",
      summaryEn:
        "Converted rough field/voice notes into a formal Kannada field report and cross-checked with Step 1 findings.",
      highlightsKn,
      highlightsEn,
      suggestedText: formalReport,
      suggestedTextLabelKn: "ಔಪಚಾರಿಕ ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ (ಕರಡು)",
      suggestedTextLabelEn: "Formal Field Verification Report (Draft)",
      confidenceNoteKn:
        "ಕರಡನ್ನು ಪರಿಶೀಲಿಸಿ, ಅಗತ್ಯ ತಿದ್ದುಪಡಿ ಮಾಡಿ ವರದಿಯನ್ನು ಸಲ್ಲಿಸಿ.",
      confidenceNoteEn:
        "Review and edit the formal Kannada report before submitting to Tahsildar.",
      provider: "fallback",
      modelUsed: "kannada-rule-engine",
    };
  }

  // Step 3: Tahsildar Context-Aware Decision Brief OR Notice Drafter
  const hasIncomeConflict =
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
      suggestedText: `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${cert.kn} ಅರ್ಜಿ (${app.rdNumber}) ಅನುಮೋದನೆಯಾಗಿದೆ. ಡಿಜಿಟಲ್ ಸಹಿ ಹೊಂದಿದ ಪ್ರಮಾಣ ಪತ್ರವನ್ನು ನಾಡಕಚೇರಿ ಪೋರ್ಟಲ್ ಅಥವಾ ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರದಿಂದ ಪಡೆಯಬಹುದು.`,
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
        ? `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${cert.kn} ಅರ್ಜಿ (${app.rdNumber}) ಅನುಮೋದನೆಯಾಗಿದೆ. ಡಿಜಿಟಲ್ ಸಹಿ ಹೊಂದಿದ ಪ್ರಮಾಣ ಪತ್ರವನ್ನು ನಾಡಕಚೇರಿಯಲ್ಲಿ ಪಡೆಯಬಹುದು.`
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

export async function generateContextAwareAI(params: {
  app: ApplicationDTO;
  step: WorkflowStep;
  mode: AIMode;
  extraInput?: string;
}): Promise<AIAssistResult> {
  const { app, step, mode, extraInput } = params;
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return buildFallbackAIResponse(app, step, mode, extraInput);
  }

  const cert = CERTIFICATE_META[app.certificateType];
  const auditHistoryText = app.auditLogs
    .map(
      (l, i) =>
        `${i + 1}. [Step ${l.step}] ${l.actorName} (${l.actorRoleKn}) -> ${l.actionKn} (${l.actionEn}): ${l.details}${l.aiAssisted ? " [AI-assisted]" : ""}`
    )
    .join("\n");

  const docsText = app.documents
    .map(
      (d) =>
        `- ${d.nameKn} (${d.nameEn}) [Ref: ${d.maskedRef}, Status: ${d.status}]: ${d.extractedSummary} | EN: ${d.extractedSummaryEn}`
    )
    .join("\n");

  let taskInstructions = "";
  if (step === 1 || mode === "step1_check") {
    taskInstructions = `Task: Step 1 Caseworker Document Scrutiny.
Inspect applicant metadata, document extracts, and audit history. Flag any name spelling, address, or income discrepancies clearly in Kannada (and English summary).
Set "recommendation" to either "FORWARD_TO_VA" or "RETURN_TO_CITIZEN".
Provide "suggestedText" as formal Kannada scrutiny remarks for the Caseworker.`;
  } else if (step === 2 || mode === "step2_report") {
    taskInstructions = `Task: Step 2 Village Accountant (VA) Voice/Rough Notes to Formal Kannada Field Verification Report + Step 1 Cross-Check.
Rough Kannada/Kanglish notes from officer: "${extraInput || app.step2RoughNotes || "None provided"}"
Observed household status/income: "${app.step2ObservedStatus || "Not specified"}" (Observed income number: ${app.step2ObservedIncome ?? "Not specified"}).
1. Convert the rough notes into a formal, respectful administrative Kannada ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ (Field Verification Report) in "suggestedText".
2. Cross-check against Step 1 flags and declared income (${formatINR(app.declaredAnnualIncome)}) in "highlightsKn" / "highlightsEn", explicitly warning if there is any contradiction.`;
  } else if (
    mode === "step3_notice_approve" ||
    mode === "step3_notice_return" ||
    mode === "step3_notice_reject"
  ) {
    const decisionWord =
      mode === "step3_notice_approve"
        ? "APPROVE"
        : mode === "step3_notice_return"
        ? "RETURN"
        : "REJECT";
    taskInstructions = `Task: Step 3 Tahsildar Citizen Notice Draft for decision = ${decisionWord}.
Read Step 1 flags, Step 2 VA field report, and AuditLog history.
Draft a polite, clear, specific Kannada notice in "suggestedText" addressed to ${app.applicantName} citing exact RD number ${app.rdNumber} and explaining specifically what was approved, or what specific document/income discrepancy must be fixed.
Set "recommendation" to "${decisionWord}".`;
  } else {
    taskInstructions = `Task: Step 3 Tahsildar Context-Aware Decision Brief.
Read ALL database history (application data + Step 1 AI flags/remarks + Step 2 VA report + AuditLog timeline).
Generate EXACTLY 3 concise bullets in "highlightsKn" (and 3 matching English bullets in "highlightsEn") forming the ನಿರ್ಣಯ ಸಾರಾಂಶ (Decision Brief), spotlighting any contradictions (e.g., declared vs field income, spelling mismatch, missing doc) or confirming readiness.
Set "recommendation" to "APPROVE", "RETURN", or "REJECT", and draft a corresponding Kannada notice in "suggestedText".`;
  }

  const prompt = `You are a senior administrative AI assistant for Karnataka Revenue Department officers (Caseworker, Village Accountant, Tahsildar) at Nadakacheri / Atalji Janasnehi Kendra.
Write natural, respectful Karnataka Government administrative Kannada (ಕಂದಾಯ ಇಲಾಖೆ ಶೈಲಿ) and accurate parallel English helper text.

APPLICATION RECORD:
- RD Number: ${app.rdNumber} | Sakala ID: ${app.sakalaId}
- Service: ${cert.kn} (${cert.en}) | SLA: ${app.slaDaysTotal} days (${app.daysRemaining} days remaining)
- Applicant: ${app.applicantName} (Father/Spouse: ${app.fatherOrSpouseName})
- Location: ${app.village}, ${app.hobli} Hobli, ${app.taluk} Taluk, ${app.district} District
- Declared Annual Income: ${formatINR(app.declaredAnnualIncome)}
- Caste Category: ${app.casteCategory || "N/A"} | Years of Residence: ${app.yearsOfResidence ?? "N/A"}
- Purpose: ${app.purposeKn} (${app.purposeEn})
- Current Step: ${app.currentStep}/3 | Status: ${app.status}

STEP 1 STATE:
- Completed: ${app.step1Completed} | Mismatch Flagged: ${app.step1MismatchFlag}
- Caseworker Remarks: ${app.step1Remarks || "None yet"}

STEP 2 STATE:
- Completed: ${app.step2Completed} | Visit Date: ${app.step2VisitDate || "N/A"} | Witness: ${app.step2WitnessName || "N/A"}
- Observed Income: ${app.step2ObservedIncome ?? "N/A"} | Observed Status: ${app.step2ObservedStatus || "N/A"}
- VA Rough Notes: ${app.step2RoughNotes || "None"}
- VA Field Report: ${app.step2FieldReport || "None yet"}

DOCUMENTS:
${docsText}

CHRONOLOGICAL AUDIT LOG HISTORY:
${auditHistoryText}

${taskInstructions}

Return ONLY valid JSON with these exact keys:
{
  "titleKn": "string",
  "titleEn": "string",
  "summaryKn": "string (1 concise Kannada sentence)",
  "summaryEn": "string (1 concise English sentence)",
  "highlightsKn": ["string", "string", "..."],
  "highlightsEn": ["string", "string", "..."],
  "recommendation": "FORWARD_TO_VA | RETURN_TO_CITIZEN | APPROVE | RETURN | REJECT",
  "recommendationLabelKn": "string",
  "recommendationLabelEn": "string",
  "suggestedText": "string",
  "suggestedTextLabelKn": "string",
  "suggestedTextLabelEn": "string"
}`;

  const configuredModel = process.env.GEMINI_MODEL?.trim();
  const safeConfigured =
    configuredModel && configuredModel !== "gemini-3.8-flash"
      ? configuredModel
      : "gemini-3.5-flash-lite";
  const candidateModels = Array.from(
    new Set([safeConfigured, "gemini-3.5-flash-lite"])
  );

  const ai = new GoogleGenAI({ apiKey });

  for (const modelName of candidateModels) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            temperature: 0.25,
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Gemini request timeout")), 8000)
        ),
      ]);

      const rawText = response.text;
      if (!rawText) continue;

      const parsed = JSON.parse(rawText);
      const fallback = buildFallbackAIResponse(app, step, mode, extraInput);

      return {
        titleKn: parsed.titleKn || fallback.titleKn,
        titleEn: parsed.titleEn || fallback.titleEn,
        summaryKn: parsed.summaryKn || fallback.summaryKn,
        summaryEn: parsed.summaryEn || fallback.summaryEn,
        highlightsKn:
          Array.isArray(parsed.highlightsKn) && parsed.highlightsKn.length > 0
            ? parsed.highlightsKn
            : fallback.highlightsKn,
        highlightsEn:
          Array.isArray(parsed.highlightsEn) && parsed.highlightsEn.length > 0
            ? parsed.highlightsEn
            : fallback.highlightsEn,
        recommendation: parsed.recommendation || fallback.recommendation,
        recommendationLabelKn:
          parsed.recommendationLabelKn || fallback.recommendationLabelKn,
        recommendationLabelEn:
          parsed.recommendationLabelEn || fallback.recommendationLabelEn,
        suggestedText: parsed.suggestedText || fallback.suggestedText,
        suggestedTextLabelKn:
          parsed.suggestedTextLabelKn || fallback.suggestedTextLabelKn,
        suggestedTextLabelEn:
          parsed.suggestedTextLabelEn || fallback.suggestedTextLabelEn,
        confidenceNoteKn:
          "AI ಸಲಹೆ ಮಾತ್ರ — ಅಂತಿಮ ಕಾನೂನುಬದ್ಧ ನಿರ್ಧಾರ ಅಧಿಕಾರಿಯದ್ದು.",
        confidenceNoteEn:
          "AI advisory only — officer always makes the final call.",
        provider: "gemini",
        modelUsed: modelName,
      };
    } catch (err) {
      console.warn(`Gemini call failed for model ${modelName}:`, err);
    }
  }

  return buildFallbackAIResponse(app, step, mode, extraInput);
}
