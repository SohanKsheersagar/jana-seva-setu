"use client";

import React from "react";
import { Sparkles, Check, Loader2, Bot } from "lucide-react";
import { AIAssistResult, WorkflowStep } from "@/types/application";

interface AIAssistPanelProps {
  step: WorkflowStep;
  loading: boolean;
  result: AIAssistResult | null;
  showEnglish: boolean;
  onRequestAI: () => void;
  onApplySuggestion?: (text: string) => void;
}

const STEP_AI_BUTTON_LABEL: Record<WorkflowStep, { kn: string; en: string }> = {
  1: {
    kn: "AI ದಾಖಲೆ ಹೊಂದಾಣಿಕೆ ಪರಿಶೀಲಿಸಿ",
    en: "Analyze Document Mismatches",
  },
  2: {
    kn: "AI ಮೂಲಕ ಮಹಜರ್ ವರದಿ ಸಿದ್ಧಪಡಿಸಿ",
    en: "Draft Formal Field Mahajar",
  },
  3: {
    kn: "AI ಅರ್ಹತಾ ಮತ್ತು ನಿಯಮ ಪರಿಶೀಲಿಸಿ",
    en: "Check Eligibility & Rules",
  },
  4: {
    kn: "AI ನಾಗರಿಕ SMS ಮತ್ತು ಆದೇಶ ಕರಡು ಪಡೆಯಿರಿ",
    en: "Draft Citizen SMS & Order Note",
  },
};

export default function AIAssistPanel({
  step,
  loading,
  result,
  showEnglish,
  onRequestAI,
  onApplySuggestion,
}: AIAssistPanelProps) {
  const btnLabel = STEP_AI_BUTTON_LABEL[step];

  return (
    <div className="bg-gradient-to-br from-[#F0F7F8] to-[#F9F6EE] border border-[#BFD8DD] rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#0F4C5C] text-white flex items-center justify-center">
            <Bot className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#0F4C5C]">
              AI ಕ್ಷೇತ್ರ ಸಹಾಯಕ (AI Copilot)
            </h4>
            <p className="text-[11px] text-[#5C6670]">
              {showEnglish
                ? "AI assists at this step — final call is always yours"
                : "ಈ ಹಂತದಲ್ಲಿ AI ಸಲಹೆ ನೀಡುತ್ತದೆ — ಅಂತಿಮ ನಿರ್ಧಾರ ನಿಮ್ಮದೇ"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestAI}
          disabled={loading}
          className="h-9 px-3.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          )}
          <span>{loading ? "ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ..." : btnLabel.kn}</span>
        </button>
      </div>

      {showEnglish && (
        <div className="text-[11px] text-[#0F4C5C]/80">
          Action: {btnLabel.en}
        </div>
      )}

      {result && (
        <div className="bg-white rounded-xl border border-[#DCE8EA] p-4 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0F4C5C]">
              {result.titleKn}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
              {result.provider === "gemini" ? "Gemini AI" : "Smart Rule Engine"}
            </span>
          </div>

          <p className="text-xs text-[#334155]">{result.summaryKn}</p>

          {result.highlights.length > 0 && (
            <ul className="space-y-1.5">
              {result.highlights.map((item, idx) => (
                <li
                  key={idx}
                  className="text-xs text-[#1C242B] bg-[#FAF9F6] px-3 py-2 rounded-lg border border-[#EFECE6]"
                >
                  {item}
                </li>
              ))}
            </ul>
          )}

          {result.suggestedText && (
            <div className="bg-[#FAF9F6] rounded-xl p-3 border border-[#E5E0D5] space-y-2">
              <div className="text-[11px] font-semibold text-[#475569]">
                {result.suggestedTextLabelKn || "ಸೂಚಿಸಲಾದ ಪಠ್ಯ:"}
              </div>
              <p className="text-xs text-[#1C242B] leading-relaxed whitespace-pre-line">
                {result.suggestedText}
              </p>
              {onApplySuggestion && (
                <button
                  type="button"
                  onClick={() => onApplySuggestion(result.suggestedText!)}
                  className="h-8 px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>ಈ ಕರಡನ್ನು ಫಾರ್ಮ್‌ಗೆ ಸೇರಿಸಿ (Apply Draft)</span>
                </button>
              )}
            </div>
          )}

          <p className="text-[11px] text-[#64748B] italic">
            ⚖️ {result.confidenceNoteKn}
          </p>
        </div>
      )}
    </div>
  );
}
