"use client";

import React, { useState } from "react";
import { X, PlusCircle } from "lucide-react";
import { CertificateType, LanguageMode } from "@/types/application";
import { CERTIFICATE_META } from "@/lib/constants";

interface NewApplicationModalProps {
  lang: LanguageMode;
  onClose: () => void;
  onCreate: (payload: {
    certificateType: CertificateType;
    applicantName: string;
    fatherOrSpouseName: string;
    mobile: string;
    village: string;
    taluk: string;
    district: string;
    declaredAnnualIncome: number;
    casteCategory?: string;
    yearsOfResidence?: number;
    purposeKn: string;
  }) => Promise<void>;
}

const TALUK_PRESETS = [
  {
    taluk: "ದೇವನಹಳ್ಳಿ",
    talukEn: "Devanahalli",
    district: "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
    districtEn: "Bengaluru Rural",
    village: "ವಿಜಯಪುರ",
    villageEn: "Vijayapura",
  },
  {
    taluk: "ನಂಜನಗೂಡು",
    talukEn: "Nanjangud",
    district: "ಮೈಸೂರು",
    districtEn: "Mysuru",
    village: "ಹುಲ್ಲಹಳ್ಳಿ",
    villageEn: "Hullahalli",
  },
  {
    taluk: "ಕೆ.ಆರ್. ಪೇಟೆ",
    talukEn: "K.R. Pete",
    district: "ಮಂಡ್ಯ",
    districtEn: "Mandya",
    village: "ಕಿಕ್ಕೇರಿ",
    villageEn: "Kikkeri",
  },
];

