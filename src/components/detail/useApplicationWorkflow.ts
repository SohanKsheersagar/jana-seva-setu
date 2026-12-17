"use client";

import { useRef, useState } from "react";
import type { AIAssistResult, ApplicationDTO, FieldReportDraft, OfficerUser, WorkflowStep } from "@/types/application";
import type { AIMode } from "@/lib/aiEngine";
import { ROLE_TO_STEP } from "@/lib/constants";
import { cleanServiceFields, normalizeDigits } from "@/lib/fieldReport";
import { useTranslations } from "@/i18n/I18nProvider";
import type { FieldVisitValues } from "./Step2FieldVisit";

export function useApplicationWorkflow(application: ApplicationDTO, user: OfficerUser, onUpdated: (row: ApplicationDTO) => void) {
  const { isEn, t } = useTranslations();
  const officerStep = ROLE_TO_STEP[user.role];

  const [activeStep, setActiveStep] = useState<WorkflowStep>(
    application.currentStep
  );
  const [docs, setDocs] = useState(application.documents);
  const [step1Remarks, setStep1Remarks] = useState(application.step1Remarks);

  const [step2, setStep2] = useState(() => fieldVisitValues(application));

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

  const requestAI = async (mode: AIMode, applyImmediately = false) => {
    if (aiInFlightRef.current || saveInFlightRef.current || !canAct) return;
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
          ...(activeStep === 2 ? {
            observedIncome: application.certificateType !== "RESIDENCE" && step2.observedIncome.trim()
              ? Number(normalizeDigits(step2.observedIncome)) : null,
            observedStatus: step2.observedStatus,
            witnessName: step2.witnessName,
            visitDate: step2.visitDate,
            locationTag: step2.locationTag,
            serviceFields: cleanServiceFields(application.certificateType, step2.serviceFields),
          } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.result) {
        showToastMsg(
          isEn ? data.errorEn || t("detail.errAi") : data.error || t("detail.errAi")
        );
        return;
      }
      const result: AIAssistResult = data.result;
      setAiResult(result);
      setUsedAiInSession(true);
      if (applyImmediately && mode === "step2_report") applyFieldReport(result.suggestedText, result.fieldDraft);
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

  const applyFieldReport = (fieldReport: string, draft?: FieldReportDraft) => {
    setStep2((previous) => ({
      ...previous,
      fieldReport,
      witnessName: previous.witnessName.trim() ? previous.witnessName : draft?.witnessName ?? "",
      observedStatus: previous.observedStatus.trim() ? previous.observedStatus : draft?.observedStatus ?? "",
      observedIncome: previous.observedIncome.trim() || draft?.observedIncome == null ? previous.observedIncome : String(draft.observedIncome),
      serviceFields: {
        ...draft?.serviceFields,
        ...Object.fromEntries(Object.entries(previous.serviceFields).filter(([, value]) => value.trim())),
      },
    }));
  };

  const handleApplySuggestion = (text: string) => {
    if (!canAct) return;
    if (activeStep === 1) setStep1Remarks(text);
    if (activeStep === 2) applyFieldReport(text, aiResult?.fieldDraft);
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
      setStep2(fieldVisitValues(updated));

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
    if (!navigator.geolocation) {
      showToastMsg(t("fieldReport.gpsUnavailable"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setStep2((p) => ({
          ...p,
          locationTag: `${application.village} (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`,
        }));
        showToastMsg(t("detail.toastGps"));
      },
      () => showToastMsg(t("fieldReport.gpsUnavailable"))
    );
  };

  const viewStep = (step: WorkflowStep) => {
    if (saving || aiLoading) return;
    setActiveStep(step);
    setValidationError("");
    setAiResult(step === 1 ? application.step1AiOutput ?? null : step === 2 ? application.step2AiCrossCheck ?? null : application.step3AiBrief ?? null);
  };

  return {
    activeStep, viewStep, officerStep, docs, setDocs, step1Remarks, setStep1Remarks,
    step2, setStep2, decisionNotes, setDecisionNotes, noticeDraft, setNoticeDraft,
    pendingDecisionMode, setPendingDecisionMode, aiLoading, saving, toast, validationError,
    setValidationError, isTerminal, canAct, guardrailMessage, requestAI, aiResult,
    handleApplySuggestion, patchApplication, handleCaptureGPS, showToastMsg,
  };
}


function fieldVisitValues(application: ApplicationDTO): FieldVisitValues {
  return {
    visitDate: application.step2VisitDate || new Date().toISOString().slice(0, 10),
    locationTag: application.step2LocationTag || `${application.village}, ${application.taluk}`,
    witnessName: application.step2WitnessName,
    roughNotes: application.step2RoughNotes,
    fieldReport: application.step2FieldReport,
    observedStatus: application.step2ObservedStatus,
    observedIncome: application.step2ObservedIncome == null ? "" : String(application.step2ObservedIncome),
    serviceFields: application.step2ServiceFields ?? {},
  };
}
