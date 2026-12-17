"use client";

import { MapPin, Save, ArrowRight, Loader2, Sparkles } from "lucide-react";
import type { CertificateType } from "@/types/application";
import { FIELD_REPORT_FIELDS, cleanServiceFields, normalizeDigits } from "@/lib/fieldReport";
import { useTranslations } from "@/i18n/I18nProvider";
import FieldVoiceNotes from "./FieldVoiceNotes";

export interface FieldVisitValues {
  visitDate: string;
  locationTag: string;
  witnessName: string;
  observedIncome: string;
  observedStatus: string;
  roughNotes: string;
  fieldReport: string;
  serviceFields: Record<string, string>;
}

interface Step2FieldVisitProps {
  certificateType: CertificateType;
  step1Remarks: string;
  values: FieldVisitValues;
  canAct: boolean;
  saving: boolean;
  aiLoading: boolean;
  isTerminal: boolean;
  validationError: string;
  onChange: (key: Exclude<keyof FieldVisitValues, "serviceFields">, value: string) => void;
  onChangeService: (key: string, value: string) => void;
  onAppendTranscript: (text: string) => void;
  onFormat: () => void;
  onCaptureGPS: () => void;
  onValidationError: (msg: string) => void;
  onNotify: (msg: string) => void;
  onPatch: (payload: Record<string, unknown>) => void;
}

const inputClass = "w-full min-h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm";
const buttonClass = "min-h-10 px-3 rounded-xl bg-[#0F4C5C] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5";

export default function Step2FieldVisit({
  certificateType, step1Remarks, values, canAct, saving, aiLoading, isTerminal, validationError,
  onChange, onChangeService, onAppendTranscript, onFormat, onCaptureGPS, onValidationError, onNotify, onPatch,
}: Step2FieldVisitProps) {
  const { t } = useTranslations();
  const disabled = !canAct || saving || aiLoading;
  const residence = certificateType === "RESIDENCE";
  const canFormat = Boolean(values.roughNotes.trim() || values.witnessName.trim() || values.observedStatus.trim() ||
    values.observedIncome.trim() || Object.values(values.serviceFields).some((value) => value.trim()));

  function submit(action: "complete_step2" | "save_step2") {
    if (action === "complete_step2" && !values.roughNotes.trim() && !values.fieldReport.trim()) {
      onValidationError(t("step2.errMissingNotes"));
      return;
    }
    const income = Number(normalizeDigits(values.observedIncome));
    if (!residence && values.observedIncome.trim() && (!Number.isInteger(income) || income < 0 || income > 2147483647)) {
      onValidationError(t("step2.errNegativeIncome"));
      return;
    }
    const serviceFields = cleanServiceFields(certificateType, values.serviceFields);
    if (values.serviceFields.yearsAtAddress?.trim() && residence && !serviceFields.yearsAtAddress) {
      onValidationError(t("fieldReport.invalidYears"));
      return;
    }
    onPatch({
      action,
      step2VisitDate: values.visitDate,
      step2LocationTag: values.locationTag.trim(),
      step2WitnessName: values.witnessName.trim(),
      step2RoughNotes: values.roughNotes.trim(),
      step2FieldReport: values.fieldReport.trim(),
      step2ObservedStatus: values.observedStatus.trim(),
      step2ObservedIncome: residence || !values.observedIncome.trim() ? null : income,
      step2ServiceFields: serviceFields,
    });
  }

  return (
    <>
      <div className="border-b border-[#EFECE6] pb-3">
        <h3 className="text-base font-bold text-[#1C242B] flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#C85A17]" />
          {t("step2.title")}
        </h3>
        <p className="text-xs text-[#64748B] mt-0.5">{t("step2.subtitle")}</p>
      </div>
      {step1Remarks && <p className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs"><strong>{t("step2.step1Note")}</strong> {step1Remarks}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FieldInput label={t("step2.visitDate")} type="date" disabled={disabled} value={values.visitDate} onChange={(e) => onChange("visitDate", e.target.value)} />
        <div className="flex items-end gap-1.5">
          <FieldInput label={t("step2.locationTag")} disabled={disabled} value={values.locationTag} onChange={(e) => onChange("locationTag", e.target.value)} />
          {!isTerminal && <button type="button" disabled={disabled} onClick={onCaptureGPS} className="min-h-10 px-3 rounded-xl bg-slate-100 disabled:opacity-50 text-xs font-semibold shrink-0">{t("step2.gpsBtn")}</button>}
        </div>
        <FieldInput label={t("step2.witnessLabel")} disabled={disabled} value={values.witnessName} onChange={(e) => onChange("witnessName", e.target.value)} />
        {!residence && <FieldInput label={t("step2.observedIncomeLabel")} type="number" min={0} max={2147483647} disabled={disabled} value={values.observedIncome} onChange={(e) => onChange("observedIncome", e.target.value)} />}
        <FieldInput label={t("step2.observedStatusLabel")} disabled={disabled} value={values.observedStatus} onChange={(e) => onChange("observedStatus", e.target.value)} />
        {FIELD_REPORT_FIELDS[certificateType].map((key) => (
          <FieldInput key={key} label={t(`fieldReport.${key}`)} inputMode={key === "yearsAtAddress" ? "numeric" : undefined} disabled={disabled} value={values.serviceFields[key] ?? ""} onChange={(e) => onChangeService(key, e.target.value)} />
        ))}
      </div>

      <FieldVoiceNotes disabled={disabled} canAct={canAct} isTerminal={isTerminal} value={values.roughNotes}
        onChange={(value) => onChange("roughNotes", value)} onAppend={onAppendTranscript} onNotify={onNotify}>
        {!isTerminal && <button type="button" disabled={disabled || !canFormat} onClick={onFormat} className={buttonClass}>
          {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {t("fieldReport.format", { service: t(`certificates.${certificateType}`) })}
        </button>}
      </FieldVoiceNotes>

      <label className="block text-xs font-semibold text-[#334155]">
        <span className="block mb-1">{t("step2.fieldReportLabel")}</span>
        <textarea rows={6} disabled={disabled} value={values.fieldReport}
          onChange={(e) => onChange("fieldReport", e.target.value)} placeholder={t("step2.fieldReportPlaceholder")} className={`${inputClass} p-3`} />
      </label>
      {validationError && <p role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{validationError}</p>}
      {!isTerminal && (
        <div className="flex flex-wrap gap-2.5 pt-2">
          <button type="button" disabled={disabled} onClick={() => submit("save_step2")} className={`${buttonClass} !bg-slate-100 !text-[#0F4C5C]`}>
            <Save className="w-4 h-4" />{t("step2.saveNotes")}
          </button>
          <button type="button" disabled={disabled} onClick={() => submit("complete_step2")} className={buttonClass}>
            {t("step2.submitReport")}{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
          </button>
        </div>
      )}
    </>
  );
}

function FieldInput({ label, ...props }: { label: string } & React.ComponentProps<"input">) {
  return <label className="block w-full text-xs font-semibold text-[#334155]">
    <span className="block mb-1">{label}</span>
    <input {...props} maxLength={500} className={inputClass} />
  </label>;
}
