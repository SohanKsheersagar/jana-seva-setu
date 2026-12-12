import { AIAssistResult, Application, WorkflowStep } from "@/types/application";
import { CERTIFICATE_LABELS } from "@/data/officers";

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function buildLocalAIResponse(
  app: Application,
  step: WorkflowStep,
  extraInput?: string
): AIAssistResult {
  const certLabel = CERTIFICATE_LABELS[app.certificateType].kn;

  if (step === 1) {
    const mismatches = app.documents.filter((d) => d.status === "mismatch");
    const missing = app.documents.filter((d) => d.status === "missing");
    const pending = app.documents.filter((d) => d.status === "pending");

    const highlights: string[] = [];
    if (mismatches.length > 0) {
      mismatches.forEach((d) =>
        highlights.push(`⚠️ ವ್ಯತ್ಯಾಸ (${d.nameKn}): ${d.extractedSummary}`)
      );
    }
    if (missing.length > 0) {
      missing.forEach((d) =>
        highlights.push(`❌ ಅಸ್ಪಷ್ಟ/ಬಾಕಿ (${d.nameKn}): ${d.extractedSummary}`)
      );
    }
    if (pending.length > 0) {
      highlights.push(
        `🔍 ಇನ್ನೂ ಪರಿಶೀಲಿಸಬೇಕಾದ ದಾಖಲೆಗಳು: ${pending.map((p) => p.nameKn).join(", ")}`
      );
    }
    if (highlights.length === 0) {
      highlights.push("✅ ಎಲ್ಲಾ ಲಗತ್ತಿಸಿದ ದಾಖಲೆಗಳು ಅರ್ಜಿಯ ವಿವರಗಳೊಂದಿಗೆ ಹೊಂದಾಣಿಕೆಯಾಗುತ್ತಿವೆ.");
    }

    const suggestedText =
      mismatches.length > 0 || missing.length > 0
        ? `ದಾಖಲೆ ಪರಿಶೀಲನೆಯಲ್ಲಿ ಕಂಡುಬಂದ ಅಂಶಗಳು: ${[...mismatches, ...missing]
            .map((d) => d.nameKn)
            .join(", ")} ಕುರಿತು ಸ್ಥಳ ಪರಿಶೀಲನೆ ವೇಳೆ ಸ್ಪಷ್ಟೀಕರಣ/ಮೂಲ ದಾಖಲೆ ಪರಿಶೀಲಿಸುವುದು ಅಗತ್ಯವಿದೆ.`
        : `ಅರ್ಜಿದಾರರ ${app.documents.map((d) => d.nameKn).join(", ")} ಪರಿಶೀಲಿಸಲಾಗಿದ್ದು, ಹೆಸರು, ವಿಳಾಸ ಮತ್ತು ಘೋಷಿತ ವಿವರಗಳು ಸರಿಯಾಗಿವೆ.`;

    return {
      titleKn: "AI ದಾಖಲೆ ಹೊಂದಾಣಿಕೆ ವಿಶ್ಲೇಷಣೆ",
      summaryKn: `${app.applicantName} ಅವರ ${certLabel} ಅರ್ಜಿಯ ${app.documents.length} ದಾಖಲೆಗಳನ್ನು ತಾಳೆ ನೋಡಲಾಗಿದೆ.`,
      highlights,
      suggestedText,
      suggestedTextLabelKn: "ಪರಿಶೀಲನಾ ಟಿಪ್ಪಣಿ ಕರಡು",
      confidenceNoteKn:
        "ಸಲಹೆ ಮಾತ್ರ — ದಾಖಲೆಯ ಮೂಲ ಪ್ರತಿಯನ್ನು ಅಧಿಕಾರಿಯೇ ದೃಢೀಕರಿಸಬೇಕು.",
      provider: "local-rules",
    };
  }

  if (step === 2) {
    const rough = (extraInput || app.step2.roughNotes || "").trim();
    const witness = app.step2.witnessName || "ಸ್ಥಳೀಯ ಗ್ರಾಮಸ್ಥರು";
    const visitDate = app.step2.visitDate || "ಇಂದು";

    const draftedMahajar = rough
      ? `ದಿನಾಂಕ ${visitDate}ರಂದು ${app.hobli} ಹೋಬಳಿಯ ${app.village} ಗ್ರಾಮದಲ್ಲಿರುವ ಅರ್ಜಿದಾರರಾದ ಶ್ರೀ/ಶ್ರೀಮತಿ ${app.applicantName} (ತಂದೆ/ಪತಿ: ${app.fatherOrSpouseName}) ಅವರ ನಿವಾಸಕ್ಕೆ ಸ್ಥಳ ಭೇಟಿ ನೀಡಿ ಮಹಜರ್ ನಡೆಸಲಾಯಿತು. ಸ್ಥಳ ಪರಿಶೀಲನೆಯ ವೇಳೆ ಕಂಡುಬಂದ ಅಂಶಗಳು: "${rough}". ಸ್ಥಳೀಯ ಸಾಕ್ಷಿದಾರರಾದ ${witness} ಅವರ ಸಮಕ್ಷಮದಲ್ಲಿ ವಿಚಾರಣೆ ನಡೆಸಲಾಗಿದ್ದು, ಅರ್ಜಿದಾರರ ${certLabel} ಕೋರಿಕೆಯು ವಾಸ್ತವಿಕ ಸ್ಥಿತಿಗೆ ಅನುಗುಣವಾಗಿದೆ ಎಂದು ವರದಿ ಸಲ್ಲಿಸಲಾಗಿದೆ.`
      : `ದಿನಾಂಕ ${visitDate}ರಂದು ${app.village} ಗ್ರಾಮದಲ್ಲಿ ಅರ್ಜಿದಾರರಾದ ${app.applicantName} ಅವರ ಮನೆಗೆ ಭೇಟಿ ನೀಡಿ, ಸಾಕ್ಷಿದಾರರಾದ ${witness} ಅವರ ಸಮ್ಮುಖದಲ್ಲಿ ಸ್ಥಳ ಮಹಜರ್ ನಡೆಸಲಾಯಿತು. ಅರ್ಜಿದಾರರು ಘೋಷಿಸಿರುವ ವಿವರಗಳು (ಆದಾಯ: ${formatINR(app.declaredAnnualIncome)}) ಸ್ಥಳೀಯ ವಿಚಾರಣೆಯಿಂದ ದೃಢಪಟ್ಟಿವೆ.`;

    return {
      titleKn: "AI ಸ್ಥಳ ಮಹಜರ್ ವರದಿ ಸಹಾಯಕ",
      summaryKn:
        "ನಿಮ್ಮ ಕಿರು ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿಯನ್ನು ಔಪಚಾರಿಕ ಕಂದಾಯ ಮಹಜರ್ ವರದಿಯಾಗಿ ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ.",
      highlights: [
        `📍 ಸ್ಥಳ: ${app.village}, ${app.hobli} ಹೋಬಳಿ`,
        `👥 ಸಾಕ್ಷಿದಾರರು: ${witness}`,
        "💡 ಸಲಹೆ: ನೆರೆಹೊರೆಯವರ ಹೇಳಿಕೆ ಮತ್ತು ವಾಸ್ತವಿಕ ಆದಾಯ/ವಾಸದ ಅವಧಿಯನ್ನು ಒಮ್ಮೆ ಖಚಿತಪಡಿಸಿ.",
      ],
      suggestedText: draftedMahajar,
      suggestedTextLabelKn: "ಔಪಚಾರಿಕ ಮಹಜರ್ ವರದಿ ಕರಡು",
      confidenceNoteKn:
        "ನೀವು ಕೆಳಗಿನ 'ಮಹಜರ್ ವರದಿಗೆ ಸೇರಿಸಿ' ಬಟನ್ ಒತ್ತಿ ಬೇಕಾದ ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು.",
      provider: "local-rules",
    };
  }

  if (step === 3) {
    const highlights: string[] = [];
    if (app.certificateType === "income") {
      const withinEws = app.declaredAnnualIncome <= 800000;
      const withinBpl = app.declaredAnnualIncome <= 120000;
      highlights.push(
        `💰 ಘೋಷಿತ ವಾರ್ಷಿಕ ಆದಾಯ: ${formatINR(app.declaredAnnualIncome)} (${
          withinBpl
            ? "BPL / ಅಂತ್ಯೋದಯ ಮಿತಿ ₹1.20 ಲಕ್ಷದ ಒಳಗಿದೆ"
            : withinEws
            ? "EWS / OBC (Non-Creamy Layer) ಮಿತಿ ₹8 ಲಕ್ಷದ ಒಳಗಿದೆ"
            : "₹8 ಲಕ್ಷ ಮಿತಿಗಿಂತ ಹೆಚ್ಚಿದೆ"
        })`
      );
    } else if (app.certificateType === "caste") {
      highlights.push(
        `📜 ವರ್ಗ: ${app.casteCategory || "ನಮೂದಿಸಲಾಗಿದೆ"} — ಶಾಲಾ ಟಿಸಿ ಹಾಗೂ ತಂದೆಯ ದಾಖಲೆ ಆಧಾರಿತ ಪರಿಶೀಲನೆ ಅಗತ್ಯ.`
      );
    } else {
      highlights.push(
        `🏠 ವಾಸಸ್ಥಳ ಅವಧಿ: ${app.yearsOfResidence || "3+"} ವರ್ಷಗಳು — ಕರ್ನಾಟಕ ನಿವಾಸ ನಿಯಮದಂತೆ ಕನಿಷ್ಠ 3 ವರ್ಷ ಪೂರೈಸಿದೆ.`
      );
    }

    if (app.step1.mismatchFlag) {
      highlights.push(
        "⚠️ ಎಚ್ಚರಿಕೆ: ಹಂತ 1ರಲ್ಲಿ ದಾಖಲೆ ವ್ಯತ್ಯಾಸ ಗುರುತಿಸಲಾಗಿತ್ತು — VA ಅವರ ಮಹಜರ್ ಸ್ಪಷ್ಟೀಕರಣವನ್ನು ಗಮನಿಸಿ."
      );
    } else {
      highlights.push("✅ ಹಂತ 1 (ದಾಖಲೆ) ಮತ್ತು ಹಂತ 2 (ಸ್ಥಳ ಮಹಜರ್) ಎರಡೂ ಪೂರ್ಣಗೊಂಡಿವೆ.");
    }

    const suggestedText = app.step1.mismatchFlag
      ? `VA ಅವರ ದಾಖಲೆ ಹಾಗೂ ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿಯನ್ನು ಪರಿಶೀಲಿಸಲಾಗಿದೆ. ಪಡಿತರ ಚೀಟಿ/ದಾಖಲೆ ವ್ಯತ್ಯಾಸದ ಕುರಿತು ಸ್ಪಷ್ಟೀಕರಣ ಪಡೆದು ಮುಂದಿನ ಆದೇಶಕ್ಕೆ ಮಂಡಿಸಲಾಗಿದೆ.`
      : `ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿಗಳ ದಾಖಲೆ ಪರಿಶೀಲನೆ ಹಾಗೂ ಸ್ಥಳ ಮಹಜರ್ ವರದಿಯು ನಿಯಮಾನುಸಾರ ಸರಿಯಾಗಿರುವುದರಿಂದ, ${certLabel} ಮಂಜೂರು ಮಾಡಲು ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ.`;

    return {
      titleKn: "AI ಅರ್ಹತಾ ಮತ್ತು ನಿಯಮ ಪರಿಶೀಲನೆ",
      summaryKn: "ಕರ್ನಾಟಕ ಕಂದಾಯ ಇಲಾಖೆಯ ಮಾನದಂಡಗಳೊಂದಿಗೆ ಅರ್ಜಿಯನ್ನು ತಾಳೆ ನೋಡಲಾಗಿದೆ.",
      highlights,
      suggestedText,
      suggestedTextLabelKn: "ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ಶಿಫಾರಸು ಕರಡು",
      confidenceNoteKn: "ಅಂತಿಮ ಶಿಫಾರಸು ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ವಿವೇಚನೆಗೆ ಒಳಪಟ್ಟಿರುತ್ತದೆ.",
      provider: "local-rules",
    };
  }

  // Step 4: Final Decision & Citizen SMS
  const decisionMode = extraInput || "approved";
  let smsDraft = "";
  let orderNote = "";

  if (decisionMode === "returned") {
    smsDraft = `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${certLabel} ಅರ್ಜಿ (${app.sakalaId}) ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಸ್ಪಷ್ಟ ದಾಖಲೆಗಳನ್ನು ನಿಮ್ಮ ಹತ್ತಿರದ ಗ್ರಾಮ ಒನ್ / ನಾಡಕಚೇರಿಯಲ್ಲಿ ಮರುಸಲ್ಲಿಸಿ.`;
    orderNote = `ದಾಖಲೆಗಳಲ್ಲಿ ಸ್ಪಷ್ಟತೆ ಇಲ್ಲದ ಕಾರಣ ಅರ್ಜಿದಾರರಿಗೆ ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ.`;
  } else if (decisionMode === "rejected") {
    smsDraft = `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${certLabel} ಅರ್ಜಿ (${app.sakalaId}) ದಾಖಲೆ/ಸ್ಥಳ ಪರಿಶೀಲನೆಯ ಆಧಾರದ ಮೇಲೆ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ. ಹೆಚ್ಚಿನ ಮಾಹಿತಿಗೆ ನಾಡಕಚೇರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.`;
    orderNote = `ನಿಯಮಾನುಸಾರ ಅರ್ಹತೆ ಕಂಡುಬರದ ಕಾರಣ ಅರ್ಜಿಯನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ.`;
  } else {
    smsDraft = `ಪ್ರಿಯ ${app.applicantName}, ನಿಮ್ಮ ${certLabel} ಅರ್ಜಿ (${app.sakalaId}) ಅನುಮೋದನೆಯಾಗಿದೆ! ನಿಮ್ಮ ಡಿಜಿಟಲ್ ಸಹಿ ಹೊಂದಿದ ಪ್ರಮಾಣಪತ್ರವನ್ನು ನಾಡಕಚೇರಿ ಪೋರ್ಟಲ್ ಅಥವಾ ಗ್ರಾಮ ಒನ್ ಕೇಂದ್ರದಿಂದ ಪಡೆಯಬಹುದು.`;
    orderNote = `ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿ ಮತ್ತು ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ವರದಿಗಳ ಆಧಾರದ ಮೇಲೆ ${certLabel} ಮಂಜೂರು ಮಾಡಲಾಗಿದೆ.`;
  }

  return {
    titleKn: "AI ಅಂತಿಮ ಆದೇಶ ಮತ್ತು ನಾಗರಿಕ SMS ಕರಡು",
    summaryKn: "ನಾಗರಿಕರಿಗೆ ಕಳುಹಿಸಲು ಸರಳ ಕನ್ನಡ SMS ಹಾಗೂ ಕಡತ ಆದೇಶದ ಕರಡು ಸಿದ್ಧವಾಗಿದೆ.",
    highlights: [
      `📱 ಸ್ವೀಕರಿಸುವವರು: ${app.applicantName} (${app.mobile})`,
      `📄 ಸಕಾಲ ಸಂಖ್ಯೆ: ${app.sakalaId}`,
      "⚖️ ಅಧಿಕಾರಿ ಸ್ವತಃ ಪರಿಶೀಲಿಸಿ ಅನುಮೋದಿಸಿ/ಹಿಂತಿರುಗಿಸಿ/ತಿರಸ್ಕರಿಸಿ ಬಟನ್ ಒತ್ತಬೇಕು.",
    ],
    suggestedText: smsDraft,
    suggestedTextLabelKn: `ನಾಗರಿಕ SMS ಕರಡು (${orderNote.slice(0, 28)}...)`,
    confidenceNoteKn: "ನೀವು SMS ಪಠ್ಯವನ್ನು ತಿದ್ದುಪಡಿ ಮಾಡಿ ಬಳಸಬಹುದು.",
    provider: "local-rules",
  };
}

