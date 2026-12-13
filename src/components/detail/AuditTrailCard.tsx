"use client";

import React from "react";
import { History, Sparkles } from "lucide-react";
import { AuditLogDTO } from "@/types/application";
import { formatDateTime, transliterateToEn } from "@/lib/localeDisplay";
import { useTranslations } from "@/i18n/I18nProvider";

const KNOWN_ROLES = new Set([
  "CASEWORKER",
  "VA",
  "TAHSILDAR",
  "CITIZEN_DESK",
  "SYSTEM",
]);

export default function AuditTrailCard({
  auditLogs,
}: {
  auditLogs: AuditLogDTO[];
}) {
  const { lang, isEn, t } = useTranslations();

  const formatRole = (actorRole: string, actorRoleKn: string) => {
    if (!isEn) return actorRoleKn;
    if (KNOWN_ROLES.has(actorRole)) {
      return t(`audit.roles.${actorRole as "CASEWORKER"}`);
    }
    return actorRoleKn;
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E5E0D5] p-5 space-y-3.5">
      <div className="flex items-center justify-between border-b border-[#EFECE6] pb-2.5">
        <h4 className="text-sm font-bold text-[#1C242B] flex items-center gap-2">
          <History className="w-4 h-4 text-[#0F4C5C]" />
          {t("audit.title")}
        </h4>
        <span className="text-[11px] font-semibold text-[#64748B]">
          {t("audit.eventsCount", { count: auditLogs.length })}
        </span>
      </div>

      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
        {auditLogs.map((item) => (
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
                  {t("audit.aiAssisted")}
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#5C6670]">
              {isEn ? transliterateToEn(item.actorName) : item.actorName} (
              {formatRole(item.actorRole, item.actorRoleKn)}) •{" "}
              {formatDateTime(item.createdAt, lang)}
            </div>
            <p className="text-xs text-[#334155] leading-relaxed">
              {item.details}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
