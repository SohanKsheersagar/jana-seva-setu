"use client";

import React from "react";
import { MapPin, Phone, Clock, Award } from "lucide-react";
import { ApplicationDTO } from "@/types/application";
import { CERTIFICATE_META } from "@/lib/constants";
import {
  formatCurrencyINR,
  formatSlaDays,
  getLocalizedAppDisplay,
} from "@/lib/localeDisplay";
import { useTranslations } from "@/i18n/I18nProvider";

export default function CitizenSummaryCard({
  application,
}: {
  application: ApplicationDTO;
}) {
  const { lang, isEn, t } = useTranslations();
  const display = getLocalizedAppDisplay(application, lang);
  const cert = CERTIFICATE_META[application.certificateType];
  const slaRed = application.daysRemaining <= 2;

  return (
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
              {t(`certificates.${application.certificateType}`)}
            </span>
            {application.step3IssuedCertNo && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                <Award className="w-3.5 h-3.5" />
                {t("detail.issuedCert")} {application.step3IssuedCertNo}
              </span>
            )}
          </div>

          <h2 className="text-xl font-bold text-[#1C242B]">
            {display.applicantName}{" "}
            <span className="text-sm font-normal text-[#5C6670]">
              ({t("detail.fatherOrSpouse")} {display.fatherOrSpouseName})
            </span>
          </h2>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#475569] pt-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#0F4C5C]" />
              {display.village}, {display.hobli}, {display.taluk},{" "}
              {display.district}
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-[#0F4C5C]" />
              {application.mobile}
            </span>
            <span>
              {t("detail.aadhaar")} {application.aadhaarMasked}
            </span>
            <span>
              {t("detail.rationCard")} {application.rationCardNo}
            </span>
          </div>
        </div>

        <div className="bg-[#FAF9F6] border border-[#E5E0D5] rounded-xl p-3.5 min-w-[240px] space-y-1 text-xs">
          {application.certificateType !== "RESIDENCE" && (
            <div className="flex justify-between gap-3">
              <span className="text-[#64748B]">{t("detail.declaredIncome")}</span>
              <span className="font-bold text-[#1C242B]">
                {formatCurrencyINR(application.declaredAnnualIncome)}
              </span>
            </div>
          )}
          {display.casteCategory && (
            <div className="flex justify-between gap-3">
              <span className="text-[#64748B]">{t("detail.category")}</span>
              <span className="font-bold text-[#1C242B]">
                {display.casteCategory}
              </span>
            </div>
          )}
          {application.yearsOfResidence != null && (
            <div className="flex justify-between gap-3">
              <span className="text-[#64748B]">
                {t("detail.residenceYears")}
              </span>
              <span className="font-bold text-[#1C242B]">
                {t("detail.yearsUnit", {
                  years: application.yearsOfResidence,
                })}
              </span>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <span className="text-[#64748B]">{t("detail.purpose")}</span>
            <span className="font-semibold text-[#1C242B] text-right">
              {isEn ? application.purposeEn : application.purposeKn}
            </span>
          </div>
          <div className="flex justify-between items-center pt-1.5 border-t border-[#E5E0D5]">
            <span className="text-[#64748B] inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {t("detail.sakalaSla")}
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
                ? t("sla.completed")
                : formatSlaDays(application.daysRemaining, lang)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
