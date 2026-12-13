"use client";

import React from "react";
import { ChevronRight, MapPin, FileText, AlertCircle } from "lucide-react";
import { ApplicationDTO } from "@/types/application";
import { CERTIFICATE_META } from "@/lib/constants";
import { formatSlaDays, getLocalizedAppDisplay } from "@/lib/localeDisplay";
import { useTranslations } from "@/i18n/I18nProvider";

interface ApplicationListProps {
  applications: ApplicationDTO[];
  selectedId?: string;
  onSelect: (app: ApplicationDTO) => void;
}

const STATUS_CLASS: Record<ApplicationDTO["status"], string> = {
  PENDING: "bg-sky-50 text-sky-900 border-sky-200",
  RETURNED: "bg-orange-50 text-orange-900 border-orange-200",
  APPROVED: "bg-emerald-50 text-emerald-900 border-emerald-200",
  REJECTED: "bg-red-50 text-red-900 border-red-200",
};

export default function ApplicationList({
  applications,
  selectedId,
  onSelect,
}: ApplicationListProps) {
  const { lang, isEn, t } = useTranslations();

  if (applications.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#E5E0D5] p-10 text-center">
        <FileText className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
        <p className="text-sm font-semibold text-[#334155]">{t("list.empty")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {applications.map((app) => {
        const cert = CERTIFICATE_META[app.certificateType];
        const display = getLocalizedAppDisplay(app, lang);
        const isSelected = selectedId === app.id;

        const slaBadgeCls =
          app.daysRemaining <= 2
            ? "bg-red-100 text-red-800 border-red-300"
            : app.daysRemaining <= 5
            ? "bg-amber-100 text-amber-800 border-amber-300"
            : "bg-emerald-100 text-emerald-800 border-emerald-300";

        const daysText = formatSlaDays(app.daysRemaining, lang);
        const slaBadgeText =
          app.daysRemaining <= 5 ? daysText : t("sla.onTrack", { daysText });

        const stepLabel = t(`steps.${app.currentStep}.label`);

        return (
          <button
            key={app.id}
            type="button"
            onClick={() => onSelect(app)}
            className={`w-full text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer ${
              isSelected
                ? "border-[#0F4C5C] ring-2 ring-[#0F4C5C]/20 shadow-sm"
                : "border-[#E5E0D5] hover:border-[#0F4C5C]/60 hover:shadow-xs"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#0F4C5C] bg-[#0F4C5C]/10 px-2 py-0.5 rounded-md">
                    {app.rdNumber}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${cert.badgeCls}`}
                  >
                    {t(`certificates.${app.certificateType}`)}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${STATUS_CLASS[app.status]}`}
                  >
                    {t(`status.${app.status}`)}
                  </span>
                  {(app.step1MismatchFlag ||
                    (app.step2ObservedIncome &&
                      app.step2ObservedIncome >
                        app.declaredAnnualIncome * 1.25)) &&
                    app.status === "PENDING" && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
                        <AlertCircle className="w-3 h-3" />
                        {t("list.discrepancyAlert")}
                      </span>
                    )}
                </div>

                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="text-base font-bold text-[#1C242B]">
                    {display.applicantName}
                  </h3>
                  <span className="text-xs text-[#5C6670]">
                    {t("list.fatherOrSpouse")} {display.fatherOrSpouseName}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C6670]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
                    {display.village}, {display.taluk}, {display.district}
                  </span>
                  <span>{isEn ? app.purposeEn : app.purposeKn}</span>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                <div className="text-right space-y-1">
                  <div className="text-xs font-bold text-[#1C242B]">
                    {t("list.stepProgress", {
                      step: app.currentStep,
                      label: stepLabel,
                    })}
                  </div>
                  {app.status === "PENDING" && (
                    <span
                      className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${slaBadgeCls}`}
                    >
                      {slaBadgeText}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {[1, 2, 3].map((s) => (
                    <span
                      key={s}
                      className={`h-2 rounded-full transition-all ${
                        app.status === "APPROVED"
                          ? "w-6 bg-emerald-500"
                          : s < app.currentStep
                          ? "w-6 bg-[#0F4C5C]"
                          : s === app.currentStep
                          ? "w-8 bg-[#C85A17]"
                          : "w-5 bg-[#E2DDD3]"
                      }`}
                    />
                  ))}
                  <ChevronRight className="w-4 h-4 text-[#64748B] ml-1" />
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
