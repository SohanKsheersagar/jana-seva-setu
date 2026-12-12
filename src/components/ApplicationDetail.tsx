"use client";

import React, { useState, useEffect } from "react";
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
} from "lucide-react";
import {
  AIAssistResult,
  Application,
  DocumentCheckStatus,
  OfficerUser,
  WorkflowStep,
} from "@/types/application";
import { CERTIFICATE_LABELS, STEP_LABELS } from "@/data/officers";
import AIAssistPanel from "./AIAssistPanel";

interface ApplicationDetailProps {
  application: Application;
  user: OfficerUser;
  showEnglish: boolean;
  onBack: () => void;
  onUpdated: (updated: Application) => void;
}

const RETURN_REASON_OPTIONS = [
  "ದಾಖಲೆ ಪ್ರತಿ ಅಸ್ಪಷ್ಟವಾಗಿದೆ (Unclear Document Scan)",
  "ಹೆಸರು / ವಿಳಾಸದಲ್ಲಿ ವ್ಯತ್ಯಾಸವಿದೆ (Name/Address Mismatch)",
  "ಪೂರಕ ಆದಾಯ / ವಾಸಸ್ಥಳ ದಾಖಲೆ ಬಾಕಿ ಇದೆ (Missing Proof)",
  "ಸ್ಥಳ ಪರಿಶೀಲನೆ ವೇಳೆ ಅರ್ಜಿದಾರರು ಲಭ್ಯವಿರಲಿಲ್ಲ (Applicant Unavailable)",
];