export default function NewApplicationModal({
  lang,
  onClose,
  onCreate,
}: NewApplicationModalProps) {
  const isEn = lang === "en";
  const [certificateType, setCertificateType] =
    useState<CertificateType>("INCOME");
  const [applicantName, setApplicantName] = useState("");
  const [fatherOrSpouseName, setFatherOrSpouseName] = useState("");
  const [mobile, setMobile] = useState("9845011223");
  const [presetIdx, setPresetIdx] = useState(0);
  const [village, setVillage] = useState(TALUK_PRESETS[0].village);
  const [declaredAnnualIncome, setDeclaredAnnualIncome] = useState("95000");
  const [casteCategory, setCasteCategory] = useState("ಪ್ರವರ್ಗ-2A (ಕುರುಬ)");
  const [yearsOfResidence, setYearsOfResidence] = useState("10");
  const [purposeKn, setPurposeKn] = useState("ಶೈಕ್ಷಣಿಕ ವಿದ್ಯಾರ್ಥಿವೇತನ");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const handlePresetChange = (idx: number) => {
    setPresetIdx(idx);
    setVillage(TALUK_PRESETS[idx].village);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!applicantName.trim()) {
      setFormError(
        isEn
          ? "Please enter the applicant's name."
          : "ದಯವಿಟ್ಟು ಅರ್ಜಿದಾರರ ಹೆಸರನ್ನು ನಮೂದಿಸಿ."
      );
      return;
    }
    const incomeNum = Number(declaredAnnualIncome);
    if (!Number.isFinite(incomeNum) || incomeNum < 0) {
      setFormError(
        isEn
          ? "Please enter a valid non-negative annual income."
          : "ದಯವಿಟ್ಟು ಮಾನ್ಯ ವಾರ್ಷಿಕ ಆದಾಯವನ್ನು ನಮೂದಿಸಿ."
      );
      return;
    }
    setSubmitting(true);
    try {
      await onCreate({
        certificateType,
        applicantName: applicantName.trim(),
        fatherOrSpouseName: fatherOrSpouseName.trim() || "ನಮೂದಿಸಲಾಗಿಲ್ಲ",
        mobile: mobile.trim() || "9845000000",
        village: village.trim() || TALUK_PRESETS[presetIdx].village,
        taluk: TALUK_PRESETS[presetIdx].taluk,
        district: TALUK_PRESETS[presetIdx].district,
        declaredAnnualIncome: incomeNum || 100000,
        casteCategory:
          certificateType === "CASTE_INCOME" ? casteCategory : undefined,
        yearsOfResidence:
          certificateType === "RESIDENCE"
            ? Number(yearsOfResidence) || 5
            : undefined,
        purposeKn: purposeKn.trim() || "ಸರ್ಕಾರಿ ಸೇವೆ",
      });
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : isEn
          ? "Could not register application."
          : "ಅರ್ಜಿ ದಾಖಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#E5E0D5] w-full max-w-lg p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
          <div>
            <h3 className="text-base font-bold text-[#1C242B]">
              {isEn
                ? "Register Citizen Certificate Application"
                : "ಹೊಸ ನಾಗರಿಕ ಅರ್ಜಿ ದಾಖಲಿಸಿ"}
            </h3>
            <p className="text-xs text-[#64748B]">
              {isEn
                ? "Auto-generates dynamic checklist & Sakala SLA deadline"
                : "ಸೇವೆಗೆ ಅನುಗುಣವಾಗಿ ದಾಖಲೆ ಪಟ್ಟಿ ಮತ್ತು ಸಕಾಲ ಗಡುವು ಸ್ವಯಂ ಸಿದ್ಧವಾಗುತ್ತದೆ"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-[#64748B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              {isEn ? "Certificate Service" : "ಪ್ರಮಾಣ ಪತ್ರದ ವಿಧ"}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(["INCOME", "CASTE_INCOME", "RESIDENCE"] as CertificateType[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCertificateType(t)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      certificateType === t
                        ? "bg-[#0F4C5C] text-white border-[#0F4C5C]"
                        : "bg-[#FAF9F6] text-[#1C242B] border-[#D4CFC4]"
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">
                      {isEn ? CERTIFICATE_META[t].en : CERTIFICATE_META[t].kn}
                    </div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        certificateType === t
                          ? "text-amber-200"
                          : "text-[#64748B]"
                      }`}
                    >
                      {CERTIFICATE_META[t].slaDays}d Sakala SLA
                    </div>
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                {isEn ? "Applicant Name *" : "ಅರ್ಜಿದಾರರ ಹೆಸರು *"}
              </label>
              <input
                type="text"
                placeholder={isEn ? "e.g., Shivakumar M." : "ಉದಾ: ಶಿವಕುಮಾರ್ ಎಂ."}
                value={applicantName}
                onChange={(e) => {
                  setApplicantName(e.target.value);
                  if (formError) setFormError("");
                }}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                {isEn ? "Father / Spouse Name" : "ತಂದೆ / ಪತಿ ಹೆಸರು"}
              </label>
              <input
                type="text"
                placeholder={isEn ? "e.g., Mallappa" : "ಉದಾ: ಮಲ್ಲಪ್ಪ"}
                value={fatherOrSpouseName}
                onChange={(e) => setFatherOrSpouseName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                {isEn ? "Taluk & District" : "ತಾಲ್ಲೂಕು / ಜಿಲ್ಲೆ"}
              </label>
              <select
                value={presetIdx}
                onChange={(e) => handlePresetChange(Number(e.target.value))}
                className="w-full h-10 px-2.5 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-xs"
              >
                {TALUK_PRESETS.map((p, idx) => (
                  <option key={p.taluk} value={idx}>
                    {isEn
                      ? `${p.talukEn} (${p.districtEn})`
                      : `${p.taluk} (${p.district})`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                {isEn ? "Village" : "ಗ್ರಾಮ"}
              </label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                {isEn ? "Mobile" : "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ"}
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                {isEn ? "Declared Annual Income (₹)" : "ಘೋಷಿತ ವಾರ್ಷಿಕ ಆದಾಯ (₹)"}
              </label>
              <input
                type="number"
                value={declaredAnnualIncome}
                onChange={(e) => setDeclaredAnnualIncome(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>

            {certificateType === "CASTE_INCOME" ? (
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn ? "Caste / Category" : "ಜಾತಿ / ಪ್ರವರ್ಗ"}
                </label>
                <input
                  type="text"
                  value={casteCategory}
                  onChange={(e) => setCasteCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>
            ) : certificateType === "RESIDENCE" ? (
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn ? "Years of Residence" : "ವಾಸದ ಅವಧಿ (ವರ್ಷಗಳು)"}
                </label>
                <input
                  type="number"
                  value={yearsOfResidence}
                  onChange={(e) => setYearsOfResidence(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  {isEn ? "Purpose" : "ಪ್ರಮಾಣ ಪತ್ರದ ಉದ್ದೇಶ"}
                </label>
                <input
                  type="text"
                  value={purposeKn}
                  onChange={(e) => setPurposeKn(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>
            )}
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-[#D4CFC4] text-xs font-semibold text-[#475569] cursor-pointer"
            >
              {isEn ? "Cancel" : "ರದ್ದು"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>
                {submitting
                  ? isEn
                    ? "Saving..."
                    : "ದಾಖಲಿಸಲಾಗುತ್ತಿದೆ..."
                  : isEn
                  ? "Register Application"
                  : "ಅರ್ಜಿ ದಾಖಲಿಸಿ"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
