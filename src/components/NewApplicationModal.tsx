"use client";

import React, { useState } from "react";
import { X, PlusCircle } from "lucide-react";
import { CertificateType } from "@/types/application";

interface NewApplicationModalProps {
  onClose: () => void;
  onCreate: (data: {
    certificateType: CertificateType;
    applicantName: string;
    fatherOrSpouseName: string;
    mobile: string;
    village: string;
    declaredAnnualIncome: number;
    casteCategory?: string;
    yearsOfResidence?: number;
    purposeKn: string;
  }) => Promise<void>;
}

export default function NewApplicationModal({
  onClose,
  onCreate,
}: NewApplicationModalProps) {
  const [certificateType, setCertificateType] =
    useState<CertificateType>("income");
  const [applicantName, setApplicantName] = useState("");
  const [fatherOrSpouseName, setFatherOrSpouseName] = useState("");
  const [mobile, setMobile] = useState("9845112233");
  const [village, setVillage] = useState("ಕಿಕ್ಕೇರಿ");
  const [declaredAnnualIncome, setDeclaredAnnualIncome] = useState("110000");
  const [casteCategory, setCasteCategory] = useState("ಪ್ರವರ್ಗ-2A (ಕುರುಬ)");
  const [yearsOfResidence, setYearsOfResidence] = useState("10");
  const [purposeKn, setPurposeKn] = useState("ಶೈಕ್ಷಣಿಕ ವಿದ್ಯಾರ್ಥಿವೇತನ");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim()) return;
    setSubmitting(true);
    try {
      await onCreate({
        certificateType,
        applicantName: applicantName.trim(),
        fatherOrSpouseName: fatherOrSpouseName.trim() || "ನಮೂದಿಸಲಾಗಿಲ್ಲ",
        mobile: mobile.trim(),
        village: village.trim() || "ಕಿಕ್ಕೇರಿ",
        declaredAnnualIncome: Number(declaredAnnualIncome) || 110000,
        casteCategory: certificateType === "caste" ? casteCategory : undefined,
        yearsOfResidence:
          certificateType === "domicile" ? Number(yearsOfResidence) : undefined,
        purposeKn: purposeKn.trim() || "ಸರ್ಕಾರಿ ಸೇವೆ",
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 border border-[#E5E0D5] shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-[#1C242B]">
            ಹೊಸ ಪ್ರಮಾಣಪತ್ರ ಅರ್ಜಿ ದಾಖಲಿಸಿ
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5 text-[#64748B]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              ಪ್ರಮಾಣಪತ್ರದ ವಿಧ
            </label>
            <select
              value={certificateType}
              onChange={(e) =>
                setCertificateType(e.target.value as CertificateType)
              }
              className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
            >
              <option value="income">ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ (Income)</option>
              <option value="caste">ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ (Caste)</option>
              <option value="domicile">ನಿವಾಸ ಪ್ರಮಾಣಪತ್ರ (Domicile)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                ಅರ್ಜಿದಾರರ ಹೆಸರು *
              </label>
              <input
                type="text"
                required
                placeholder="ಉದಾ: ಶಿವಕುಮಾರ್ ಎಸ್."
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                ತಂದೆ / ಪತಿಯ ಹೆಸರು
              </label>
              <input
                type="text"
                placeholder="ಉದಾ: ಸಿದ್ದಪ್ಪ"
                value={fatherOrSpouseName}
                onChange={(e) => setFatherOrSpouseName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                ಗ್ರಾಮ (Village)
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
                ಮೊಬೈಲ್ ಸಂಖ್ಯೆ
              </label>
              <input
                type="text"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1">
                ವಾರ್ಷಿಕ ಆದಾಯ (₹)
              </label>
              <input
                type="number"
                value={declaredAnnualIncome}
                onChange={(e) => setDeclaredAnnualIncome(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
              />
            </div>

            {certificateType === "caste" && (
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  ಜಾತಿ / ಪ್ರವರ್ಗ
                </label>
                <input
                  type="text"
                  value={casteCategory}
                  onChange={(e) => setCasteCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>
            )}

            {certificateType === "domicile" && (
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  ವಾಸದ ಅವಧಿ (ವರ್ಷಗಳು)
                </label>
                <input
                  type="number"
                  value={yearsOfResidence}
                  onChange={(e) => setYearsOfResidence(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1">
              ಉದ್ದೇಶ (Purpose)
            </label>
            <input
              type="text"
              value={purposeKn}
              onChange={(e) => setPurposeKn(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-[#D4CFC4] text-xs font-semibold text-[#475569] hover:bg-slate-50 cursor-pointer"
            >
              ರದ್ದುಗೊಳಿಸಿ
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-4 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{submitting ? "ದಾಖಲಾಗುತ್ತಿದೆ..." : "ಅರ್ಜಿ ದಾಖಲಿಸಿ"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
