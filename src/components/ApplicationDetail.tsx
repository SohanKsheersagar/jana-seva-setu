"use client";

import { Lock } from "lucide-react";
import type { ApplicationDTO, OfficerUser } from "@/types/application";
import AIAssistPanel from "./AIAssistPanel";
import AuditTrailCard from "./detail/AuditTrailCard";
import Step1Scrutiny from "./detail/Step1Scrutiny";
import Step2FieldVisit from "./detail/Step2FieldVisit";
import Step3Decision from "./detail/Step3Decision";
import WorkflowNavigation from "./detail/WorkflowNavigation";
import { useApplicationWorkflow } from "./detail/useApplicationWorkflow";

interface ApplicationDetailProps {
  application: ApplicationDTO;
  user: OfficerUser;
  onBack: () => void;
  onUpdated: (updated: ApplicationDTO) => void;
}

export default function ApplicationDetail({ application, user, onBack, onUpdated }: ApplicationDetailProps) {
  const {
    activeStep, viewStep, officerStep, docs, setDocs, step1Remarks, setStep1Remarks,
    step2, setStep2, decisionNotes, setDecisionNotes, noticeDraft, setNoticeDraft,
    pendingDecisionMode, setPendingDecisionMode, aiLoading, saving, toast, validationError,
    setValidationError, isTerminal, canAct, guardrailMessage, requestAI, aiResult,
    handleApplySuggestion, patchApplication, handleCaptureGPS, showToastMsg,
  } = useApplicationWorkflow(application, user, onUpdated);

  return (
    <div className="space-y-5">
      <WorkflowNavigation application={application} user={user} toast={toast} activeStep={activeStep}
        officerStep={officerStep} busy={saving || aiLoading} onBack={onBack} onStep={viewStep} />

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
              onDocumentChange={(docId, change) => {
                if (!canAct) return;
                setDocs((p) => p.map((d) => d.id === docId ? { ...d, ...change } : d));
              }}
              onRemarksChange={setStep1Remarks}
              onValidationError={setValidationError}
              onPatch={patchApplication}
            />
          )}

          {activeStep === 2 && (
            <Step2FieldVisit
              certificateType={application.certificateType}
              step1Remarks={application.step1Remarks}
              values={step2}
              canAct={canAct}
              saving={saving}
              aiLoading={aiLoading}
              isTerminal={isTerminal}
              validationError={validationError}
              onChange={(field, value) => {
                setStep2((p) => ({ ...p, [field]: value }));
                setValidationError("");
              }}
              onChangeService={(field, value) => {
                setStep2((p) => ({ ...p, serviceFields: { ...p.serviceFields, [field]: value } }));
                setValidationError("");
              }}
              onAppendTranscript={(text) => {
                setStep2((p) => ({ ...p, roughNotes: [p.roughNotes.trimEnd(), text].filter(Boolean).join(" ") }));
                setValidationError("");
              }}
              onFormat={() => requestAI("step2_report", true)}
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
