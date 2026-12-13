"use client";

import React from "react";
import { Sparkles, Check, Loader2, Bot } from "lucide-react";
import { AIAssistResult, LanguageMode, WorkflowStep } from "@/types/application";

interface AIAssistPanelProps {
  step: WorkflowStep;
  lang: LanguageMode;
  loading: boolean;
  disabled?: boolean;
  disabledHint?: string;
  result: AIAssistResult | null;
  onRequestAI: () => void;
  onApplySuggestion?: (text: string) => void;
}

const STEP_AI_BUTTON_LABEL: Record<WorkflowStep, { kn: string; en: string }> = {
  1: {
    kn: "AI ದಾಖಲೆ ಪರಿಶೀಲನೆ",
    en: "AI Document Check",
  },
  2: {
    kn: "AI ಸ್ಥಳ ವರದಿ ಮತ್ತು ಕ್ರಾಸ್-ಚೆಕ್",
    en: "Generate Kannada Report & Cross-Check",
  },
  3: {
    kn: "AI ನಿರ್ಣಯ ಸಾರಾಂಶ (3 ಅಂಶಗಳು)",
    en: "Generate 3-Bullet Decision Brief",
  },
};

export default function AIAssistPanel({
  step,
  lang,
  loading,
  disabled = false,
  disabledHint,
  result,
  onRequestAI,
  onApplySuggestion,
}: AIAssistPanelProps) {
  const isEn = lang === "en";
  const btnLabel = STEP_AI_BUTTON_LABEL[step];
  const highlights = result
    ? isEn
      ? result.highlightsEn
      : result.highlightsKn
    : [];

  return (
    <div className="bg-gradient-to-br from-[#F0F7F8] to-[#F9F6EE] border border-[#BFD8DD] rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#0F4C5C] text-white flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#0F4C5C]">
              {isEn ? "AI Workflow Copilot" : "AI ಕಾರ್ಯಪ್ರವಾಹ ಸಹಾಯಕ"}
            </h4>
            <p className="text-[11px] text-[#5C6670]">
              {isEn
                ? "Context-aware across all AuditLog steps — officer decides"
                : "ಹಿಂದಿನ ಹಂತಗಳ ಮಾಹಿತಿ ಓದಿ ಸಲಹೆ ನೀಡುತ್ತದೆ — ಅಂತಿಮ ನಿರ್ಧಾರ ನಿಮ್ಮದೇ"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRequestAI}
          disabled={loading || disabled}
          title={disabled ? disabledHint : undefined}
          className="h-9 px-3.5 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          )}
          <span>
            {loading
              ? isEn
                ? "Analyzing..."
                : "ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ..."
              : isEn
              ? btnLabel.en
              : btnLabel.kn}
          </span>
        </button>
      </div>

      {result && (
        <div className="bg-white rounded-xl border border-[#DCE8EA] p-4 space-y-3 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0F4C5C]">
              {isEn ? result.titleEn : result.titleKn}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-medium">
              {result.provider === "gemini"
                ? `Gemini (${result.modelUsed || "Flash"})`
                : "Kannada Rule Fallback"}
            </span>
          </div>

          <p className="text-xs text-[#334155]">
            {isEn ? result.summaryEn : result.summaryKn}
          </p>

          {(result.recommendationLabelKn || result.recommendationLabelEn) && (
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
              <span>
                {isEn
                  ? result.recommendationLabelEn
                  : result.recommendationLabelKn}
              </span>
            </div>
          )}

          {highlights.length > 0 && (
            <ul className="space-y-1.5">
              {highlights.map((item, idx) => (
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
                {isEn
                  ? result.suggestedTextLabelEn
                  : result.suggestedTextLabelKn}
              </div>
              <p className="text-xs text-[#1C242B] leading-relaxed whitespace-pre-line">
                {result.suggestedText}
              </p>
              {onApplySuggestion && (
                <button
                  type="button"
                  onClick={() => onApplySuggestion(result.suggestedText)}
                  className="h-8 px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {isEn
                      ? "Apply Draft to Form"
                      : "ಈ ಕರಡನ್ನು ಫಾರ್ಮ್‌ಗೆ ಸೇರಿಸಿ"}
                  </span>
                </button>
              )}
            </div>
          )}

          <p className="text-[11px] text-[#64748B] italic">
            ⚖️ {isEn ? result.confidenceNoteEn : result.confidenceNoteKn}
          </p>
        </div>
      )}
    </div>
  );
}
