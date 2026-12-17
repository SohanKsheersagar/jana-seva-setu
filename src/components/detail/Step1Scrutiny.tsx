"use client";

import React from "react";
import { FileCheck2, Loader2, RotateCcw, Save, ArrowRight } from "lucide-react";
import { DocumentCheckDTO, DocumentStatus } from "@/types/application";
import { useTranslations } from "@/i18n/I18nProvider";

interface Step1ScrutinyProps {
  docs: DocumentCheckDTO[];
  remarks: string;
  canAct: boolean;
  saving: boolean;
  aiLoading: boolean;
  isTerminal: boolean;
  hasMismatchDocs: boolean;
  validationError: string;
  onDocumentChange: (docId: string, change: { status?: DocumentStatus; officerNote?: string }) => void;
  onRemarksChange: (val: string) => void;
  onValidationError: (msg: string) => void;
  onPatch: (payload: Record<string, unknown>) => void;
}

const DOC_STATUS_OPTIONS = [
  { k: "VERIFIED", labelKey: "step1.docVerified", c: "bg-emerald-600 text-white" },
  { k: "MISMATCH", labelKey: "step1.docMismatch", c: "bg-amber-600 text-white" },
  { k: "MISSING", labelKey: "step1.docUnclear", c: "bg-red-600 text-white" },
] as const;

export default function Step1Scrutiny({
  docs,
  remarks,
  canAct,
  saving,
  aiLoading,
  isTerminal,
  hasMismatchDocs,
  validationError,
  onDocumentChange,
  onRemarksChange,
  onValidationError,
  onPatch,
}: Step1ScrutinyProps) {
  const { isEn, t } = useTranslations();

  return (
    <>
      <div className="border-b border-[#EFECE6] pb-3">
        <h3 className="text-base font-bold text-[#1C242B] flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-[#0F4C5C]" />
          {t("step1.title")}
        </h3>
        <p className="text-xs text-[#64748B] mt-0.5">{t("step1.subtitle")}</p>
      </div>

      <div className="space-y-3">
        {docs.map((doc) => (
          <div
            key={doc.id}
            className="p-3.5 rounded-xl border border-[#E5E0D5] bg-[#FAF9F6] space-y-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-sm font-bold text-[#1C242B]">
                  {isEn ? doc.nameEn : doc.nameKn}
                </span>
                <span className="ml-2 text-[11px] font-mono text-[#64748B] bg-white px-2 py-0.5 rounded border border-[#E5E0D5]">
                  {doc.maskedRef || t("step1.noReference")}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {DOC_STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.k}
                    type="button"
                    disabled={!canAct || saving}
                    onClick={() => onDocumentChange(doc.id, { status: opt.k })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      !canAct
                        ? "opacity-60 cursor-not-allowed "
                        : "cursor-pointer "
                    }${
                      doc.status === opt.k
                        ? `${opt.c} border-transparent`
                        : "bg-white text-[#475569] border-[#D4CFC4] hover:bg-slate-50"
                    }`}
                  >
                    {t(opt.labelKey)}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-[#475569]">
              {isEn ? doc.extractedSummaryEn : doc.extractedSummary}
            </p>
            <label className="block text-xs font-semibold text-[#334155]">
              <span className="block mb-1">{t("step1.officerNote")}</span>
              <textarea rows={2} maxLength={1000} disabled={!canAct || saving} value={doc.officerNote}
                onChange={(event) => onDocumentChange(doc.id, { officerNote: event.target.value })}
                className="w-full p-2 rounded-lg border border-[#D4CFC4] bg-white disabled:opacity-70 text-sm" />
            </label>
          </div>
        ))}
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#334155] mb-1.5">
          {t("step1.remarksLabel")}
        </label>
        <textarea
          rows={3}
          disabled={!canAct || saving}
          value={remarks}
          onChange={(e) => {
            onRemarksChange(e.target.value);
            if (validationError) onValidationError("");
          }}
          placeholder={t("step1.remarksPlaceholder")}
          className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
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
                action: "save_step1",
                documents: docs,
                step1Remarks: remarks,
                step1MismatchFlag: hasMismatchDocs,
              })
            }
            className="h-10 px-3.5 rounded-xl border border-[#0F4C5C] text-[#0F4C5C] hover:bg-[#0F4C5C]/5 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{t("step1.saveDraft")}</span>
          </button>

          <button
            type="button"
            disabled={!canAct || saving || aiLoading}
            onClick={() => {
              if (!remarks.trim()) {
                onValidationError(t("step1.errReturnRemarks"));
                return;
              }
              onPatch({
                action: "return_step1",
                documents: docs,
                step1Remarks: remarks.trim(),
                step1MismatchFlag: true,
              });
            }}
            className="h-10 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCcw className="w-4 h-4" />
            )}
            <span>{t("step1.returnCitizen")}</span>
          </button>

          <button
            type="button"
            disabled={!canAct || saving || aiLoading}
            onClick={() =>
              onPatch({
                action: "forward_to_va",
                documents: docs,
                step1Remarks:
                  remarks.trim() || t("step1.defaultForwardRemark"),
                step1MismatchFlag: hasMismatchDocs,
              })
            }
            className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{t("step1.forwardToVa")}</span>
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