export async function generateStepAssistance(
  app: Application,
  step: WorkflowStep,
  extraInput?: string
): Promise<AIAssistResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return buildLocalAIResponse(app, step, extraInput);
  }

  try {
    const prompt = `You are an assistant for Karnataka Revenue Department field officers (Village Accountant, Revenue Inspector, Tahsildar) processing Nadakacheri / Sakala certificates in Kannada.
Application:
- Sakala ID: ${app.sakalaId}
- Type: ${CERTIFICATE_LABELS[app.certificateType].kn} (${app.certificateType})
- Applicant: ${app.applicantName}, Village: ${app.village}, Hobli: ${app.hobli}
- Declared Income: ₹${app.declaredAnnualIncome}
- Documents: ${app.documents.map((d) => `${d.nameKn} [${d.status}]: ${d.extractedSummary}`).join(" | ")}
- Step requested: ${step}
- Officer rough input / mode: ${extraInput || "none"}

Respond ONLY in valid JSON with keys:
{
  "titleKn": "short Kannada title",
  "summaryKn": "1 sentence Kannada summary",
  "highlights": ["2-3 concise Kannada bullet strings"],
  "suggestedText": "helpful Kannada draft text for this step",
  "suggestedTextLabelKn": "label in Kannada"
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    if (!res.ok) {
      return buildLocalAIResponse(app, step, extraInput);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return buildLocalAIResponse(app, step, extraInput);
    }
    const parsed = JSON.parse(rawText);
    return {
      titleKn: parsed.titleKn || "AI ಸಹಾಯ",
      summaryKn: parsed.summaryKn || "",
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      suggestedText: parsed.suggestedText || "",
      suggestedTextLabelKn: parsed.suggestedTextLabelKn || "ಕರಡು ಪಠ್ಯ",
      confidenceNoteKn: "AI ಸಲಹೆ ಮಾತ್ರ — ಅಂತಿಮ ನಿರ್ಧಾರ ಅಧಿಕಾರಿಯದ್ದು.",
      provider: "gemini",
    };
  } catch {
    return buildLocalAIResponse(app, step, extraInput);
  }
}
