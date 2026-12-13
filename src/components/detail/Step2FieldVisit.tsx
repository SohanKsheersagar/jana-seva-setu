"use client";

import React from "react";
import { MapPin, Mic, MicOff, Save, ArrowRight, Loader2 } from "lucide-react";
import { useTranslations } from "@/i18n/I18nProvider";
import { useKannadaSpeech } from "./useKannadaSpeech";

interface Step2FieldVisitProps {
  step1Remarks: string;
  visitDate: string;
  locationTag: string;
  witnessName: string;
  observedIncome: string;
  observedStatus: string;
  roughNotes: string;
  fieldReport: string;
  canAct: boolean;
  saving: boolean;
  aiLoading: boolean;
  isTerminal: boolean;
  validationError: string;
  onChange: (field: string, value: string) => void;
  onCaptureGPS: () => void;
  onValidationError: (msg: string) => void;
  onNotify: (msg: string) => void;
  onPatch: (payload: Record<string, unknown>) => void;
}

export default function Step2FieldVisit({
  step1Remarks,
  visitDate,
  locationTag,
  witnessName,
  observedIncome,
  observedStatus,
  roughNotes,
  fieldReport,
  canAct,
  saving,
  aiLoading,
  isTerminal,
  validationError,
  onChange,
  onCaptureGPS,
  onValidationError,
  onNotify,
  onPatch,
}: Step2FieldVisitProps) {
  const { t } = useTranslations();

  const { isListening, speechSupported, speechError, toggleVoiceInput } =
    useKannadaSpeech({
      canAct,
      onTranscript: (spoken) =>
        onChange("roughNotes", roughNotes ? `${roughNotes.trim()} ${spoken}` : spoken),
      onNotify,
    });

  const handleSubmit = () => {
    if (!roughNotes.trim() && !fieldReport.trim()) {
      onValidationError(t("step2.errMissingNotes"));
      return;
    }
    if (
      observedIncome.trim() !== "" &&
      (!Number.isFinite(Number(observedIncome)) || Number(observedIncome) < 0)
    ) {
      onValidationError(t("step2.errNegativeIncome"));
      return;
    }
    onPatch({
      action: "complete_step2",
      step2VisitDate: visitDate,
      step2LocationTag: locationTag,
      step2WitnessName: witnessName.trim() || t("step2.defaultWitness"),
      step2RoughNotes: roughNotes.trim(),
      step2FieldReport: fieldReport.trim() || roughNotes.trim(),
      step2ObservedStatus: observedStatus.trim(),
      step2ObservedIncome: observedIncome,
    });
  };

  return (
    <>
      <div className="border-b border-[#EFECE6] pb-3">
        <h3 className="text-base font-bold text-[#1C242B] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#C85A17]" />
          {t("step2.title")}
        </h3>
        <p className="text-xs text-[#64748B] mt-0.5">{t("step2.subtitle")}</p>
      </div>

      {step1Remarks && (
        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-[#334155]">
          <span className="font-bold text-amber-900">
            {t("step2.step1Note")}{" "}
          </span>
          {step1Remarks}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#334155] mb-1">
            {t("step2.visitDate")}
          </label>
          <input
            type="date"
            disabled={!canAct || saving}
            value={visitDate}
            onChange={(e) => onChange("visitDate", e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#334155] mb-1">
            {t("step2.locationTag")}
          </label>
          <div className="flex gap-1.5">
            <input
              type="text"
              disabled={!canAct || saving}
              value={locationTag}
              onChange={(e) => onChange("locationTag", e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-xs"
            />
            {!isTerminal && (
              <button
                type="button"
                disabled={!canAct || saving}
                onClick={onCaptureGPS}
                className="h-11 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-[#0F4C5C] shrink-0 cursor-pointer"
              >
                {t("step2.gpsBtn")}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[#334155] mb-1">
            {t("step2.witnessLabel")}
          </label>
          <input
            type="text"
            disabled={!canAct || saving}
            placeholder={t("step2.witnessPlaceholder")}
            value={witnessName}
            onChange={(e) => onChange("witnessName", e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#334155] mb-1">
            {t("step2.observedIncomeLabel")}
          </label>
          <input
            type="number"
            min="0"
            disabled={!canAct || saving}
            placeholder={t("step2.observedIncomePlaceholder")}
            value={observedIncome}
            onChange={(e) => {
              onChange("observedIncome", e.target.value);
              if (validationError) onValidationError("");
            }}
            className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#334155] mb-1">
          {t("step2.observedStatusLabel")}
        </label>
        <input
          type="text"
          disabled={!canAct || saving}
          placeholder={t("step2.observedStatusPlaceholder")}
          value={observedStatus}
          onChange={(e) => onChange("observedStatus", e.target.value)}
          className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
        />
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <label className="text-xs font-semibold text-[#334155]">
            {t("step2.roughNotesLabel")}
          </label>
          {!isTerminal && (
            <button
              type="button"
              disabled={!canAct || saving}
              onClick={toggleVoiceInput}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                !canAct
                  ? "opacity-50 cursor-not-allowed bg-slate-100 text-slate-500"
                  : isListening
                  ? "bg-red-600 text-white animate-pulse cursor-pointer"
                  : "bg-[#0F4C5C]/10 text-[#0F4C5C] hover:bg-[#0F4C5C]/20 cursor-pointer"
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-3.5 h-3.5" />
                  <span>{t("step2.stopListening")}</span>
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" />
                  <span>{t("step2.speakKannada")}</span>
                </>
              )}
            </button>
          )}
        </div>

        {(!speechSupported || speechError) && (
          <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mb-2">
            {speechError || t("step2.speechUnavailable")}
          </p>
        )}

        <textarea
          rows={2}
          disabled={!canAct || saving}
          value={roughNotes}
          onChange={(e) => {
            onChange("roughNotes", e.target.value);
            if (validationError) onValidationError("");
          }}
          placeholder={t("step2.roughNotesPlaceholder")}
          className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#334155] mb-1">
          {t("step2.fieldReportLabel")}
        </label>
        <textarea
          rows={4}
          disabled={!canAct || saving}
          value={fieldReport}
          onChange={(e) => {
            onChange("fieldReport", e.target.value);
            if (validationError) onValidationError("");
          }}
          placeholder={t("step2.fieldReportPlaceholder")}
          className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
        />
      </div>

      {validationError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {validationError}
        </div>
      )}

      {!isTerminal && (
        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            type="button"
            disabled={!canAct || saving || aiLoading}
            onClick={() =>
              onPatch({
                action: "save_step2",
                step2VisitDate: visitDate,
                step2LocationTag: locationTag,
                step2WitnessName: witnessName,
                step2RoughNotes: roughNotes,
                step2FieldReport: fieldReport,
                step2ObservedStatus: observedStatus,
                step2ObservedIncome: observedIncome,
              })
            }
            className="h-10 px-4 rounded-xl border border-[#0F4C5C] text-[#0F4C5C] hover:bg-[#0F4C5C]/5 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{t("step2.saveNotes")}</span>
          </button>

          <button
            type="button"
            disabled={!canAct || saving || aiLoading}
            onClick={handleSubmit}
            className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{t("step2.submitReport")}</span>
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
          </button>
        </div>
      )}
    </>
  );
}
