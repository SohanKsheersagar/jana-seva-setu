"use client";

import { useState, type ReactNode } from "react";
import { Mic, MicOff } from "lucide-react";
import { useTranslations } from "@/i18n/I18nProvider";
import { useKannadaSpeech } from "./useKannadaSpeech";

export default function FieldVoiceNotes({
  canAct, disabled, isTerminal, value, onChange, onAppend, onNotify, children,
}: {
  canAct: boolean;
  disabled: boolean;
  isTerminal: boolean;
  value: string;
  onChange: (text: string) => void;
  onAppend: (text: string) => void;
  onNotify: (message: string) => void;
  children: ReactNode;
}) {
  const { t } = useTranslations();
  const [language, setLanguage] = useState<"kn-IN" | "en-IN">("kn-IN");
  const { isListening, speechSupported, speechError, interimText, toggleVoiceInput } =
    useKannadaSpeech({ canAct, language, onTranscript: onAppend, onNotify });

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="field-rough-notes" className="text-xs font-semibold">{t("step2.roughNotesLabel")}</label>
        {!isTerminal && (
          <div className="flex flex-wrap gap-2">
            <select aria-label={t("fieldReport.voiceLanguage")} value={language} disabled={disabled || isListening}
              onChange={(event) => setLanguage(event.target.value === "en-IN" ? "en-IN" : "kn-IN")}
              className="min-h-10 px-2 rounded-lg border border-[#D4CFC4] text-xs">
              <option value="kn-IN">{t("fieldReport.voiceKannada")}</option>
              <option value="en-IN">{t("fieldReport.voiceEnglish")}</option>
            </select>
            <button type="button" disabled={disabled && !isListening} onClick={toggleVoiceInput}
              className={`min-h-10 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 ${isListening ? "bg-red-600 text-white" : "bg-[#0F4C5C]/10 text-[#0F4C5C]"}`}>
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {t(isListening ? "step2.stopListening" : "fieldReport.startVoice")}
            </button>
          </div>
        )}
      </div>
      {!isTerminal && (!speechSupported || speechError) && <p role="status" className="p-2 rounded-lg bg-amber-50 text-xs text-amber-900">{speechError || t("step2.speechUnavailable")}</p>}
      <textarea id="field-rough-notes" rows={3} disabled={disabled} value={value}
        onChange={(event) => onChange(event.target.value)} placeholder={t("step2.roughNotesPlaceholder")}
        className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm" />
      {isListening && <p role="status" className="text-xs text-[#475569]">{interimText || t("fieldReport.listening")}</p>}
      {isListening ? null : children}
    </div>
  );
}
