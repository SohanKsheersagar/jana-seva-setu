"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { ApplicationDTO } from "@/types/application";
import { CERTIFICATE_META } from "@/lib/constants";
import { formatCurrencyINR } from "@/lib/localeDisplay";
import { useTranslations } from "@/i18n/I18nProvider";

interface Step3DecisionProps {
  application: ApplicationDTO;
  decisionNotes: string;
  noticeDraft: string;
  pendingDecisionMode: "APPROVED" | "RETURNED" | "REJECTED" | null;
  canAct: boolean;
  saving: boolean;
  aiLoading: boolean;
  isTerminal: boolean;
  validationError: string;
  onDecisionNotesChange: (val: string) => void;
  onNoticeDraftChange: (val: string) => void;
  onValidationError: (msg: string) => void;
  onRequestNotice: (mode: "RETURNED" | "REJECTED") => void;
  onPrepareAction: (decision: "APPROVED" | "RETURNED" | "REJECTED") => void;
  onPatch: (payload: Record<string, unknown>) => void;
}

export default function Step3Decision({
  application,
  decisionNotes,
  noticeDraft,
  pendingDecisionMode,
  canAct,
  saving,
  aiLoading,
  isTerminal,
  validationError,
  onDecisionNotesChange,
  onNoticeDraftChange,
  onValidationError,
  onRequestNotice,
  onPrepareAction,
  onPatch,
}: Step3DecisionProps) {
  const { t } = useTranslations();
  const cert = CERTIFICATE_META[application.certificateType];

  const handleReturnOrReject = (decision: "RETURNED" | "REJECTED") => {
    if (pendingDecisionMode === decision || noticeDraft.trim()) {
      if (!noticeDraft.trim() && !decisionNotes.trim()) {
        onValidationError(
          decision === "RETURNED"
            ? t("step3.errReturnReason")
            : t("step3.errRejectReason")
        );
        return;
      }
      onPatch({
        action: "final_decision",
        decision,
        decisionNotes:
          decisionNotes.trim() ||
          (decision === "RETURNED"
            ? "ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ."
            : "ನಿಯಮಾನುಸಾರ ಅರ್ಹತೆ ಇಲ್ಲದ ಕಾರಣ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ."),
        noticeDraft: noticeDraft.trim(),
      });
    } else {
      onPrepareAction(decision);
    }
  };

  return (
    <>
      <div className="border-b border-[#EFECE6] pb-3">
        <h3 className="text-base font-bold text-[#1C242B]">
          {t("step3.title")}
        </h3>
        <p className="text-xs text-[#64748B] mt-0.5">{t("step3.subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3 text-xs space-y-1">
          <div className="font-bold text-[#0F4C5C]">
            {t("step3.priorStep1")}
          </div>
          <p className="text-[#334155]">
            {application.step1Remarks || t("step3.priorStep1Empty")}
          </p>
          {application.step1MismatchFlag && (
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
              <AlertTriangle className="w-3 h-3" />
              {t("step3.discrepancyFlag")}
            </div>
          )}
        </div>

        <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3 text-xs space-y-1">
          <div className="font-bold text-[#0F4C5C]">
            {t("step3.priorStep2")}
          </div>
          <p className="text-[#334155]">
            {application.step2FieldReport || t("step3.priorStep2Empty")}
          </p>
          {application.step2ObservedIncome && (
            <div className="text-[11px] font-bold text-[#C85A17]">
              {t("step3.observedIncome")}{" "}
              {formatCurrencyINR(application.step2ObservedIncome)}
            </div>
          )}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#334155] mb-1">
          {t("step3.remarksLabel")}
        </label>
        <textarea
          rows={2}
          disabled={!canAct || saving}
          value={decisionNotes}
          onChange={(e) => {
            onDecisionNotesChange(e.target.value);
            if (validationError) onValidationError("");
          }}
          placeholder={t("step3.remarksPlaceholder")}
          className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
        />
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <label className="text-xs font-semibold text-[#334155]">
            {t("step3.noticeLabel")}
          </label>
          {!isTerminal && (
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={!canAct || aiLoading || saving}
                onClick={() => onRequestNotice("RETURNED")}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
              >
                {aiLoading && pendingDecisionMode === "RETURNED" && (
                  <Loader2 className="w-3 h-3 animate-spin" />
                )}
                <span>{t("step3.draftReturnBtn")}</span>
              </button>
              <button
                type="button"
                disabled={!canAct || aiLoading || saving}
                onClick={() => onRequestNotice("REJECTED")}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-red-50 text-red-900 border border-red-200 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
              >
                {aiLoading && pendingDecisionMode === "REJECTED" && (
                  <Loader2 className="w-3 h-3 animate-spin" />
                )}
                <span>{t("step3.draftRejectBtn")}</span>
              </button>
            </div>
          )}
        </div>
        <textarea
          rows={3}
          disabled={!canAct || saving}
          value={noticeDraft}
          onChange={(e) => {
            onNoticeDraftChange(e.target.value);
            if (validationError) onValidationError("");
          }}
          placeholder={t("step3.noticePlaceholder")}
          className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
        />
      </div>

      {validationError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {validationError}
        </div>
      )}

      {!isTerminal ? (
        <div className="space-y-3 pt-2 border-t border-[#EFECE6]">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!canAct || saving || aiLoading}
              onClick={() =>
                onPatch({
                  action: "final_decision",
                  decision: "APPROVED",
                  decisionNotes:
                    decisionNotes.trim() ||
                    "ಹಂತ 1 ಮತ್ತು ಹಂತ 2ರ ವರದಿಗಳ ಆಧಾರದ ಮೇಲೆ ಅನುಮೋದಿಸಲಾಗಿದೆ.",
                  noticeDraft:
                    noticeDraft.trim() ||
                    `ಪ್ರಿಯ ${application.applicantName}, ನಿಮ್ಮ ${cert.kn} ಅರ್ಜಿ (${application.rdNumber}) ಅನುಮೋದನೆಯಾಗಿದೆ.`,
                })
              }
              className="h-11 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>{t("step3.approveBtn")}</span>
            </button>

            <button
              type="button"
              disabled={!canAct || saving || aiLoading}
              onClick={() => handleReturnOrReject("RETURNED")}
              className="h-11 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {saving || (aiLoading && pendingDecisionMode === "RETURNED") ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
              <span>
                {pendingDecisionMode === "RETURNED"
                  ? t("step3.confirmReturnBtn")
                  : t("step3.returnBtn")}
              </span>
            </button>

            <button
              type="button"
              disabled={!canAct || saving || aiLoading}
              onClick={() => handleReturnOrReject("REJECTED")}
              className="h-11 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {saving || (aiLoading && pendingDecisionMode === "REJECTED") ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              <span>
                {pendingDecisionMode === "REJECTED"
                  ? t("step3.confirmRejectBtn")
                  : t("step3.rejectBtn")}
              </span>
            </button>
          </div>

          {pendingDecisionMode && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {t("step3.aiNoticeHint")}
            </p>
          )}
        </div>
      ) : (
        <div
          className={`p-4 rounded-xl border text-xs space-y-1.5 ${
            application.status === "APPROVED"
              ? "bg-emerald-50 border-emerald-300 text-emerald-950"
              : "bg-red-50 border-red-300 text-red-950"
          }`}
        >
          <div className="font-bold">
            {application.status === "APPROVED"
              ? t("step3.approvedBanner", {
                  certNo: application.step3IssuedCertNo || "",
                })
              : t("step3.rejectedBanner")}
          </div>
          <p>{application.step3DecisionNotes}</p>
          {application.step3NoticeDraft && (
            <p className="pt-1 border-t border-black/10 italic">
              {application.step3NoticeDraft}
            </p>
          )}
        </div>
      )}
    </>
  );
}
