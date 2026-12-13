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
import { LanguageMode, OfficerUser } from "@/types/application";

interface LoginScreenProps {
  lang: LanguageMode;
  onToggleLang: () => void;
  onLogin: (user: OfficerUser) => void;
}

export default function LoginScreen({
  lang,
  onToggleLang,
  onLogin,
}: LoginScreenProps) {
  const [email, setEmail] = useState("caseworker@nadakacheri.gov.in");
  const [password, setPassword] = useState("seva2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isEn = lang === "en";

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
            ? data.errorEn ||
                "Incorrect email or password. Please use one of the demo accounts below."
            : data.error ||
                "ತಪ್ಪು ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್. ಕೆಳಗಿನ ಡೆಮೊ ಖಾತೆಗಳನ್ನು ಬಳಸಿ."
        );
        return;
      }
      onLogin(data.user);
    } catch {
      setError(
        isEn
          ? "Could not connect to the server. Please try again."
          : "ಸರ್ವರ್ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError(
        isEn
          ? "Please enter a valid official email address."
          : "ದಯವಿಟ್ಟು ಮಾನ್ಯ ಅಧಿಕೃತ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ."
      );
      return;
    }
    if (!password) {
      setError(
        isEn
          ? "Please enter your password (Demo: seva2026)."
          : "ದಯವಿಟ್ಟು ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ (Demo: seva2026)."
      );
      return;
    }
    performLogin(trimmedEmail, password, false);
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-4xl mb-3 flex justify-end">
        <button
          type="button"
          onClick={onToggleLang}
          className="h-9 px-3.5 rounded-xl bg-white border border-[#D4CFC4] text-xs font-semibold text-[#0F4C5C] inline-flex items-center gap-1.5 hover:border-[#0F4C5C] cursor-pointer"
        >
          <Languages className="w-3.5 h-3.5" />
          <span>{isEn ? "ಕನ್ನಡಕ್ಕೆ ಬದಲಿಸಿ (Kannada)" : "ಕನ್ನಡ / English"}</span>
        </button>
      </div>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        {/* Left: Department & Workflow Context */}
        <div className="lg:col-span-2 bg-[#0F4C5C] text-white rounded-2xl p-7 flex flex-col justify-between shadow-lg">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium mb-5">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>
                {isEn
                  ? "Karnataka Revenue Dept • Nadakacheri"
                  : "ಕರ್ನಾಟಕ ಕಂದಾಯ ಇಲಾಖೆ • ನಾಡಕಚೇರಿ"}
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-1">
              {isEn ? "JanaSeva Setu" : "ಜನಸೇವಾ ಸೇತು"}
            </h1>
            <p className="text-xs text-amber-200 font-medium mb-3">
              {isEn
                ? "Atalji Janasnehi Kendra"
                : "ಅಟಲ್‌ಜಿ ಜನಸ್ನೇಹಿ ಕೇಂದ್ರ (Atalji Janasnehi Kendra)"}
            </p>
            <p className="text-teal-100 text-sm leading-relaxed mb-6">
              {isEn
                ? "Kannada-first certificate verification workflow for Caseworkers, Village Accountants, and Tahsildars processing Income (21d), Caste & Income Form F (21d), and Residence (14d) certificates."
                : "ವಿಷಯ ನಿರ್ವಾಹಕರು, ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿಗಳು (VA) ಮತ್ತು ತಹಶೀಲ್ದಾರ್‌ಗಳಿಗಾಗಿ ಆದಾಯ (21 ದಿನ), ಜಾತಿ-ಆದಾಯ Form F (21 ದಿನ) ಮತ್ತು ವಾಸಸ್ಥಳ (14 ದಿನ) ಪ್ರಮಾಣ ಪತ್ರ ಪರಿಶೀಲನಾ ವ್ಯವಸ್ಥೆ."}
            </p>

            <div className="space-y-3 text-xs text-teal-50/90 border-t border-white/15 pt-5">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-200 flex items-center justify-center font-bold shrink-0">
                  1
                </span>
                <span>
                  {isEn
                    ? "Step 1 (Caseworker): Dynamic checklist + AI Document Scrutiny"
                    : "ಹಂತ 1 (ವಿಷಯ ನಿರ್ವಾಹಕರು): ದಾಖಲೆ ಪರಿಶೀಲನೆ ಮತ್ತು AI ವ್ಯತ್ಯಾಸ ಪತ್ತೆ"}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-200 flex items-center justify-center font-bold shrink-0">
                  2
                </span>
                <span>
                  {isEn
                    ? "Step 2 (VA): Kannada Voice-to-Report + Step 1 cross-check"
                    : "ಹಂತ 2 (VA): ಕನ್ನಡ ಧ್ವನಿ-ವರದಿ ಮತ್ತು ಹಂತ 1ರ ಕ್ರಾಸ್-ಚೆಕ್"}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-200 flex items-center justify-center font-bold shrink-0">
                  3
                </span>
                <span>
                  {isEn
                    ? "Step 3 (Tahsildar): 3-bullet AI Decision Brief & Human Final Call"
                    : "ಹಂತ 3 (ತಹಶೀಲ್ದಾರ್): 3-ಅಂಶಗಳ AI ಸಾರಾಂಶ — ಅಂತಿಮ ನಿರ್ಧಾರ ಅಧಿಕಾರಿಯದ್ದೇ"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/15 text-[11px] text-teal-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>JanaSeva Setu • Sakala SLA &amp; Postgres Audit Trail</span>
          </div>
        </div>

        {/* Right: Pre-filled Login Form + 1-Click Evaluator Accounts */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-7 border border-[#E5E0D5] shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1C242B] mb-1">
              {isEn
                ? "Officer Sign In (Pre-filled Demo)"
                : "ಅಧಿಕಾರಿ ಲಾಗಿನ್ (Officer Sign In)"}
            </h2>
            <p className="text-xs text-[#5C6670] mb-5">
              {isEn
                ? "Pre-filled credentials are ready below, or click any officer card to sign in instantly. You can also switch roles inside the header."
                : "ಪರೀಕ್ಷಿಸಲು ಕೆಳಗಿನ ಯಾವುದೇ ಅಧಿಕಾರಿ ಖಾತೆಯನ್ನು ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಆಯ್ಕೆ ಮಾಡಬಹುದು. ಲಾಗಿನ್ ಆದ ನಂತರವೂ ಮೇಲ್ಭಾಗದ Role Switcher ಮೂಲಕ ಹುದ್ದೆ ಬದಲಿಸಬಹುದು."}
            </p>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  {isEn ? "Official Email" : "ಅಧಿಕೃತ ಇಮೇಲ್ (Official Email)"}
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
                  {isEn ? "Password (Demo: seva2026)" : "ಪಾಸ್‌ವರ್ಡ್ (Demo: seva2026)"}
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
                    <span>{isEn ? "Sign In" : "ಪ್ರವೇಶಿಸಿ (Sign In)"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Visible Demo Credentials for Evaluators */}
          <div className="mt-6 pt-5 border-t border-[#EFECE6]">
            <p className="text-xs font-semibold text-[#475569] mb-2.5 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#0F4C5C]" />
              <span>
                {isEn
                  ? "Demo Officer Accounts (Password: seva2026)"
                  : "ಡೆಮೊ ಅಧಿಕಾರಿ ಖಾತೆಗಳು (Password: seva2026)"}
              </span>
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
                    {isEn ? "Enter →" : "ಲಾಗಿನ್ →"}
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