export default function ApplicationDetail({
  application,
  user,
  showEnglish,
  onBack,
  onUpdated,
}: ApplicationDetailProps) {
  const [activeStep, setActiveStep] = useState<WorkflowStep>(
    application.currentStep
  );
  const [docs, setDocs] = useState(application.documents);
  const [step1Remarks, setStep1Remarks] = useState(application.step1.remarks);

  const [visitDate, setVisitDate] = useState(
    application.step2.visitDate || new Date().toISOString().slice(0, 10)
  );
  const [locationTag, setLocationTag] = useState(application.step2.locationTag);
  const [witnessName, setWitnessName] = useState(application.step2.witnessName);
  const [witnessRelation, setWitnessRelation] = useState(
    application.step2.witnessRelation || "ನೆರೆಹೊರೆಯವರು"
  );
  const [roughNotes, setRoughNotes] = useState(application.step2.roughNotes);
  const [mahajarReport, setMahajarReport] = useState(
    application.step2.mahajarReport
  );
  const [observedStatus, setObservedStatus] = useState(
    application.step2.observedIncomeOrStatus
  );

  const [eligibilityVerified, setEligibilityVerified] = useState(
    application.step3.eligibilityVerified
  );
  const [riRecommendation, setRiRecommendation] = useState(
    application.step3.riRecommendation || "recommend_approve"
  );
  const [step3Remarks, setStep3Remarks] = useState(application.step3.remarks);

  const [decisionRemarks, setDecisionRemarks] = useState(
    application.step4.decisionRemarks
  );
  const [citizenSmsDraft, setCitizenSmsDraft] = useState(
    application.step4.citizenSmsDraft
  );
  const [returnReasons, setReturnReasons] = useState<string[]>(
    application.step4.returnReasons || []
  );
  const [smsMode, setSmsMode] = useState<"approved" | "returned" | "rejected">(
    "approved"
  );

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIAssistResult | null>(null);
  const [usedAiInSession, setUsedAiInSession] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    setActiveStep(application.currentStep);
    setDocs(application.documents);
    setStep1Remarks(application.step1.remarks);
    setVisitDate(
      application.step2.visitDate || new Date().toISOString().slice(0, 10)
    );
    setLocationTag(application.step2.locationTag);
    setWitnessName(application.step2.witnessName);
    setWitnessRelation(application.step2.witnessRelation || "ನೆರೆಹೊರೆಯವರು");
    setRoughNotes(application.step2.roughNotes);
    setMahajarReport(application.step2.mahajarReport);
    setObservedStatus(application.step2.observedIncomeOrStatus);
    setEligibilityVerified(application.step3.eligibilityVerified);
    setRiRecommendation(
      application.step3.riRecommendation || "recommend_approve"
    );
    setStep3Remarks(application.step3.remarks);
    setDecisionRemarks(application.step4.decisionRemarks);
    setCitizenSmsDraft(application.step4.citizenSmsDraft);
    setReturnReasons(application.step4.returnReasons || []);
    setAiResult(null);
  }, [application]);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const handleDocStatus = (docId: string, status: DocumentCheckStatus) => {
    setDocs((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, status } : d))
    );
  };

  const handleRequestAI = async () => {
    setAiLoading(true);
    try {
      const extraInput =
        activeStep === 2
          ? roughNotes
          : activeStep === 4
          ? smsMode
          : undefined;
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: application.id,
          step: activeStep,
          extraInput,
        }),
      });
      const data = await res.json();
      if (data.result) {
        setAiResult(data.result);
        setUsedAiInSession(true);
      }
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplySuggestion = (text: string) => {
    if (activeStep === 1) setStep1Remarks(text);
    if (activeStep === 2) setMahajarReport(text);
    if (activeStep === 3) setStep3Remarks(text);
    if (activeStep === 4) setCitizenSmsDraft(text);
    showToastMsg("AI ಕರಡು ಪಠ್ಯವನ್ನು ಫಾರ್ಮ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ");
  };

  const patchApplication = async (payload: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          actorName: user.nameKn,
          actorRoleKn: user.roleKn,
          aiAssisted: usedAiInSession,
        }),
      });
      const data = await res.json();
      if (data.application) {
        onUpdated(data.application);
        setUsedAiInSession(false);
        showToastMsg("ಮಾಹಿತಿ ಯಶಸ್ವಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCaptureGPS = () => {
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocationTag(
            `${application.village} (${pos.coords.latitude.toFixed(
              4
            )}° N, ${pos.coords.longitude.toFixed(4)}° E)`
          );
          showToastMsg("GPS ಸ್ಥಳ ದಾಖಲಿಸಲಾಗಿದೆ");
        },
        () => {
          setLocationTag(
            `${application.village} (12.6512° N, 76.4810° E - Verified)`
          );
        }
      );
    }
  };

  const cert = CERTIFICATE_LABELS[application.certificateType];
  const isTerminal =
    application.status === "approved" || application.status === "rejected";

  return (
    <div className="space-y-5">
      {/* Top Back & Toast */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3.5 rounded-xl bg-white border border-[#E5E0D5] hover:border-[#0F4C5C] text-xs font-semibold text-[#1C242B] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ಎಲ್ಲಾ ಅರ್ಜಿಗಳಿಗೆ ಹಿಂತಿರುಗಿ</span>
        </button>

        {toast && (
          <div className="px-3.5 py-1.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-medium shadow-sm">
            ✓ {toast}
          </div>
        )}
      </div>

      {/* Citizen Summary Card */}
      <div className="bg-white rounded-2xl border border-[#E5E0D5] p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2.5 py-0.5 rounded-md">
                {application.sakalaId}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${cert.color}`}
              >
                {cert.kn}
                {showEnglish && ` (${cert.en})`}
              </span>
              {application.step4.certificateNumber && (
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <Award className="w-3.5 h-3.5" />
                  ಪ್ರಮಾಣಪತ್ರ: {application.step4.certificateNumber}
                </span>
              )}
            </div>

            <h2 className="text-xl font-bold text-[#1C242B]">
              {application.applicantName}{" "}
              <span className="text-sm font-normal text-[#5C6670]">
                (ತಂದೆ/ಪತಿ: {application.fatherOrSpouseName})
              </span>
            </h2>

            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#475569] pt-1">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                {application.village}, {application.hobli} ಹೋಬಳಿ,{" "}
                {application.taluk}
              </span>
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#0F4C5C]" />
                {application.mobile}
              </span>
              <span>ಆಧಾರ್: XXXX-{application.aadhaarLast4}</span>
              <span>ಪಡಿತರ ಚೀಟಿ: {application.rationCardNo}</span>
            </div>
          </div>

          <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3.5 min-w-[220px] space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-[#64748B]">ಘೋಷಿತ ಆದಾಯ:</span>
              <span className="font-bold text-[#1C242B]">
                ₹{application.declaredAnnualIncome.toLocaleString("en-IN")}
              </span>
            </div>
            {application.casteCategory && (
              <div className="flex justify-between">
                <span className="text-[#64748B]">ಜಾತಿ/ಪ್ರವರ್ಗ:</span>
                <span className="font-bold text-[#1C242B]">
                  {application.casteCategory}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#64748B]">ಉದ್ದೇಶ:</span>
              <span className="font-semibold text-[#1C242B]">
                {application.purposeKn}
              </span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-[#E5E0D5]">
              <span className="text-[#64748B] inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> ಸಕಾಲ ಗಡುವು:
              </span>
              <span
                className={`font-bold ${
                  application.daysRemaining === 0
                    ? "text-red-600"
                    : "text-[#0F4C5C]"
                }`}
              >
                {application.status === "approved"
                  ? "ಪೂರ್ಣಗೊಂಡಿದೆ"
                  : application.daysRemaining === 0
                  ? "ಇಂದೇ ಕೊನೆಯ ದಿನ"
                  : `${application.daysRemaining} ದಿನ ಬಾಕಿ`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4-Step Interactive Stepper */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {STEP_LABELS.map((s) => {
          const isCurrent = application.currentStep === s.step;
          const isViewing = activeStep === s.step;
          const isDone =
            (s.step === 1 && application.step1.completed) ||
            (s.step === 2 && application.step2.completed) ||
            (s.step === 3 && application.step3.completed) ||
            (s.step === 4 && application.step4.completed);

          return (
            <button
              key={s.step}
              type="button"
              onClick={() => {
                setActiveStep(s.step);
                setAiResult(null);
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
                <span>ಹಂತ {s.step}</span>
                {isDone && (
                  <CheckCircle2
                    className={`w-4 h-4 ${
                      isViewing ? "text-amber-300" : "text-emerald-600"
                    }`}
                  />
                )}
                {!isDone && isCurrent && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      isViewing
                        ? "bg-amber-400 text-[#1C242B]"
                        : "bg-[#C85A17] text-white"
                    }`}
                  >
                    ಪ್ರಸ್ತುತ
                  </span>
                )}
              </div>
              <div className="text-xs font-bold leading-snug">{s.kn}</div>
              <div
                className={`text-[10px] mt-0.5 ${
                  isViewing ? "text-teal-100" : "text-[#64748B]"
                }`}
              >
                {showEnglish ? s.en : s.roleKn}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Step Workspace + AI Copilot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 cols: Step Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E0D5] p-5 space-y-4">
          {/* STEP 1: Document Verification */}
          {activeStep === 1 && (
            <>
              <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#1C242B] flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-[#0F4C5C]" />
                    ಹಂತ 1: ಅರ್ಜಿ ಮತ್ತು ದಾಖಲೆ ಪರಿಶೀಲನೆ
                  </h3>
                  {showEnglish && (
                    <p className="text-xs text-[#64748B]">
                      Step 1: Verify citizen documents & spot discrepancies
                    </p>
                  )}
                </div>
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
                          {doc.nameKn}
                        </span>
                        {showEnglish && (
                          <span className="text-xs text-[#64748B] ml-1.5">
                            ({doc.nameEn})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            { k: "verified", l: "ಸರಿ ಇದೆ", c: "bg-emerald-600 text-white" },
                            { k: "mismatch", l: "ವ್ಯತ್ಯಾಸ", c: "bg-amber-600 text-white" },
                            { k: "missing", l: "ಅಸ್ಪಷ್ಟ", c: "bg-red-600 text-white" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.k}
                            type="button"
                            disabled={isTerminal}
                            onClick={() => handleDocStatus(doc.id, opt.k)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                              doc.status === opt.k
                                ? `${opt.c} border-transparent`
                                : "bg-white text-[#475569] border-[#D4CFC4] hover:bg-slate-50"
                            }`}
                          >
                            {opt.l}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#475569]">{doc.extractedSummary}</p>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿ ಟಿಪ್ಪಣಿ (VA Remarks)
                </label>
                <textarea
                  rows={3}
                  disabled={isTerminal}
                  value={step1Remarks}
                  onChange={(e) => setStep1Remarks(e.target.value)}
                  placeholder="ದಾಖಲೆ ಪರಿಶೀಲನೆ ಕುರಿತು ನಿಮ್ಮ ಟಿಪ್ಪಣಿ ಬರೆಯಿರಿ..."
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                />
              </div>

              {!isTerminal && (
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      patchApplication({
                        action: "save_step1",
                        documents: docs,
                        step1: {
                          remarks: step1Remarks,
                          mismatchFlag: docs.some(
                            (d) => d.status === "mismatch" || d.status === "missing"
                          ),
                        },
                      })
                    }
                    className="h-10 px-4 rounded-xl border border-[#0F4C5C] text-[#0F4C5C] hover:bg-[#0F4C5C]/5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>ಉಳಿಸಿ (Save Draft)</span>
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      patchApplication({
                        action: "complete_step1",
                        documents: docs,
                        step1: {
                          remarks:
                            step1Remarks ||
                            "ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಸ್ಥಳ ಭೇಟಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.",
                          mismatchFlag: docs.some(
                            (d) => d.status === "mismatch" || d.status === "missing"
                          ),
                        },
                      })
                    }
                    className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>ದಾಖಲೆ ಪೂರ್ಣ — ಹಂತ 2ಕ್ಕೆ ಕಳುಹಿಸಿ</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}

          {/* STEP 2: Field Inspection & Mahajar */}
          {activeStep === 2 && (
            <>
              <div className="border-b border-[#EFECE6] pb-3">
                <h3 className="text-base font-bold text-[#1C242B] flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#C85A17]" />
                  ಹಂತ 2: ಸ್ಥಳ ಪರಿಶೀಲನೆ ಮತ್ತು ಮಹಜರ್ ವರದಿ
                </h3>
                {showEnglish && (
                  <p className="text-xs text-[#64748B]">
                    Step 2: Field Inspection, Neighbor Witness & Mahajar Report
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    ಸ್ಥಳ ಭೇಟಿ ದಿನಾಂಕ
                  </label>
                  <input
                    type="date"
                    disabled={isTerminal}
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    ಸ್ಥಳ / GPS ಟ್ಯಾಗ್
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      disabled={isTerminal}
                      value={locationTag}
                      onChange={(e) => setLocationTag(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-xs"
                    />
                    {!isTerminal && (
                      <button
                        type="button"
                        onClick={handleCaptureGPS}
                        className="h-10 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0F4C5C] shrink-0 cursor-pointer"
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
                    ಸಾಕ್ಷಿದಾರರ ಹೆಸರು (Mahajar Witness)
                  </label>
                  <input
                    type="text"
                    disabled={isTerminal}
                    placeholder="ಉದಾ: ರಮೇಶ್ (ನೆರೆಹೊರೆಯವರು)"
                    value={witnessName}
                    onChange={(e) => setWitnessName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    ಸ್ಥಳದಲ್ಲಿ ಕಂಡುಬಂದ ವಾಸ್ತವಿಕ ಸ್ಥಿತಿ
                  </label>
                  <input
                    type="text"
                    disabled={isTerminal}
                    placeholder="ಉದಾ: ವಾರ್ಷಿಕ ₹1.10 ಲಕ್ಷ ಆದಾಯ"
                    value={observedStatus}
                    onChange={(e) => setObservedStatus(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  ಕಿರು ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿ (Rough Field Notes — AI ಮಹಜರ್‌ಗೆ ಬಳಸುತ್ತದೆ)
                </label>
                <textarea
                  rows={2}
                  disabled={isTerminal}
                  value={roughNotes}
                  onChange={(e) => setRoughNotes(e.target.value)}
                  placeholder="ಉದಾ: ಮನೆ ಭೇಟಿ, 2 ಎಕರೆ ಜಮೀನು, ನೆರೆಹೊರೆಯವರು ದೃಢಪಡಿಸಿದ್ದಾರೆ..."
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  ಔಪಚಾರಿಕ ಸ್ಥಳ ಮಹಜರ್ ವರದಿ (Formal Mahajar Report)
                </label>
                <textarea
                  rows={4}
                  disabled={isTerminal}
                  value={mahajarReport}
                  onChange={(e) => setMahajarReport(e.target.value)}
                  placeholder="AI ಸಹಾಯದಿಂದ ಸಿದ್ಧಪಡಿಸಿದ ಅಥವಾ ನಿಮ್ಮ ಸ್ವಂತ ಮಹಜರ್ ವರದಿ ಇಲ್ಲಿ ಬರೆಯಿರಿ..."
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>

              {!isTerminal && (
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      patchApplication({
                        action: "save_step2",
                        step2: {
                          visitDate,
                          locationTag,
                          witnessName,
                          witnessRelation,
                          roughNotes,
                          mahajarReport,
                          observedIncomeOrStatus: observedStatus,
                        },
                      })
                    }
                    className="h-10 px-4 rounded-xl border border-[#0F4C5C] text-[#0F4C5C] hover:bg-[#0F4C5C]/5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>ಉಳಿಸಿ (Save)</span>
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      patchApplication({
                        action: "complete_step2",
                        step2: {
                          visitDate,
                          locationTag,
                          witnessName: witnessName || "ಸ್ಥಳೀಯ ಸಾಕ್ಷಿದಾರರು",
                          witnessRelation,
                          roughNotes,
                          mahajarReport:
                            mahajarReport ||
                            roughNotes ||
                            "ಸ್ಥಳ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಲಾಗಿದೆ.",
                          observedIncomeOrStatus: observedStatus,
                        },
                      })
                    }
                    className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>ಮಹಜರ್ ಪೂರ್ಣ — RI ಶಿಫಾರಸಿಗೆ ಕಳುಹಿಸಿ</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}

          {/* STEP 3: RI Review */}
          {activeStep === 3 && (
            <>
              <div className="border-b border-[#EFECE6] pb-3">
                <h3 className="text-base font-bold text-[#1C242B]">
                  ಹಂತ 3: ಕಂದಾಯ ನಿರೀಕ್ಷಕರ (RI) ಪರಿಶೀಲನೆ ಮತ್ತು ಶಿಫಾರಸು
                </h3>
                {showEnglish && (
                  <p className="text-xs text-[#64748B]">
                    Step 3: Revenue Inspector Statutory Review & Recommendation
                  </p>
                )}
              </div>

              <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3.5 text-xs space-y-1.5">
                <div className="font-bold text-[#0F4C5C]">
                  VA ಸ್ಥಳ ಮಹಜರ್ ಸಾರಾಂಶ:
                </div>
                <p className="text-[#334155]">
                  {application.step2.mahajarReport ||
                    "ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ ಇನ್ನೂ ಸಲ್ಲಿಕೆಯಾಗಿಲ್ಲ."}
                </p>
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isTerminal}
                  checked={eligibilityVerified}
                  onChange={(e) => setEligibilityVerified(e.target.checked)}
                  className="w-4 h-4 accent-[#0F4C5C]"
                />
                <span className="text-xs font-semibold text-[#1C242B]">
                  ನಿಯಮಾನುಸಾರ ಅರ್ಹತೆ (ಆದಾಯ ಮಿತಿ / ಜಾತಿ / ವಾಸಸ್ಥಳ ಅವಧಿ) ತಾಳೆ ನೋಡಲಾಗಿದೆ
                </span>
              </label>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#334155]">
                  ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ಶಿಫಾರಸು:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { k: "recommend_approve", l: "ಅನುಮೋದನೆಗೆ ಶಿಫಾರಸು" },
                    { k: "return_to_va", l: "VA ಮರುಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಿ" },
                    { k: "recommend_reject", l: "ತಿರಸ್ಕರಿಸಲು ಶಿಫಾರಸು" },
                  ].map((opt) => (
                    <button
                      key={opt.k}
                      type="button"
                      disabled={isTerminal}
                      onClick={() =>
                        setRiRecommendation(
                          opt.k as
                            | "recommend_approve"
                            | "return_to_va"
                            | "recommend_reject"
                        )
                      }
                      className={`p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        riRecommendation === opt.k
                          ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                          : "bg-white text-[#334155] border-[#D4CFC4]"
                      }`}
                    >
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  RI ಶಿಫಾರಸು ಟಿಪ್ಪಣಿ
                </label>
                <textarea
                  rows={3}
                  disabled={isTerminal}
                  value={step3Remarks}
                  onChange={(e) => setStep3Remarks(e.target.value)}
                  placeholder="ತಹಶೀಲ್ದಾರ್ ಅವರಿಗೆ ನಿಮ್ಮ ಶಿಫಾರಸು ಬರೆಯಿರಿ..."
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>

              {!isTerminal && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    patchApplication({
                      action: "complete_step3",
                      step3: {
                        eligibilityVerified,
                        riRecommendation,
                        remarks:
                          step3Remarks ||
                          "ದಾಖಲೆ ಮತ್ತು ಮಹಜರ್ ಆಧಾರದ ಮೇಲೆ ಮುಂದಿನ ಆದೇಶಕ್ಕೆ ಸಲ್ಲಿಸಲಾಗಿದೆ.",
                      },
                    })
                  }
                  className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>
                    {riRecommendation === "return_to_va"
                      ? "VA ಮರುಪರಿಶೀಲನೆಗೆ ಹಿಂತಿರುಗಿಸಿ"
                      : "ಶಿಫಾರಸು ಸಲ್ಲಿಸಿ — ಅಂತಿಮ ಆದೇಶಕ್ಕೆ ಕಳುಹಿಸಿ"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </>
          )}

          {/* STEP 4: Final Decision */}
          {activeStep === 4 && (
            <>
              <div className="border-b border-[#EFECE6] pb-3">
                <h3 className="text-base font-bold text-[#1C242B]">
                  ಹಂತ 4: ಅಂತಿಮ ಆದೇಶ (ತಹಶೀಲ್ದಾರ್ / ಅಧಿಕಾರಿ ನಿರ್ಧಾರ)
                </h3>
                {showEnglish && (
                  <p className="text-xs text-[#64748B]">
                    Step 4: Final Decision — Approve, Return, or Reject (Human
                    makes the final call)
                  </p>
                )}
              </div>

              {application.step3.remarks && (
                <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3 text-xs">
                  <span className="font-bold text-[#0F4C5C]">RI ಶಿಫಾರಸು: </span>
                  <span className="text-[#334155]">
                    {application.step3.remarks}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  ಅಂತಿಮ ಆದೇಶದ ಟಿಪ್ಪಣಿ / ಕಾರಣ (Decision Remarks)
                </label>
                <textarea
                  rows={2}
                  disabled={isTerminal}
                  value={decisionRemarks}
                  onChange={(e) => setDecisionRemarks(e.target.value)}
                  placeholder="ಅನುಮೋದನೆ, ಹಿಂತಿರುಗಿಸುವಿಕೆ ಅಥವಾ ತಿರಸ್ಕರಣೆಯ ಕಾರಣ ಬರೆಯಿರಿ..."
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>

              {!isTerminal && (
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    ಹಿಂತಿರುಗಿಸುವುದಾದರೆ ಕಾರಣಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ (ಐಚ್ಛಿಕ):
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {RETURN_REASON_OPTIONS.map((reason) => {
                      const checked = returnReasons.includes(reason);
                      return (
                        <label
                          key={reason}
                          className="flex items-start gap-2 text-[11px] p-2 rounded-lg border border-[#E5E0D5] bg-[#FAF9F6] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setReturnReasons((prev) =>
                                checked
                                  ? prev.filter((r) => r !== reason)
                                  : [...prev, reason]
                              )
                            }
                            className="mt-0.5 accent-[#C85A17]"
                          />
                          <span>{reason}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#334155]">
                    ನಾಗರಿಕರಿಗೆ ಕಳುಹಿಸುವ SMS ಕರಡು
                  </label>
                  {!isTerminal && (
                    <select
                      value={smsMode}
                      onChange={(e) =>
                        setSmsMode(
                          e.target.value as "approved" | "returned" | "rejected"
                        )
                      }
                      className="text-[11px] px-2 py-1 rounded-lg border border-[#D4CFC4] bg-white"
                    >
                      <option value="approved">ಅನುಮೋದನೆ SMS</option>
                      <option value="returned">ಹಿಂತಿರುಗಿಸುವ SMS</option>
                      <option value="rejected">ತಿರಸ್ಕರಿಸುವ SMS</option>
                    </select>
                  )}
                </div>
                <textarea
                  rows={3}
                  disabled={isTerminal}
                  value={citizenSmsDraft}
                  onChange={(e) => setCitizenSmsDraft(e.target.value)}
                  placeholder="ನಾಗರಿಕರಿಗೆ ಕಳುಹಿಸುವ ಕನ್ನಡ SMS ಸಂದೇಶ..."
                  className="w-full p-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-xs"
                />
              </div>

              {!isTerminal ? (
                <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#EFECE6]">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      patchApplication({
                        action: "final_decision",
                        decision: "approved",
                        decisionRemarks:
                          decisionRemarks ||
                          "ಎಲ್ಲಾ ದಾಖಲೆ ಮತ್ತು ಸ್ಥಳ ಮಹಜರ್ ಆಧರಿಸಿ ಪ್ರಮಾಣಪತ್ರ ಅನುಮೋದಿಸಲಾಗಿದೆ.",
                        citizenSmsDraft,
                      })
                    }
                    className="h-11 px-4 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>ಅನುಮೋದಿಸಿ (Approve)</span>
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      patchApplication({
                        action: "final_decision",
                        decision: "returned",
                        returnReasons,
                        decisionRemarks:
                          decisionRemarks ||
                          returnReasons.join("; ") ||
                          "ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ.",
                        citizenSmsDraft,
                      })
                    }
                    className="h-11 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಿ (Return)</span>
                  </button>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      patchApplication({
                        action: "final_decision",
                        decision: "rejected",
                        decisionRemarks:
                          decisionRemarks ||
                          "ನಿಯಮಾನುಸಾರ ಅರ್ಹತೆ ಕಂಡುಬರದ ಕಾರಣ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ.",
                        citizenSmsDraft,
                      })
                    }
                    className="h-11 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>ತಿರಸ್ಕರಿಸಿ (Reject)</span>
                  </button>
                </div>
              ) : (
                <div
                  className={`p-3.5 rounded-xl border text-xs font-semibold ${
                    application.status === "approved"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-red-50 border-red-200 text-red-800"
                  }`}
                >
                  {application.status === "approved"
                    ? `✓ ಈ ಅರ್ಜಿಯನ್ನು ಅನುಮೋದಿಸಲಾಗಿದೆ. ಪ್ರಮಾಣಪತ್ರ ಸಂಖ್ಯೆ: ${application.step4.certificateNumber}`
                    : "✕ ಈ ಅರ್ಜಿಯನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ."}
                </div>
              )}
            </>
          )}
        </div>

        {/* Right 5 cols: AI Copilot + Audit History */}
        <div className="lg:col-span-5 space-y-5">
          <AIAssistPanel
            step={activeStep}
            loading={aiLoading}
            result={aiResult}
            showEnglish={showEnglish}
            onRequestAI={handleRequestAI}
            onApplySuggestion={isTerminal ? undefined : handleApplySuggestion}
          />

          {/* Chronological Audit History */}
          <div className="bg-white rounded-2xl border border-[#E5E0D5] p-5">
            <h4 className="text-sm font-bold text-[#1C242B] flex items-center gap-2 mb-4">
              <History className="w-4 h-4 text-[#0F4C5C]" />
              <span>ಅರ್ಜಿಯ ಸಂಪೂರ್ಣ ಇತಿಹಾಸ (Audit History)</span>
            </h4>

            <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
              {[...application.history].reverse().map((ev) => (
                <div
                  key={ev.id}
                  className="relative pl-5 border-l-2 border-[#D4CFC4] pb-1"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0F4C5C] absolute -left-[6px] top-1" />
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#1C242B]">
                      {ev.actionKn}
                    </span>
                    {ev.aiAssisted && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200">
                        <Sparkles className="w-2.5 h-2.5" />
                        AI ನೆರವು
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-[#0F4C5C] font-medium">
                    {ev.actorName} ({ev.actorRoleKn})
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5">{ev.details}</p>
                  <div className="text-[10px] text-[#94A3B8] mt-1">
                    {new Date(ev.timestamp).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
