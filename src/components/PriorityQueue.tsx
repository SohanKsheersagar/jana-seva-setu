"use client";

import React from "react";
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  RotateCcw,
  Search,
  Flame,
} from "lucide-react";
import { Application, CertificateType } from "@/types/application";
import { CERTIFICATE_LABELS } from "@/data/officers";

interface PriorityQueueProps {
  applications: Application[];
  statusFilter: string;
  typeFilter: string;
  searchQuery: string;
  showEnglish: boolean;
  onStatusFilter: (val: string) => void;
  onTypeFilter: (val: string) => void;
  onSearchChange: (val: string) => void;
  onSelectApp: (app: Application) => void;
}

export default function PriorityQueue({
  applications,
  statusFilter,
  typeFilter,
  searchQuery,
  showEnglish,
  onStatusFilter,
  onTypeFilter,
  onSearchChange,
  onSelectApp,
}: PriorityQueueProps) {
  const pendingCount = applications.filter(
    (a) => a.status === "pending" || a.status === "in_progress"
  ).length;
  const urgentApps = applications.filter(
    (a) =>
      (a.status === "pending" || a.status === "in_progress") &&
      (a.daysRemaining <= 1 || a.step1.mismatchFlag)
  );
  const returnedCount = applications.filter((a) => a.status === "returned").length;
  const approvedCount = applications.filter((a) => a.status === "approved").length;

  return (
    <div className="space-y-5">
      {/* KPI Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onStatusFilter("active")}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "active"
              ? "bg-white border-[#0F4C5C] ring-2 ring-[#0F4C5C]/20"
              : "bg-white border-[#E5E0D5] hover:border-[#C4BEB2]"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-[#5C6670]">
              ಬಾಕಿ / ಪ್ರಗತಿಯಲ್ಲಿ
            </span>
            <Clock className="w-4 h-4 text-[#0F4C5C]" />
          </div>
          <div className="text-2xl font-bold text-[#1C242B]">{pendingCount}</div>
          {showEnglish && (
            <div className="text-[11px] text-[#64748B]">Pending / Active</div>
          )}
        </button>

        <button
          type="button"
          onClick={() => onStatusFilter("urgent")}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "urgent"
              ? "bg-amber-50 border-amber-500 ring-2 ring-amber-500/20"
              : "bg-white border-[#E5E0D5] hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-amber-800">
              ತುರ್ತು ಗಮನಕ್ಕೆ
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-amber-900">
            {urgentApps.length}
          </div>
          {showEnglish && (
            <div className="text-[11px] text-amber-700">Needs Attention First</div>
          )}
        </button>

        <button
          type="button"
          onClick={() => onStatusFilter("returned")}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "returned"
              ? "bg-orange-50 border-orange-500 ring-2 ring-orange-500/20"
              : "bg-white border-[#E5E0D5] hover:border-orange-300"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-orange-800">
              ಹಿಂತಿರುಗಿಸಿದವು
            </span>
            <RotateCcw className="w-4 h-4 text-orange-600" />
          </div>
          <div className="text-2xl font-bold text-orange-900">
            {returnedCount}
          </div>
          {showEnglish && (
            <div className="text-[11px] text-orange-700">Returned for Fix</div>
          )}
        </button>

        <button
          type="button"
          onClick={() => onStatusFilter("approved")}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "approved"
              ? "bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20"
              : "bg-white border-[#E5E0D5] hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-semibold text-emerald-800">
              ಅನುಮೋದಿತ
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-900">
            {approvedCount}
          </div>
          {showEnglish && (
            <div className="text-[11px] text-emerald-700">Approved</div>
          )}
        </button>
      </div>

      {/* Needs Attention First Strip */}
      {urgentApps.length > 0 && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-900 mb-3">
            <Flame className="w-4 h-4 text-[#C85A17]" />
            <span>
              ಮೊದಲು ಗಮನಿಸಬೇಕಾದ ಅರ್ಜಿಗಳು (ಸಕಾಲ ಗಡುವು / ದಾಖಲೆ ಎಚ್ಚರಿಕೆ)
            </span>
            {showEnglish && (
              <span className="text-xs font-normal text-amber-800">
                — Needs Attention First
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {urgentApps.slice(0, 3).map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => onSelectApp(app)}
                className="text-left bg-white/90 hover:bg-white p-3 rounded-xl border border-amber-200/80 hover:border-[#C85A17] transition-all shadow-xs cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-[#1C242B] truncate">
                    {app.applicantName}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      app.daysRemaining === 0
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {app.daysRemaining === 0
                      ? "ಇಂದೇ ಗಡುವು!"
                      : `${app.daysRemaining} ದಿನ ಬಾಕಿ`}
                  </span>
                </div>
                <div className="text-[11px] text-[#475569] truncate">
                  {CERTIFICATE_LABELS[app.certificateType].kn} • {app.village}
                </div>
                <div className="text-[11px] text-[#C85A17] font-medium mt-1 truncate">
                  {app.priorityReasonKn || `ಹಂತ ${app.currentStep} ಬಾಕಿ`}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#E5E0D5] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ಹೆಸರು, ಗ್ರಾಮ ಅಥವಾ ಸಕಾಲ ಸಂಖ್ಯೆ (SAK-...) ಹುಡುಕಿ..."
            className="w-full h-10 pl-10 pr-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => onTypeFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-xs font-medium text-[#1C242B] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
          >
            <option value="all">ಎಲ್ಲಾ ಪ್ರಮಾಣಪತ್ರಗಳು</option>
            {(["income", "caste", "domicile"] as CertificateType[]).map((t) => (
              <option key={t} value={t}>
                {CERTIFICATE_LABELS[t].kn}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-xs font-medium text-[#1C242B] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
          >
            <option value="all">ಎಲ್ಲಾ ಸ್ಥಿತಿಗಳು</option>
            <option value="active">ಬಾಕಿ / ಪ್ರಗತಿಯಲ್ಲಿ</option>
            <option value="urgent">ತುರ್ತು (SLA / ವ್ಯತ್ಯಾಸ)</option>
            <option value="returned">ಹಿಂತಿರುಗಿಸಿದವು</option>
            <option value="approved">ಅನುಮೋದಿತ</option>
            <option value="rejected">ತಿರಸ್ಕೃತ</option>
          </select>
        </div>
      </div>
    </div>
  );
}
