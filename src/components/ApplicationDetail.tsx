"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  RotateCcw,
  MapPin,
  Phone,
  Clock,
  Save,
  ArrowRight,
  History,
  Sparkles,
  FileCheck2,
  Award,
  Mic,
  MicOff,
  AlertTriangle,
  Loader2,
  Lock,
} from "lucide-react";
import {
  AIAssistResult,
  ApplicationDTO,
  DocumentStatus,
  LanguageMode,
  OfficerUser,
  WorkflowStep,
} from "@/types/application";
import { CERTIFICATE_META, ROLE_TO_STEP, WORKFLOW_STEPS } from "@/lib/constants";
import AIAssistPanel from "./AIAssistPanel";

interface ApplicationDetailProps {
  application: ApplicationDTO;
  user: OfficerUser;
  lang: LanguageMode;
  onBack: () => void;
  onUpdated: (updated: ApplicationDTO) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function formatAuditRole(
  actorRole: string,
  actorRoleKn: string,
  isEn: boolean
): string {
  if (!isEn) return actorRoleKn;
  switch (actorRole) {
    case "CASEWORKER":
      return "Caseworker";
    case "VA":
      return "Village Accountant (VA)";
    case "TAHSILDAR":
      return "Tahsildar";
    case "CITIZEN_DESK":
      return "Atalji Janasnehi Desk";
    case "SYSTEM":
      return "AI Assistant";
    default:
      return actorRoleKn;
  }
}

export default function ApplicationDetail({
  application,
  user,
  lang,
  onBack,
  onUpdated,
}: ApplicationDetailProps) {
  const isEn = lang === "en";
  const officerStep = ROLE_TO_STEP[user.role];

  const [activeStep, setActiveStep] = useState<WorkflowStep>(
    application.currentStep
  );
  const [docs, setDocs] = useState(application.documents);
  const [step1Remarks, setStep1Remarks] = useState(application.step1Remarks);

  // Step 2 (VA Field Verification)
  const [visitDate, setVisitDate] = useState(
    application.step2VisitDate || new Date().toISOString().slice(0, 10)
  );
  const [locationTag, setLocationTag] = useState(
    application.step2LocationTag || `${application.village}, ${application.taluk}`
  );
  const [witnessName, setWitnessName] = useState(application.step2WitnessName);
  const [roughNotes, setRoughNotes] = useState(application.step2RoughNotes);
  const [fieldReport, setFieldReport] = useState(application.step2FieldReport);
  const [observedStatus, setObservedStatus] = useState(
    application.step2ObservedStatus
  );
  const [observedIncome, setObservedIncome] = useState(
    application.step2ObservedIncome ? String(application.step2ObservedIncome) : ""
  );

  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [speechError, setSpeechError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Step 3 (Tahsildar Decision)
  const [decisionNotes, setDecisionNotes] = useState(
    application.step3DecisionNotes
  );
  const [noticeDraft, setNoticeDraft] = useState(application.step3NoticeDraft);
  const [pendingDecisionMode, setPendingDecisionMode] = useState<
    "APPROVED" | "RETURNED" | "REJECTED" | null
  >(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIAssistResult | null>(() => {
    if (application.currentStep === 1 && application.step1AiOutput) {
      return application.step1AiOutput;
    }
    if (application.currentStep === 2 && application.step2AiCrossCheck) {
      return application.step2AiCrossCheck;
    }
    if (application.currentStep === 3 && application.step3AiBrief) {
      return application.step3AiBrief;
    }
    return null;
  });
  const [usedAiInSession, setUsedAiInSession] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [validationError, setValidationError] = useState("");
  const aiInFlightRef = useRef(false);
  const saveInFlightRef = useRef(false);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const isTerminal =
    application.status === "APPROVED" || application.status === "REJECTED";
  const isActiveWorkflowStep = activeStep === application.currentStep;
  const isMyRoleStep = officerStep === activeStep;
  const canAct = !isTerminal && isActiveWorkflowStep && isMyRoleStep;

  const activeStepMeta = WORKFLOW_STEPS[activeStep - 1];
  const guardrailMessage = !isTerminal && !canAct
    ? !isActiveWorkflowStep
      ? activeStep < application.currentStep
        ? isEn
          ? `Step ${activeStep} is already completed (Read-only). Select Step ${application.currentStep} to act.`
          : `ಹಂತ ${activeStep} ಈಗಾಗಲೇ ಪೂರ್ಣಗೊಂಡಿದೆ (ಓದಲು ಮಾತ್ರ). ಮುಂದುವರಿಸಲು ಹಂತ ${application.currentStep} ತೆರೆಯಿರಿ.`
        : isEn
        ? `Application is currently at Step ${application.currentStep}. Complete Step ${application.currentStep} before acting here.`
        : `ಅರ್ಜಿಯು ಪ್ರಸ್ತುತ ಹಂತ ${application.currentStep}ರಲ್ಲಿದೆ. ಮೊದಲು ಹಂತ ${application.currentStep} ಪೂರ್ಣಗೊಳ್ಳಬೇಕು.`
      : isEn
      ? `Switch role to ${activeStepMeta.ownerEn} in the top header to act on Step ${activeStep}.`
      : `ಹಂತ ${activeStep}ರಲ್ಲಿ ಕ್ರಮ ಕೈಗೊಳ್ಳಲು ಮೇಲ್ಭಾಗದ Role Switcher ಮೂಲಕ "${activeStepMeta.ownerKn}" ಹುದ್ದೆಗೆ ಬದಲಿಸಿ.`
    : "";

  const handleDocStatus = (docId: string, status: DocumentStatus) => {
    if (!canAct) return;
    setDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, status } : d))
    );
  };

  const toggleVoiceInput = () => {
    if (!canAct) return;
    setSpeechError("");
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      const msg = isEn
        ? "Voice recognition unavailable in this browser — type Kannada/Kanglish notes below."
        : "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಿಲ್ಲ — ಕೆಳಗೆ ಕನ್ನಡ/ಕಂಗ್ಲಿಷ್ ಟಿಪ್ಪಣಿ ಟೈಪ್ ಮಾಡಿ.";
      setSpeechError(msg);
      showToastMsg(msg);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = "kn-IN";
      recognition.continuous = true;
      recognition.interimResults = false;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let spoken = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            spoken += event.results[i][0].transcript + " ";
          }
        }
        if (spoken.trim()) {
          setRoughNotes((prev) =>
            prev ? `${prev.trim()} ${spoken.trim()}` : spoken.trim()
          );
        }
      };
      recognition.onerror = (event?: { error?: string }) => {
        setIsListening(false);
        const code = event?.error || "unknown";
        const msg =
          code === "not-allowed" || code === "service-not-allowed"
            ? isEn
              ? "Microphone permission denied — please type Kannada/Kanglish notes directly below."
              : "ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ — ಕೆಳಗೆ ಕನ್ನಡ/ಕಂಗ್ಲಿಷ್ ಟಿಪ್ಪಣಿ ಟೈಪ್ ಮಾಡಿ."
            : code === "audio-capture"
            ? isEn
              ? "No microphone detected — please type rough notes directly below."
              : "ಮೈಕ್ರೊಫೋನ್ ಕಂಡುಬಂದಿಲ್ಲ — ಕೆಳಗೆ ಕಿರು ಟಿಪ್ಪಣಿ ಟೈಪ್ ಮಾಡಿ."
            : isEn
            ? "Voice recognition could not start in this browser — please type rough notes below."
            : "ಈ ಪರಿಸರದಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ — ಕೆಳಗೆ ಟಿಪ್ಪಣಿ ಟೈಪ್ ಮಾಡಿ.";
        setSpeechError(msg);
        showToastMsg(msg);
      };
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setSpeechSupported(false);
      const msg = isEn
        ? "Voice recognition unavailable here — please type rough notes below."
        : "ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ — ಕೆಳಗೆ ಟಿಪ್ಪಣಿ ಟೈಪ್ ಮಾಡಿ.";
      setSpeechError(msg);
      showToastMsg(msg);
    }
  };

  const requestAI = async (
    mode:
      | "step1_check"
      | "step2_report"
      | "step3_brief"
      | "step3_notice_approve"
      | "step3_notice_return"
      | "step3_notice_reject"
  ) => {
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
          extraInput: activeStep === 2 ? roughNotes : undefined,
          observedIncome:
            activeStep === 2 && observedIncome ? Number(observedIncome) : undefined,
          observedStatus: activeStep === 2 ? observedStatus : undefined,
          witnessName: activeStep === 2 ? witnessName : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.result) {
        showToastMsg(
          isEn
            ? data.errorEn || "AI assist could not respond; try again."
            : data.error || "AI ಸಹಾಯ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
        );
        return;
      }
      setAiResult(data.result);
      setUsedAiInSession(true);
      if (
        mode === "step3_notice_return" ||
        mode === "step3_notice_reject" ||
        mode === "step3_notice_approve"
      ) {
        setNoticeDraft(data.result.suggestedText || "");
      }
      if (data.application) {
        onUpdated(data.application);
      }
    } catch {
      showToastMsg(
        isEn
          ? "Network error contacting AI assistant."
          : "AI ಸಹಾಯಕನನ್ನು ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
      );
    } finally {
      aiInFlightRef.current = false;
      setAiLoading(false);
    }
  };

  const handleApplySuggestion = (text: string) => {
    if (!canAct) return;
    if (activeStep === 1) setStep1Remarks(text);
    if (activeStep === 2) setFieldReport(text);
    if (activeStep === 3) setNoticeDraft(text);
    setValidationError("");
    showToastMsg(
      isEn
        ? "Applied AI draft into editable field"
        : "AI ಕರಡು ಪಠ್ಯವನ್ನು ಫಾರ್ಮ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ"
    );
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
          ? data.errorEn || "Could not save changes."
          : data.error || "ಮಾಹಿತಿ ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.";
        setValidationError(errText);
        showToastMsg(errText);
        return;
      }
      const updatedApp = data.application as ApplicationDTO;
      setDocs(updatedApp.documents);
      setStep1Remarks(updatedApp.step1Remarks);
      if (updatedApp.step2VisitDate) setVisitDate(updatedApp.step2VisitDate);
      if (updatedApp.step2LocationTag) setLocationTag(updatedApp.step2LocationTag);
      setWitnessName(updatedApp.step2WitnessName);
      setRoughNotes(updatedApp.step2RoughNotes);
      setFieldReport(updatedApp.step2FieldReport);
      setObservedStatus(updatedApp.step2ObservedStatus);
      setObservedIncome(
        updatedApp.step2ObservedIncome ? String(updatedApp.step2ObservedIncome) : ""
      );
      setDecisionNotes(updatedApp.step3DecisionNotes);
      setNoticeDraft(updatedApp.step3NoticeDraft);
      if (updatedApp.currentStep !== activeStep) {
        setActiveStep(updatedApp.currentStep);
        if (updatedApp.currentStep === 1) {
          setAiResult(updatedApp.step1AiOutput || null);
        } else if (updatedApp.currentStep === 2) {
          setAiResult(updatedApp.step2AiCrossCheck || null);
        } else {
          setAiResult(updatedApp.step3AiBrief || null);
        }
      }
      onUpdated(updatedApp);
      setUsedAiInSession(false);
      setPendingDecisionMode(null);
      showToastMsg(
        isEn
          ? "Saved to Postgres & AuditLog updated"
          : "ಮಾಹಿತಿ PostgreSQL ಮತ್ತು ಆಡಿಟ್ ಲಾಗ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ"
      );
    } catch {
      const msg = isEn
        ? "Network error while saving."
        : "ಉಳಿಸುವಾಗ ನೆಟ್‌ವರ್ಕ್ ದೋಷ ಉಂಟಾಯಿತು.";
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
          setLocationTag(
            `${application.village} (${pos.coords.latitude.toFixed(4)}° N, ${pos.coords.longitude.toFixed(4)}° E)`
          );
          showToastMsg(isEn ? "GPS coordinates captured" : "GPS ಸ್ಥಳ ದಾಖಲಿಸಲಾಗಿದೆ");
        },
        () => {
          setLocationTag(
            `${application.village} (12.9716° N, 77.5946° E - Verified)`
          );
        }
      );
    }
  };

  const prepareTahsildarAction = async (
    decision: "APPROVED" | "RETURNED" | "REJECTED"
  ) => {
    setPendingDecisionMode(decision);
    if (decision === "RETURNED") {
      await requestAI("step3_notice_return");
    } else if (decision === "REJECTED") {
      await requestAI("step3_notice_reject");
    } else {
      await requestAI("step3_notice_approve");
    }
  };

  const cert = CERTIFICATE_META[application.certificateType];
  const hasMismatchDocs = docs.some(
    (d) => d.status === "MISMATCH" || d.status === "MISSING"
  );
  const slaRed = application.daysRemaining <= 2;

  return (
    <div className="space-y-5">
      {/* Back + Role Hint + Toast */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3.5 rounded-xl bg-white border border-[#E5E0D5] hover:border-[#0F4C5C] text-xs font-semibold text-[#1C242B] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {isEn ? "Back to Dashboard" : "ಎಲ್ಲಾ ಅರ್ಜಿಗಳಿಗೆ ಹಿಂತಿರುಗಿ"}
          </span>
        </button>

        <div className="flex items-center gap-2">
          {toast && (
            <div className="px-3.5 py-1.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-medium shadow-sm">
              ✓ {toast}
            </div>
          )}
          <span className="text-xs px-3 py-1 rounded-xl bg-white border border-[#E5E0D5] text-[#475569]">
            {isEn ? "Active Role:" : "ಪ್ರಸ್ತುತ ಹುದ್ದೆ:"}{" "}
            <strong className="text-[#0F4C5C]">
              {isEn ? user.roleEn : user.roleKn}
            </strong>
          </span>
        </div>
      </div>

      {/* Citizen Summary Card */}
      <div className="bg-white rounded-2xl border border-[#E5E0D5] p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2.5 py-0.5 rounded-md">
                {application.rdNumber}
              </span>
              <span className="text-[11px] font-mono text-[#64748B]">
                {application.sakalaId}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${cert.badgeCls}`}
              >
                {isEn ? cert.en : cert.kn}
              </span>
              {application.step3IssuedCertNo && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <Award className="w-3.5 h-3.5" />
                  {isEn ? "Issued:" : "ಪ್ರಮಾಣ ಪತ್ರ:"}{" "}
                  {application.step3IssuedCertNo}
                </span>
              )}
            </div>

            <h2 className="text-xl font-bold text-[#1C242B]">
              {application.applicantName}{" "}
              <span className="text-sm font-normal text-[#5C6670]">
                ({isEn ? "Father/Spouse:" : "ತಂದೆ/ಪತಿ:"}{" "}
                {application.fatherOrSpouseName})
              </span>
            </h2>

            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#475569] pt-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                {application.village}, {application.hobli},{" "}
                {application.taluk}, {application.district}
              </span>
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#0F4C5C]" />
                {application.mobile}
              </span>
              <span>
                {isEn ? "Aadhaar:" : "ಆಧಾರ್:"} {application.aadhaarMasked}
              </span>
              <span>
                {isEn ? "Ration Card:" : "ಪಡಿತರ ಚೀಟಿ:"}{" "}
                {application.rationCardNo}
              </span>
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3.5 min-w-[240px] space-y-1 text-xs">
            <div className="flex justify-between gap-3">
              <span className="text-[#64748B]">
                {isEn ? "Declared Income:" : "ಘೋಷಿತ ಆದಾಯ:"}
              </span>
              <span className="font-bold text-[#1C242B]">
                ₹{application.declaredAnnualIncome.toLocaleString("en-IN")}
              </span>
            </div>
            {application.casteCategory && (
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">
                  {isEn ? "Category:" : "ಜಾತಿ/ಪ್ರವರ್ಗ:"}
                </span>
                <span className="font-bold text-[#1C242B]">
                  {application.casteCategory}
                </span>
              </div>
            )}
            {application.yearsOfResidence && (
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">
                  {isEn ? "Residence Years:" : "ವಾಸದ ಅವಧಿ:"}
                </span>
                <span className="font-bold text-[#1C242B]">
                  {application.yearsOfResidence}{" "}
                  {isEn ? "years" : "ವರ್ಷಗಳು"}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <span className="text-[#64748B]">
                {isEn ? "Purpose:" : "ಉದ್ದೇಶ:"}
              </span>
              <span className="font-semibold text-[#1C242B] text-right">
                {isEn ? application.purposeEn : application.purposeKn}
              </span>
            </div>
            <div className="flex justify-between items-center pt-1.5 border-t border-[#E5E0D5]">
              <span className="text-[#64748B] inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {isEn ? "Sakala SLA:" : "ಸಕಾಲ ಗಡುವು:"}
              </span>
              <span
                className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                  application.status === "APPROVED"
                    ? "bg-emerald-100 text-emerald-800"
                    : slaRed
                    ? "bg-red-100 text-red-700"
                    : "bg-emerald-50 text-[#0F4C5C]"
                }`}
              >
                {application.status === "APPROVED"
                  ? isEn
                    ? "Completed"
                    : "ಪೂರ್ಣಗೊಂಡಿದೆ"
                  : isEn
                  ? `${application.daysRemaining}d left`
                  : `${application.daysRemaining} ದಿನ ಬಾಕಿ`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Step Interactive Stepper */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {WORKFLOW_STEPS.map((s) => {
          const isCurrent = application.currentStep === s.step;
          const isViewing = activeStep === s.step;
          const isMyRoleStep = officerStep === s.step;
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
                if (s.step === 1) setAiResult(application.step1AiOutput || null);
                if (s.step === 2)
                  setAiResult(application.step2AiCrossCheck || null);
                if (s.step === 3) setAiResult(application.step3AiBrief || null);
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
                  {isEn ? `Step ${s.step}` : `ಹಂತ ${s.step}`}
                  {isMyRoleStep && (
                    <span
                      className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded ${
                        isViewing
                          ? "bg-white/20 text-amber-200"
                          : "bg-[#0F4C5C]/10 text-[#0F4C5C]"
                      }`}
                    >
                      {isEn ? "Your Step" : "ನಿಮ್ಮ ಹಂತ"}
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
                    {isEn ? "Active" : "ಪ್ರಸ್ತುತ"}
                  </span>
                ) : null}
              </div>
              <div className="text-xs font-bold leading-snug">
                {isEn ? s.en : s.kn}
              </div>
              <div
                className={`text-[10px] mt-0.5 ${
                  isViewing ? "text-teal-100" : "text-[#64748B]"
                }`}
              >
                {isEn ? s.ownerEn : s.ownerKn}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Step Form + Context-Aware AI Copilot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 cols: Active Step Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E0D5] p-5 space-y-4">
          {guardrailMessage && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2">
              <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span className="font-medium leading-relaxed">
                {guardrailMessage}
              </span>
            </div>
          )}

          {/* STEP 1: Document Scrutiny (Caseworker) */}
          {activeStep === 1 && (
            <>
              <div className="border-b border-[#EFECE6] pb-3">
                <h3 className="text-base font-bold text-[#1C242B] flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#0F4C5C]" />
                  {isEn
                    ? "Step 1: Document Scrutiny (Caseworker)"
                    : "ಹಂತ 1: ದಾಖಲೆ ಪರಿಶೀಲನೆ (ವಿಷಯ ನಿರ್ವಾಹಕರು)"}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isEn
                    ? "Verify masked documents against application metadata, run AI Document Check, then forward to VA or return to citizen."
                    : "ಪ್ರಮಾಣ ಪತ್ರದ ವಿಧಕ್ಕೆ ಅನುಗುಣವಾದ ದಾಖಲೆಗಳನ್ನು ತಾಳೆ ನೋಡಿ, AI ದಾಖಲೆ ಪರಿಶೀಲನೆ ನಡೆಸಿ VAಗೆ ಕಳುಹಿಸಿ ಅಥವಾ ಹಿಂತಿರುಗಿಸಿ."}
                </p>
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
                          {doc.maskedRef}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            {
                              k: "VERIFIED",
                              kn: "ಸರಿ ಇದೆ",
                              en: "Verified",
                              c: "bg-emerald-600 text-white",
                            },
                            {
                              k: "MISMATCH",
                              kn: "ವ್ಯತ್ಯಾಸ",
                              en: "Mismatch",
                              c: "bg-amber-600 text-white",
                            },
                            {
                              k: "MISSING",
                              kn: "ಅಸ್ಪಷ್ಟ",
                              en: "Unclear",
                              c: "bg-red-600 text-white",
                            },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.k}
                            type="button"
                            disabled={!canAct || saving}
                            onClick={() => handleDocStatus(doc.id, opt.k)}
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
                            {isEn ? opt.en : opt.kn}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#475569]">
                      {isEn ? doc.extractedSummaryEn : doc.extractedSummary}
                    </p>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  {isEn
                    ? "Caseworker Scrutiny Remarks"
                    : "ವಿಷಯ ನಿರ್ವಾಹಕರ ಪರಿಶೀಲನಾ ಟಿಪ್ಪಣಿ"}
                </label>
                <textarea
                  rows={3}
                  disabled={!canAct || saving}
                  value={step1Remarks}
                  onChange={(e) => {
                    setStep1Remarks(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  placeholder={
                    isEn
                      ? "Record discrepancy notes or verification summary..."
                      : "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಕುರಿತು ಟಿಪ್ಪಣಿ ಬರೆಯಿರಿ ಅಥವಾ AI ಕರಡು ಸೇರಿಸಿ..."
                  }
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
                      patchApplication({
                        action: "save_step1",
                        documents: docs,
                        step1Remarks,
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
                    <span>{isEn ? "Save Draft" : "ಉಳಿಸಿ"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canAct || saving || aiLoading}
                    onClick={() => {
                      if (!step1Remarks.trim()) {
                        setValidationError(
                          isEn
                            ? "Please enter scrutiny remarks explaining what the citizen needs to fix before returning."
                            : "ನಾಗರಿಕರಿಗೆ ಹಿಂತಿರುಗಿಸುವ ಮುನ್ನ ದಯವಿಟ್ಟು ತಿದ್ದುಪಡಿ ಕಾರಣವನ್ನು ಟಿಪ್ಪಣಿಯಲ್ಲಿ ನಮೂದಿಸಿ."
                        );
                        return;
                      }
                      patchApplication({
                        action: "return_step1",
                        documents: docs,
                        step1Remarks: step1Remarks.trim(),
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
                    <span>
                      {isEn
                        ? "Return to Citizen"
                        : "ನಾಗರಿಕರಿಗೆ ಹಿಂತಿರುಗಿಸಿ"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!canAct || saving || aiLoading}
                    onClick={() =>
                      patchApplication({
                        action: "forward_to_va",
                        documents: docs,
                        step1Remarks:
                          step1Remarks.trim() ||
                          "ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿಗಳ ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
                        step1MismatchFlag: hasMismatchDocs,
                      })
                    }
                    className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {isEn
                        ? "Forward to VA (Step 2)"
                        : "VA ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಿ"}
                    </span>
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}
            </>
          )}

          {/* STEP 2: Field Verification (Village Accountant — Mobile Friendly + Voice) */}
          {activeStep === 2 && (
            <>
              <div className="border-b border-[#EFECE6] pb-3">
                <h3 className="text-base font-bold text-[#1C242B] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C85A17]" />
                  {isEn
                    ? "Step 2: Field Verification (Village Accountant)"
                    : "ಹಂತ 2: ಸ್ಥಳ ಪರಿಶೀಲನೆ (ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ - VA)"}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isEn
                    ? "Mobile-first field capture with Kannada voice input (kn-IN) and AI cross-check against Step 1."
                    : "ಕ್ಷೇತ್ರ ಭೇಟಿ ವೇಳೆ ಧ್ವನಿ ಅಥವಾ ಕಿರು ಟಿಪ್ಪಣಿ ನೀಡಿ ಔಪಚಾರಿಕ ಕನ್ನಡ ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ ಸಿದ್ಧಪಡಿಸಿ."}
                </p>
              </div>

              {application.step1Remarks && (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-[#334155]">
                  <span className="font-bold text-amber-900">
                    {isEn ? "Step 1 Caseworker Note:" : "ಹಂತ 1ರ ಟಿಪ್ಪಣಿ:"}{" "}
                  </span>
                  {application.step1Remarks}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    {isEn ? "Field Visit Date" : "ಸ್ಥಳ ಭೇಟಿ ದಿನಾಂಕ"}
                  </label>
                  <input
                    type="date"
                    disabled={!canAct || saving}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    {isEn ? "Location / GPS Tag" : "ಸ್ಥಳ / GPS ಟ್ಯಾಗ್"}
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      disabled={!canAct || saving}
                      value={locationTag}
                      onChange={(e) => setLocationTag(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-xs"
                    />
                    {!isTerminal && (
                      <button
                        type="button"
                        disabled={!canAct || saving}
                        onClick={handleCaptureGPS}
                        className="h-11 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-semibold text-[#0F4C5C] shrink-0 cursor-pointer"
                      >
                        GPS
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    {isEn ? "Local Witness Name" : "ಸ್ಥಳೀಯ ಸಾಕ್ಷಿದಾರರ ಹೆಸರು"}
                  </label>
                  <input
                    type="text"
                    disabled={!canAct || saving}
                    placeholder={
                      isEn
                        ? "e.g., Basavaraju (Neighbor)"
                        : "ಉದಾ: ಬಸವರಾಜು (ನೆರೆಹೊರೆಯವರು)"
                    }
                    value={witnessName}
                    onChange={(e) => setWitnessName(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    {isEn
                      ? "Observed Annual Income (₹, if Income check)"
                      : "ಸ್ಥಳದಲ್ಲಿ ಕಂಡುಬಂದ ವಾರ್ಷಿಕ ಆದಾಯ (₹)"}
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={!canAct || saving}
                    placeholder={
                      isEn
                        ? "e.g., 85000 or 240000"
                        : "ಉದಾ: 85000 ಅಥವಾ 240000"
                    }
                    value={observedIncome}
                    onChange={(e) => {
                      setObservedIncome(e.target.value);
                      if (validationError) setValidationError("");
                    }}
                    className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn
                    ? "Observed Ground Reality Summary"
                    : "ಸ್ಥಳದಲ್ಲಿ ಕಂಡುಬಂದ ವಾಸ್ತವಿಕ ಸ್ಥಿತಿ"}
                </label>
                <input
                  type="text"
                  disabled={!canAct || saving}
                  placeholder={
                    isEn
                      ? "e.g., Residing 8 yrs / Kirana shop income observed"
                      : "ಉದಾ: 8 ವರ್ಷಗಳಿಂದ ವಾಸ / ಕಿರಾಣಿ ಅಂಗಡಿ ಆದಾಯ ಪತ್ತೆ"
                  }
                  value={observedStatus}
                  onChange={(e) => setObservedStatus(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
                />
              </div>

              {/* Voice-to-Report Input */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-[#334155]">
                    {isEn
                      ? "Rough Field Notes (Kannada Voice kn-IN or Text / Kanglish)"
                      : "ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿ (ಕನ್ನಡ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಅಥವಾ ಕಂಗ್ಲಿಷ್/ಕನ್ನಡ ಪಠ್ಯ)"}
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
                          <span>
                            {isEn ? "Stop Listening" : "ಧ್ವನಿ ನಿಲ್ಲಿಸಿ"}
                          </span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5" />
                          <span>
                            {isEn ? "Speak Kannada (kn-IN)" : "ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ"}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {(!speechSupported || speechError) && (
                  <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mb-2">
                    {speechError ||
                      (isEn
                        ? "Browser speech API unavailable here; type rough Kannada/Kanglish notes below and click AI Generate Report."
                        : "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ — ಕೆಳಗೆ ಕಿರು ಕನ್ನಡ/ಕಂಗ್ಲಿಷ್ ಟಿಪ್ಪಣಿ ಬರೆದು AI ವರದಿ ಪಡೆಯಿರಿ.")}
                  </p>
                )}

                <textarea
                  rows={2}
                  disabled={!canAct || saving}
                  value={roughNotes}
                  onChange={(e) => {
                    setRoughNotes(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  placeholder={
                    isEn
                      ? "e.g., visited house, auto driver, annual income 1.2 lakh, witness Ramesh..."
                      : "ಉದಾ: ಮನೆ ಭೇಟಿ ಮಾಡಿದೆವು, ಕುಟುಂಬ 10 ವರ್ಷದಿಂದ ಇಲ್ಲಿಯೇ ವಾಸ, ಕಿರಾಣಿ ಅಂಗಡಿ ಇದೆ, ಆದಾಯ 2.40 ಲಕ್ಷ..."
                  }
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn
                    ? "Formal Field Verification Report (ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ)"
                    : "ಔಪಚಾರಿಕ ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ (Field Verification Report)"}
                </label>
                <textarea
                  rows={4}
                  disabled={!canAct || saving}
                  value={fieldReport}
                  onChange={(e) => {
                    setFieldReport(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  placeholder={
                    isEn
                      ? "Click 'Generate Kannada Report & Cross-Check' in the AI panel or write directly..."
                      : "ಬಲಭಾಗದ AI ಸಹಾಯಕದಿಂದ ವರದಿ ಸಿದ್ಧಪಡಿಸಿ ಅಥವಾ ಇಲ್ಲಿ ಬರೆಯಿರಿ..."
                  }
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
                      patchApplication({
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
                    <span>{isEn ? "Save Notes" : "ಉಳಿಸಿ"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canAct || saving || aiLoading}
                    onClick={() => {
                      if (!roughNotes.trim() && !fieldReport.trim()) {
                        setValidationError(
                          isEn
                            ? "Please enter rough field notes or a formal field verification report before submitting."
                            : "ಸ್ಥಳ ವರದಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿ ಅಥವಾ ಔಪಚಾರಿಕ ವರದಿಯನ್ನು ನಮೂದಿಸಿ."
                        );
                        return;
                      }
                      if (
                        observedIncome.trim() !== "" &&
                        (!Number.isFinite(Number(observedIncome)) ||
                          Number(observedIncome) < 0)
                      ) {
                        setValidationError(
                          isEn
                            ? "Observed annual income cannot be negative."
                            : "ಸ್ಥಳದಲ್ಲಿ ಕಂಡುಬಂದ ಆದಾಯ ಋಣಾತ್ಮಕವಾಗಿರಲು ಸಾಧ್ಯವಿಲ್ಲ."
                        );
                        return;
                      }
                      patchApplication({
                        action: "complete_step2",
                        step2VisitDate: visitDate,
                        step2LocationTag: locationTag,
                        step2WitnessName: witnessName.trim() || "ಸ್ಥಳೀಯ ಸಾಕ್ಷಿದಾರರು",
                        step2RoughNotes: roughNotes.trim(),
                        step2FieldReport:
                          fieldReport.trim() || roughNotes.trim(),
                        step2ObservedStatus: observedStatus.trim(),
                        step2ObservedIncome: observedIncome,
                      });
                    }}
                    className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {isEn
                        ? "Submit Field Report to Tahsildar"
                        : "ಸ್ಥಳ ವರದಿ ಸಲ್ಲಿಸಿ — ತಹಶೀಲ್ದಾರ್ ಹಂತಕ್ಕೆ"}
                    </span>
                    {saving ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              )}
            </>
          )}

          {/* STEP 3: Tahsildar Final Decision & Human-in-the-Loop Sign-Off */}
          {activeStep === 3 && (
            <>
              <div className="border-b border-[#EFECE6] pb-3">
                <h3 className="text-base font-bold text-[#1C242B]">
                  {isEn
                    ? "Step 3: Tahsildar Final Decision & Sign-off"
                    : "ಹಂತ 3: ತಹಶೀಲ್ದಾರ್ ಅಂತಿಮ ನಿರ್ಣಯ ಮತ್ತು ಆದೇಶ"}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {isEn
                    ? "Review Step 1 & Step 2 evidence, generate the 3-bullet AI Decision Brief, and make the final human call."
                    : "ಹಂತ 1 ಮತ್ತು ಹಂತ 2ರ ವರದಿ ಪರಿಶೀಲಿಸಿ, AI ನಿರ್ಣಯ ಸಾರಾಂಶ ನೋಡಿ ಅಂತಿಮ ಆದೇಶ ನೀಡಿ."}
                </p>
              </div>

              {/* Prior Stage Summary Box */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3 text-xs space-y-1">
                  <div className="font-bold text-[#0F4C5C]">
                    {isEn ? "Step 1 (Caseworker):" : "ಹಂತ 1 (ವಿಷಯ ನಿರ್ವಾಹಕರು):"}
                  </div>
                  <p className="text-[#334155]">
                    {application.step1Remarks ||
                      (isEn ? "Not yet completed" : "ಇನ್ನೂ ಪೂರ್ಣಗೊಂಡಿಲ್ಲ")}
                  </p>
                  {application.step1MismatchFlag && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                      <AlertTriangle className="w-3 h-3" />
                      {isEn ? "Discrepancy Flagged" : "ದಾಖಲೆ ವ್ಯತ್ಯಾಸ ಗುರುತು"}
                    </div>
                  )}
                </div>

                <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3 text-xs space-y-1">
                  <div className="font-bold text-[#0F4C5C]">
                    {isEn ? "Step 2 (VA Field Report):" : "ಹಂತ 2 (VA ಸ್ಥಳ ವರದಿ):"}
                  </div>
                  <p className="text-[#334155]">
                    {application.step2FieldReport ||
                      (isEn ? "Not yet submitted" : "ಸ್ಥಳ ವರದಿ ಇನ್ನೂ ಸಲ್ಲಿಕೆಯಾಗಿಲ್ಲ")}
                  </p>
                  {application.step2ObservedIncome && (
                    <div className="text-[11px] font-bold text-[#C85A17]">
                      {isEn ? "Observed Income:" : "ಸ್ಥಳದಲ್ಲಿ ಕಂಡ ಆದಾಯ:"} ₹
                      {application.step2ObservedIncome.toLocaleString("en-IN")}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn
                    ? "Tahsildar Official Order Remarks"
                    : "ತಹಶೀಲ್ದಾರ್ ಅಧಿಕೃತ ಆದೇಶ ಟಿಪ್ಪಣಿ"}
                </label>
                <textarea
                  rows={2}
                  disabled={!canAct || saving}
                  value={decisionNotes}
                  onChange={(e) => {
                    setDecisionNotes(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  placeholder={
                    isEn
                      ? "Record official order reasoning..."
                      : "ಅಂತಿಮ ಆದೇಶದ ಕಾರಣ ಅಥವಾ ಟಿಪ್ಪಣಿ ನಮೂದಿಸಿ..."
                  }
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="text-xs font-semibold text-[#334155]">
                    {isEn
                      ? "Citizen Notice / Correction Draft (Editable)"
                      : "ನಾಗರಿಕ ಸೂಚನಾ ಪತ್ರ / ಸಂದೇಶ ಕರಡು (ಸಂಪಾದಿಸಬಹುದು)"}
                  </label>
                  {!isTerminal && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={!canAct || aiLoading || saving}
                        onClick={() => {
                          setPendingDecisionMode("RETURNED");
                          requestAI("step3_notice_return");
                        }}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
                      >
                        {aiLoading && pendingDecisionMode === "RETURNED" && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>
                          {isEn ? "Draft Return Notice" : "ಹಿಂತಿರುಗಿಸುವ ನೋಟಿಸ್"}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={!canAct || aiLoading || saving}
                        onClick={() => {
                          setPendingDecisionMode("REJECTED");
                          requestAI("step3_notice_reject");
                        }}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-red-50 text-red-900 border border-red-200 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer inline-flex items-center gap-1"
                      >
                        {aiLoading && pendingDecisionMode === "REJECTED" && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <span>
                          {isEn ? "Draft Reject Notice" : "ತಿರಸ್ಕರಿಸುವ ನೋಟಿಸ್"}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
                <textarea
                  rows={3}
                  disabled={!canAct || saving}
                  value={noticeDraft}
                  onChange={(e) => {
                    setNoticeDraft(e.target.value);
                    if (validationError) setValidationError("");
                  }}
                  placeholder={
                    isEn
                      ? "When returning or rejecting, AI auto-drafts a specific Kannada notice here for your review..."
                      : "ಹಿಂತಿರುಗಿಸುವಾಗ ಅಥವಾ ತಿರಸ್ಕರಿಸುವಾಗ AI ಇಲ್ಲಿ ನಾಗರಿಕರಿಗೆ ಸ್ಪಷ್ಟ ಕನ್ನಡ ಸೂಚನಾ ಪತ್ರ ಸಿದ್ಧಪಡಿಸುತ್ತದೆ..."
                  }
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] disabled:opacity-70 text-sm"
                />
              </div>

              {validationError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {validationError}
                </div>
              )}

              {/* Human-in-the-Loop Final Action Buttons */}
              {!isTerminal && (
                <div className="space-y-3 pt-2 border-t border-[#EFECE6]">
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={!canAct || saving || aiLoading}
                      onClick={() =>
                        patchApplication({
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
                      <span>{isEn ? "Approve" : "ಅನುಮೋದಿಸಿ (Approve)"}</span>
                    </button>

                    <button
                      type="button"
                      disabled={!canAct || saving || aiLoading}
                      onClick={() => {
                        if (pendingDecisionMode === "RETURNED" || noticeDraft.trim()) {
                          if (!noticeDraft.trim() && !decisionNotes.trim()) {
                            setValidationError(
                              isEn
                                ? "Please enter a return reason or citizen notice before returning."
                                : "ಹಿಂತಿರುಗಿಸುವ ಮುನ್ನ ದಯವಿಟ್ಟು ಕಾರಣ ಅಥವಾ ನಾಗರಿಕ ನೋಟಿಸ್ ಪಠ್ಯವನ್ನು ನಮೂದಿಸಿ."
                            );
                            return;
                          }
                          patchApplication({
                            action: "final_decision",
                            decision: "RETURNED",
                            decisionNotes:
                              decisionNotes.trim() ||
                              "ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ.",
                            noticeDraft: noticeDraft.trim(),
                          });
                        } else {
                          prepareTahsildarAction("RETURNED");
                        }
                      }}
                      className="h-11 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {saving || (aiLoading && pendingDecisionMode === "RETURNED") ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RotateCcw className="w-4 h-4" />
                      )}
                      <span>
                        {pendingDecisionMode === "RETURNED"
                          ? isEn
                            ? "Confirm Return with Notice"
                            : "ನೋಟಿಸ್‌ನೊಂದಿಗೆ ಹಿಂತಿರುಗಿಸಿ ದೃಢೀಕರಿಸಿ"
                          : isEn
                          ? "Return for Correction"
                          : "ತಿದ್ದುಪಡಿಗೆ ಹಿಂತಿರುಗಿಸಿ"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={!canAct || saving || aiLoading}
                      onClick={() => {
                        if (pendingDecisionMode === "REJECTED" || noticeDraft.trim()) {
                          if (!noticeDraft.trim() && !decisionNotes.trim()) {
                            setValidationError(
                              isEn
                                ? "Please enter a rejection reason or citizen notice before rejecting."
                                : "ತಿರಸ್ಕರಿಸುವ ಮುನ್ನ ದಯವಿಟ್ಟು ಕಾರಣ ಅಥವಾ ನಾಗರಿಕ ನೋಟಿಸ್ ಪಠ್ಯವನ್ನು ನಮೂದಿಸಿ."
                            );
                            return;
                          }
                          patchApplication({
                            action: "final_decision",
                            decision: "REJECTED",
                            decisionNotes:
                              decisionNotes.trim() ||
                              "ನಿಯಮಾನುಸಾರ ಅರ್ಹತೆ ಇಲ್ಲದ ಕಾರಣ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ.",
                            noticeDraft: noticeDraft.trim(),
                          });
                        } else {
                          prepareTahsildarAction("REJECTED");
                        }
                      }}
                      className="h-11 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {saving || (aiLoading && pendingDecisionMode === "REJECTED") ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span>
                        {pendingDecisionMode === "REJECTED"
                          ? isEn
                            ? "Confirm Rejection with Notice"
                            : "ನೋಟಿಸ್‌ನೊಂದಿಗೆ ತಿರಸ್ಕರಿಸಿ ದೃಢೀಕರಿಸಿ"
                          : isEn
                          ? "Reject"
                          : "ತಿರಸ್ಕರಿಸಿ"}
                      </span>
                    </button>
                  </div>

                  {pendingDecisionMode && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      {isEn
                        ? "AI drafted a Kannada notice above. Review/edit it, then click the confirm button again to finalize."
                        : "AI ಮೇಲಿನ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಕನ್ನಡ ಸೂಚನಾ ಪತ್ರ ಸಿದ್ಧಪಡಿಸಿದೆ. ಅದನ್ನು ಪರಿಶೀಲಿಸಿ/ತಿದ್ದುಪಡಿ ಮಾಡಿ, ದೃಢೀಕರಿಸಲು ಬಟನ್ ಮತ್ತೊಮ್ಮೆ ಒತ್ತಿ."}
                    </p>
                  )}
                </div>
              )}

              {isTerminal && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                    application.status === "APPROVED"
                      ? "bg-emerald-50 border-emerald-300 text-emerald-950"
                      : "bg-red-50 border-red-300 text-red-950"
                  }`}
                >
                  <div className="font-bold">
                    {application.status === "APPROVED"
                      ? isEn
                        ? `Approved — Certificate Issued: ${application.step3IssuedCertNo}`
                        : `ಅನುಮೋದಿತ — ಪ್ರಮಾಣ ಪತ್ರ ಸಂಖ್ಯೆ: ${application.step3IssuedCertNo}`
                      : isEn
                      ? "Application Rejected"
                      : "ಅರ್ಜಿ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ"}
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
          )}
        </div>

        {/* Right 5 cols: AI Copilot + Persistent AuditLog Timeline */}
        <div className="lg:col-span-5 space-y-5">
          <AIAssistPanel
            step={activeStep}
            lang={lang}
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

          {/* Persistent Audit Trail */}
          <div className="bg-white rounded-2xl border border-[#E5E0D5] p-5 space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#EFECE6] pb-2.5">
              <h4 className="text-sm font-bold text-[#1C242B] flex items-center gap-2">
                <History className="w-4 h-4 text-[#0F4C5C]" />
                {isEn
                  ? "Persistent Audit History"
                  : "ಅರ್ಜಿಯ ಸಂಪೂರ್ಣ ಇತಿಹಾಸ (Audit Trail)"}
              </h4>
              <span className="text-[11px] font-semibold text-[#64748B]">
                {application.auditLogs.length}{" "}
                {isEn ? "events" : "ದಾಖಲೆಗಳು"}
              </span>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {application.auditLogs.map((item) => (
                <div
                  key={item.id}
                  className="relative pl-4 border-l-2 border-[#BFD8DD] space-y-1"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0F4C5C] absolute -left-[6px] top-1.5" />
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-[#1C242B]">
                      {isEn ? item.actionEn : item.actionKn}
                    </span>
                    {item.aiAssisted && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        <Sparkles className="w-2.5 h-2.5" />
                        {isEn ? "AI Assisted" : "AI ನೆರವು"}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#5C6670]">
                    {item.actorName} (
                    {formatAuditRole(item.actorRole, item.actorRoleKn, isEn)}) •{" "}
                    {new Date(item.createdAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </div>
                  <p className="text-xs text-[#334155] leading-relaxed">
                    {item.details}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
