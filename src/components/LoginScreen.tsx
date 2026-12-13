"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  UserCheck,
  ArrowRight,
  Sparkles,
  Languages,
  Loader2,
} from "lucide-react";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { useTranslations } from "@/i18n/I18nProvider";
import { OfficerUser } from "@/types/application";

interface LoginScreenProps {
  onLogin: (user: OfficerUser) => void;
}

const STEP_SUMMARY_KEYS = [
  "login.step1Summary",
  "login.step2Summary",
  "login.step3Summary",
] as const;

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const { isEn, toggleLang, t } = useTranslations();
  const [email, setEmail] = useState("caseworker@nadakacheri.gov.in");
  const [password, setPassword] = useState("seva2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const performLogin = async (
    loginEmail: string,
    loginPassword: string,
    demoQuick = false
  ) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          demoQuick,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setError(
          isEn
            ? data.errorEn || t("login.errInvalidCreds")
            : data.error || t("login.errInvalidCreds")
        );
        return;
      }
      onLogin(data.user);
    } catch {
      setError(t("login.errServer"));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError(t("login.errInvalidEmail"));
      return;
    }
    if (!password) {
      setError(t("login.errMissingPassword"));
      return;
    }
    performLogin(trimmedEmail, password, false);
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-4xl mb-3 flex justify-end">
        <button
          type="button"
          onClick={toggleLang}
          className="h-9 px-3.5 rounded-xl bg-white border border-[#D4CFC4] text-xs font-semibold text-[#0F4C5C] inline-flex items-center gap-1.5 hover:border-[#0F4C5C] cursor-pointer"
        >
          <Languages className="w-3.5 h-3.5" />
          <span>{t("login.langToggle")}</span>
        </button>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        <div className="lg:col-span-2 bg-[#0F4C5C] text-white rounded-2xl p-7 flex flex-col justify-between shadow-lg">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium mb-5">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>{t("brand.departmentShort")}</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-1">
              {t("brand.name")}
            </h1>
            <p className="text-xs text-amber-200 font-medium mb-3">
              {t("brand.subBrand")}
            </p>
            <p className="text-teal-100 text-sm leading-relaxed mb-6">
              {t("brand.tagline")}
            </p>

            <div className="space-y-3 text-xs text-teal-50/90 border-t border-white/15 pt-5">
              {STEP_SUMMARY_KEYS.map((key, idx) => (
                <div key={key} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-200 flex items-center justify-center font-bold shrink-0">
                    {idx + 1}
                  </span>
                  <span>{t(key)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/15 text-[11px] text-teal-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{t("brand.footer")}</span>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-2xl p-7 border border-[#E5E0D5] shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1C242B] mb-1">
              {t("login.title")}
            </h2>
            <p className="text-xs text-[#5C6670] mb-5">{t("login.subtitle")}</p>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  {t("login.emailLabel")}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  {t("login.passwordLabel")}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>{t("login.submit")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="mt-6 pt-5 border-t border-[#EFECE6]">
            <p className="text-xs font-semibold text-[#475569] mb-2.5 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#0F4C5C]" />
              <span>{t("login.demoAccountsTitle")}</span>
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.user.id}
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    performLogin(acc.user.email, acc.passwordHint, true)
                  }
                  className="text-left p-2.5 rounded-xl border border-[#E5E0D5] hover:border-[#0F4C5C] hover:bg-[#F3F8F9] transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-bold text-[#1C242B]">
                      {isEn ? acc.user.nameEn : acc.user.nameKn} —{" "}
                      <span className="text-[#0F4C5C]">
                        {isEn ? acc.user.roleEn : acc.user.roleKn}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {acc.user.email} •{" "}
                      {isEn ? acc.ownsStepEn : acc.ownsStepKn}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#0F4C5C]/10 text-[#0F4C5C] shrink-0">
                    {t("login.enter")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
