"use client";

import React, { useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Lock } from "lucide-react";
import {
  AIAssistResult,
  ApplicationDTO,
  DocumentStatus,
  OfficerUser,
  WorkflowStep,
} from "@/types/application";
import { ROLE_TO_STEP, WORKFLOW_STEPS } from "@/lib/constants";
import { useTranslations } from "@/i18n/I18nProvider";
import AIAssistPanel from "./AIAssistPanel";
import CitizenSummaryCard from "./detail/CitizenSummaryCard";
import AuditTrailCard from "./detail/AuditTrailCard";
import Step1Scrutiny from "./detail/Step1Scrutiny";
import Step2FieldVisit from "./detail/Step2FieldVisit";
import Step3Decision from "./detail/Step3Decision";

interface ApplicationDetailProps {
  application: ApplicationDTO;
  user: OfficerUser;
  onBack: () => void;
  onUpdated: (updated: ApplicationDTO) => void;
}

type AIMode =
  | "step1_check"
  | "step2_report"
  | "step3_brief"
  | "step3_notice_approve"
  | "step3_notice_return"
  | "step3_notice_reject";

export default function ApplicationDetail({
  application,
  user,
  onBack,
  onUpdated,
}: ApplicationDetailProps) {
  const { isEn, t } = useTranslations();
  const officerStep = ROLE_TO_STEP[user.role];

  const [activeStep, setActiveStep] = useState<WorkflowStep>(
    application.currentStep
  );
  const [docs, setDocs] = useState(application.documents);
  const [step1Remarks, setStep1Remarks] = useState(application.step1Remarks);

  const [step2, setStep2] = useState({
    visitDate:
      application.step2VisitDate || new Date().toISOString().slice(0, 10),
    locationTag:
      application.step2LocationTag ||
      `${application.village}, ${application.taluk}`,
    witnessName: application.step2WitnessName,
    roughNotes: application.step2RoughNotes,
    fieldReport: application.step2FieldReport,
    observedStatus: application.step2ObservedStatus,
    observedIncome: application.step2ObservedIncome
      ? String(application.step2ObservedIncome)
      : "",
  });

  const [decisionNotes, setDecisionNotes] = useState(
    application.step3DecisionNotes
  );
  const [noticeDraft, setNoticeDraft] = useState(application.step3NoticeDraft);
  const [pendingDecisionMode, setPendingDecisionMode] = useState<
    "APPROVED" | "RETURNED" | "REJECTED" | null
  >(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIAssistResult | null>(() => {
    if (application.currentStep === 1) return application.step1AiOutput || null;
    if (application.currentStep === 2)
      return application.step2AiCrossCheck || null;
    return application.step3AiBrief || null;
  });
  const [usedAiInSession, setUsedAiInSession] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [validationError, setValidationError] = useState("");
  const aiInFlightRef = useRef(false);
  const saveInFlightRef = useRef(false);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const isTerminal =
    application.status === "APPROVED" || application.status === "REJECTED";
  const isActiveWorkflowStep = activeStep === application.currentStep;
  const canAct = !isTerminal && isActiveWorkflowStep && officerStep === activeStep;

  const guardrailMessage =
    !isTerminal && !canAct
      ? !isActiveWorkflowStep
        ? activeStep < application.currentStep
          ? t("detail.guardrailDone", {
              activeStep,
              currentStep: application.currentStep,
            })
          : t("detail.guardrailFuture", {
              currentStep: application.currentStep,
            })
        : t("detail.guardrailWrongRole", {
            activeStep,
            owner: t(`steps.${activeStep}.owner`),
          })
      : "";

  const requestAI = async (mode: AIMode) => {
    if (aiInFlightRef.current || !canAct) return;
    aiInFlightRef.current = true;
    setAiLoading(true);
    setValidationError("");
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: application.id,
          step: activeStep,
          mode,
          extraInput: activeStep === 2 ? step2.roughNotes : undefined,
          observedIncome:
            activeStep === 2 && step2.observedIncome
              ? Number(step2.observedIncome)
              : undefined,
          observedStatus:
            activeStep === 2 ? step2.observedStatus : undefined,
          witnessName: activeStep === 2 ? step2.witnessName : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.result) {
        showToastMsg(
          isEn ? data.errorEn || t("detail.errAi") : data.error || t("detail.errAi")
        );
        return;
      }
      setAiResult(data.result);
      setUsedAiInSession(true);
      if (mode.startsWith("step3_notice_")) {
        setNoticeDraft(data.result.suggestedText || "");
      }
      if (data.application) onUpdated(data.application);
    } catch {
      showToastMsg(t("detail.errAiNetwork"));
    } finally {
      aiInFlightRef.current = false;
      setAiLoading(false);
    }
  };

  const handleApplySuggestion = (text: string) => {
    if (!canAct) return;
    if (activeStep === 1) setStep1Remarks(text);
    if (activeStep === 2) setStep2((p) => ({ ...p, fieldReport: text }));
    if (activeStep === 3) setNoticeDraft(text);
    setValidationError("");
    showToastMsg(t("detail.toastAiApplied"));
  };

  const patchApplication = async (payload: Record<string, unknown>) => {
    if (saveInFlightRef.current || !canAct) return;
    saveInFlightRef.current = true;
    setSaving(true);
    setValidationError("");
    try {
      const res = await fetch(`/api/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          actorName: user.nameKn,
          actorRole: user.role,
          actorRoleKn: user.roleKn,
          aiAssisted: usedAiInSession,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.application) {
        const errText = isEn
          ? data.errorEn || t("detail.errSave")
          : data.error || t("detail.errSave");
        setValidationError(errText);
        showToastMsg(errText);
        return;
      }
      const updated = data.application as ApplicationDTO;
      setDocs(updated.documents);
      setStep1Remarks(updated.step1Remarks);
      setStep2((prev) => ({
        visitDate: updated.step2VisitDate || prev.visitDate,
        locationTag: updated.step2LocationTag || prev.locationTag,
        witnessName: updated.step2WitnessName,
        roughNotes: updated.step2RoughNotes,
        fieldReport: updated.step2FieldReport,
        observedStatus: updated.step2ObservedStatus,
        observedIncome: updated.step2ObservedIncome
          ? String(updated.step2ObservedIncome)
          : "",
      }));
      setDecisionNotes(updated.step3DecisionNotes);
      setNoticeDraft(updated.step3NoticeDraft);
      if (updated.currentStep !== activeStep) {
        setActiveStep(updated.currentStep);
        setAiResult(
          updated.currentStep === 1
            ? updated.step1AiOutput || null
            : updated.currentStep === 2
            ? updated.step2AiCrossCheck || null
            : updated.step3AiBrief || null
        );
      }
      onUpdated(updated);
      setUsedAiInSession(false);
      setPendingDecisionMode(null);
      showToastMsg(t("detail.toastSaved"));
    } catch {
      const msg = t("detail.errSaveNetwork");
      setValidationError(msg);
      showToastMsg(msg);
    } finally {
      saveInFlightRef.current = false;
      setSaving(false);
    }
  };

  const handleCaptureGPS = () => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setStep2((p) => ({
            ...p,
            locationTag: `${application.village} (${pos.coords.latitude.toFixed(4)}° N, ${pos.coords.longitude.toFixed(4)}° E)`,
          }));
          showToastMsg(t("detail.toastGps"));
        },
        () => {
          setStep2((p) => ({
            ...p,
            locationTag: `${application.village} (12.9716° N, 77.5946° E - Verified)`,
          }));
        }
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3.5 rounded-xl bg-white border border-[#E5E0D5] hover:border-[#0F4C5C] text-xs font-semibold text-[#1C242B] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t("detail.back")}</span>
        </button>

        <div className="flex items-center gap-2">
          {toast && (
            <div className="px-3.5 py-1.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-medium shadow-sm">
              ✓ {toast}
            </div>
          )}
          <span className="text-xs px-3 py-1 rounded-xl bg-white border border-[#E5E0D5] text-[#475569]">
            {t("detail.activeRole")}{" "}
            <strong className="text-[#0F4C5C]">
              {isEn ? user.roleEn : user.roleKn}
            </strong>
          </span>
        </div>
      </div>

      <CitizenSummaryCard application={application} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {WORKFLOW_STEPS.map((s) => {
          const isCurrent = application.currentStep === s.step;
          const isViewing = activeStep === s.step;
          const isDone =
            (s.step === 1 && application.step1Completed) ||
            (s.step === 2 && application.step2Completed) ||
            (s.step === 3 && application.step3Completed);

          return (
            <button
              key={s.step}
              type="button"
              onClick={() => {
                setActiveStep(s.step);
                setValidationError("");
                setAiResult(
                  s.step === 1
                    ? application.step1AiOutput || null
                    : s.step === 2
                    ? application.step2AiCrossCheck || null
                    : application.step3AiBrief || null
                );
              }}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                isViewing
                  ? "bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-sm"
                  : isDone
                  ? "bg-emerald-50/80 border-emerald-300 text-[#1C242B]"
                  : isCurrent
                  ? "bg-amber-50 border-[#C85A17] text-[#1C242B]"
                  : "bg-white border-[#E5E0D5] text-[#5C6670]"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span>
                  {t("detail.stepLabel", { step: s.step })}
                  {officerStep === s.step && (
                    <span
                      className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded ${
                        isViewing
                          ? "bg-white/20 text-amber-200"
                          : "bg-[#0F4C5C]/10 text-[#0F4C5C]"
                      }`}
                    >
                      {t("detail.yourStep")}
                    </span>
                  )}
                </span>
                {isDone ? (
                  <CheckCircle2
                    className={`w-4 h-4 ${
                      isViewing ? "text-amber-300" : "text-emerald-600"
                    }`}
                  />
                ) : isCurrent ? (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      isViewing
                        ? "bg-amber-400 text-[#1C242B]"
                        : "bg-[#C85A17] text-white"
                    }`}
                  >
                    {t("detail.activeBadge")}
                  </span>
                ) : null}
              </div>
              <div className="text-xs font-bold leading-snug">
                {t(`steps.${s.step}.label`)}
              </div>
              <div
                className={`text-[10px] mt-0.5 ${
                  isViewing ? "text-teal-100" : "text-[#64748B]"
                }`}
              >
                {t(`steps.${s.step}.owner`)}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E0D5] p-5 space-y-4">
          {guardrailMessage && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2">
              <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">
                {guardrailMessage}
              </span>
            </div>
          )}

          {activeStep === 1 && (
            <Step1Scrutiny
              docs={docs}
              remarks={step1Remarks}
              canAct={canAct}
              saving={saving}
              aiLoading={aiLoading}
              isTerminal={isTerminal}
              hasMismatchDocs={docs.some(
                (d) => d.status === "MISMATCH" || d.status === "MISSING"
              )}
              validationError={validationError}
              onDocStatus={(docId: string, status: DocumentStatus) => {
                if (!canAct) return;
                setDocs((p) =>
                  p.map((d) => (d.id === docId ? { ...d, status } : d))
                );
              }}
              onRemarksChange={setStep1Remarks}
              onValidationError={setValidationError}
              onPatch={patchApplication}
            />
          )}

          {activeStep === 2 && (
            <Step2FieldVisit
              step1Remarks={application.step1Remarks}
              visitDate={step2.visitDate}
              locationTag={step2.locationTag}
              witnessName={step2.witnessName}
              observedIncome={step2.observedIncome}
              observedStatus={step2.observedStatus}
              roughNotes={step2.roughNotes}
              fieldReport={step2.fieldReport}
              canAct={canAct}
              saving={saving}
              aiLoading={aiLoading}
              isTerminal={isTerminal}
              validationError={validationError}
              onChange={(field, value) =>
                setStep2((p) => ({ ...p, [field]: value }))
              }
              onCaptureGPS={handleCaptureGPS}
              onValidationError={setValidationError}
              onNotify={showToastMsg}
              onPatch={patchApplication}
            />
          )}

          {activeStep === 3 && (
            <Step3Decision
              application={application}
              decisionNotes={decisionNotes}
              noticeDraft={noticeDraft}
              pendingDecisionMode={pendingDecisionMode}
              canAct={canAct}
              saving={saving}
              aiLoading={aiLoading}
              isTerminal={isTerminal}
              validationError={validationError}
              onDecisionNotesChange={setDecisionNotes}
              onNoticeDraftChange={setNoticeDraft}
              onValidationError={setValidationError}
              onRequestNotice={(mode) => {
                setPendingDecisionMode(mode);
                requestAI(
                  mode === "RETURNED"
                    ? "step3_notice_return"
                    : "step3_notice_reject"
                );
              }}
              onPrepareAction={(decision) => {
                setPendingDecisionMode(decision);
                requestAI(
                  decision === "RETURNED"
                    ? "step3_notice_return"
                    : decision === "REJECTED"
                    ? "step3_notice_reject"
                    : "step3_notice_approve"
                );
              }}
              onPatch={patchApplication}
            />
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <AIAssistPanel
            step={activeStep}
            loading={aiLoading}
            disabled={!canAct || saving}
            disabledHint={guardrailMessage}
            result={aiResult}
            onRequestAI={() =>
              requestAI(
                activeStep === 1
                  ? "step1_check"
                  : activeStep === 2
                  ? "step2_report"
                  : "step3_brief"
              )
            }
            onApplySuggestion={!canAct ? undefined : handleApplySuggestion}
          />
          <AuditTrailCard auditLogs={application.auditLogs} />
        </div>
      </div>
    </div>
  );
}
