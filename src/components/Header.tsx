"use client";

import React from "react";
import {
  Landmark,
  LogOut,
  PlusCircle,
  RotateCcw,
  Languages,
  UserCog,
} from "lucide-react";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { useTranslations } from "@/i18n/I18nProvider";
import { OfficerUser, UserRole } from "@/types/application";

interface HeaderProps {
  user: OfficerUser;
  switchingRole: boolean;
  resetting?: boolean;
  onSwitchRole: (role: UserRole) => void;
  onNewApplication: () => void;
  onResetDemo: () => void;
  onLogout: () => void;
}

export default function Header({
  user,
  switchingRole,
  resetting = false,
  onSwitchRole,
  onNewApplication,
  onResetDemo,
  onLogout,
}: HeaderProps) {
  const { isEn, toggleLang, t } = useTranslations();

  return (
    <header className="sticky top-0 z-30 bg-[#0F4C5C] text-white shadow-sm">
      <div className="w-full mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                  {t("brand.name")}
                </h1>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 font-medium">
                  {t("brand.departmentBadge")}
                </span>
              </div>
              <p className="text-[11px] text-teal-100">
                {isEn ? user.jurisdictionEn : user.jurisdictionKn}
              </p>
            </div>
          </div>
        </div>

        {/* Evaluator Role Switcher + Actions */}
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-1 bg-white/10 border border-white/15 rounded-xl p-1"
            title={t("header.roleSwitcherTitle")}
          >
            <UserCog className="w-3.5 h-3.5 text-amber-300 ml-1.5 mr-0.5 hidden sm:block" />
            {DEMO_ACCOUNTS.map((acc) => {
              const active = user.role === acc.user.role;
              return (
                <button
                  key={acc.user.role}
                  type="button"
                  disabled={switchingRole || active}
                  onClick={() => onSwitchRole(acc.user.role)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-amber-400 text-[#1C242B] shadow-xs"
                      : "text-teal-100 hover:bg-white/15"
                  }`}
                >
                  {t(`header.roleShort.${acc.user.role}`)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={toggleLang}
            className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
              isEn
                ? "bg-amber-400 text-[#1C242B] border-amber-300"
                : "bg-white/10 text-white border-white/20 hover:bg-white/20"
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{t("header.langToggle")}</span>
          </button>

          <button
            type="button"
            onClick={onNewApplication}
            className="h-9 px-3 rounded-lg bg-[#C85A17] hover:bg-[#B04D12] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{t("header.newApp")}</span>
          </button>

          <button
            type="button"
            disabled={resetting}
            onClick={onResetDemo}
            title={t("header.resetTitle")}
            className="h-9 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-60 text-teal-100 text-xs flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${resetting ? "animate-spin" : ""}`} />
            <span className="hidden md:inline">
              {resetting ? t("header.resetting") : t("header.reset")}
            </span>
          </button>

          <div className="flex items-center gap-2 bg-white/10 rounded-lg px-2 py-1">
            <div className="text-right leading-tight hidden sm:block pl-1">
              <div className="text-xs font-semibold">
                {isEn ? user.nameEn : user.nameKn}
              </div>
              <div className="text-[10px] text-teal-200">
                {isEn ? user.roleEn : user.roleKn}
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title={t("header.logoutTitle")}
              className="h-9 w-9 flex items-center justify-center rounded-md hover:bg-white/20 text-teal-100 hover:text-white cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
