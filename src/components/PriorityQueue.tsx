"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Flame,
  Search,
} from "lucide-react";
import { ApplicationDTO, CertificateType, OfficerUser } from "@/types/application";
import { ROLE_TO_STEP } from "@/lib/constants";
import { formatSlaDays, getLocalizedAppDisplay } from "@/lib/localeDisplay";
import { useTranslations } from "@/i18n/I18nProvider";

interface PriorityQueueProps {
  applications: ApplicationDTO[];
  user: OfficerUser;
  statusFilter: string;
  typeFilter: string;
  stepFilter: string;
  searchQuery: string;
  onStatusFilter: (val: string) => void;
  onTypeFilter: (val: string) => void;
  onStepFilter: (val: string) => void;
  onSearchChange: (val: string) => void;
  onSelectApp: (app: ApplicationDTO) => void;
}

function isSameDay(iso?: string | null): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

const CERT_TYPES: CertificateType[] = ["INCOME", "CASTE_INCOME", "RESIDENCE"];

export default function PriorityQueue({
  applications,
  user,
  statusFilter,
  typeFilter,
  stepFilter,
  searchQuery,
  onStatusFilter,
  onTypeFilter,
  onStepFilter,
  onSearchChange,
  onSelectApp,
}: PriorityQueueProps) {
  const { lang, isEn, t } = useTranslations();
  const myStep = ROLE_TO_STEP[user.role];

  const urgentApps = applications.filter(
    (a) =>
      a.status === "PENDING" &&
      (a.daysRemaining <= 2 || a.step1MismatchFlag)
  );

  const pendingMyActionApps = applications.filter(
    (a) => a.status === "PENDING" && a.currentStep === myStep
  );

  const completedTodayCount = applications.filter(
    (a) =>
      (a.status === "APPROVED" ||
        a.status === "REJECTED" ||
        a.status === "RETURNED") &&
      isSameDay(a.step3DecidedAt || a.updatedAt)
  ).length;

  return (
    <div className="space-y-5">
      {/* Top 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => {
            onStatusFilter("urgent");
            onStepFilter("all");
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "urgent"
              ? "bg-red-50 border-red-400 ring-2 ring-red-400/20"
              : "bg-white border-[#E5E0D5] hover:border-red-300"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-red-800">
              {t("dashboard.urgentSla")}
            </span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <div className="text-2xl font-bold text-red-950">{urgentApps.length}</div>
          <div className="text-[11px] text-red-700 mt-0.5">
            {t("dashboard.urgentSlaSub")}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onStatusFilter("PENDING");
            onStepFilter(String(myStep));
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "PENDING" && stepFilter === String(myStep)
              ? "bg-[#F0F7F8] border-[#0F4C5C] ring-2 ring-[#0F4C5C]/20"
              : "bg-white border-[#E5E0D5] hover:border-[#0F4C5C]"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-[#0F4C5C]">
              {t("dashboard.pendingMyAction", { step: myStep })}
            </span>
            <ClipboardList className="w-4 h-4 text-[#0F4C5C]" />
          </div>
          <div className="text-2xl font-bold text-[#1C242B]">
            {pendingMyActionApps.length}
          </div>
          <div className="text-[11px] text-[#5C6670] mt-0.5">
            {isEn ? user.roleEn : user.roleKn}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onStatusFilter("completed_today");
            onStepFilter("all");
          }}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "completed_today"
              ? "bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20"
              : "bg-white border-[#E5E0D5] hover:border-emerald-300"
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-emerald-800">
              {t("dashboard.completedToday")}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-950">
            {completedTodayCount}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">
            {t("dashboard.completedTodaySub")}
          </div>
        </button>
      </div>

      {/* Needs Attention First Strip */}
      {urgentApps.length > 0 && (
        <div className="bg-gradient-to-r from-red-50/80 via-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-amber-950 mb-3">
            <Flame className="w-4 h-4 text-[#C85A17]" />
            <span>{t("dashboard.attentionTitle")}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {urgentApps.slice(0, 3).map((app) => {
              const display = getLocalizedAppDisplay(app, lang);
              const isRed = app.daysRemaining <= 2;
              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onSelectApp(app)}
                  className="text-left bg-white/95 hover:bg-white p-3 rounded-xl border border-amber-200/80 hover:border-[#C85A17] transition-all shadow-xs cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-bold text-[#1C242B] truncate">
                      {display.applicantName}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isRed
                          ? "bg-red-100 text-red-700 border border-red-200"
                          : "bg-amber-100 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {formatSlaDays(app.daysRemaining, lang)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#475569] truncate">
                    {t(`certificates.${app.certificateType}`)} • {display.taluk}
                  </div>
                  <div className="text-[11px] text-[#C85A17] font-medium mt-1 truncate">
                    {(isEn ? app.priorityNoteEn : app.priorityNoteKn) ||
                      t("dashboard.stepPendingFallback", { step: app.currentStep })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Multi-Facet Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl border border-[#E5E0D5] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t("filters.searchPlaceholder")}
            className="w-full h-10 pl-10 pr-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => onTypeFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-xs font-medium text-[#1C242B] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
          >
            <option value="all">{t("filters.allTypes")}</option>
            {CERT_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`certificates.${type}`)}
              </option>
            ))}
          </select>

          <select
            value={stepFilter}
            onChange={(e) => onStepFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-xs font-medium text-[#1C242B] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
          >
            <option value="all">{t("filters.allSteps")}</option>
            <option value="1">{t("filters.step1")}</option>
            <option value="2">{t("filters.step2")}</option>
            <option value="3">{t("filters.step3")}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-xs font-medium text-[#1C242B] focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
          >
            <option value="all">{t("filters.allStatuses")}</option>
            <option value="PENDING">{t("filters.pending")}</option>
            <option value="urgent">{t("filters.urgent")}</option>
            <option value="RETURNED">{t("filters.returned")}</option>
            <option value="APPROVED">{t("filters.approved")}</option>
            <option value="REJECTED">{t("filters.rejected")}</option>
          </select>
        </div>
      </div>
    </div>
  );
}
