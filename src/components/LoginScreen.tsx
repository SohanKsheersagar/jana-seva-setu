"use client";

import React, { useState } from "react";
import { ShieldCheck, UserCheck, ArrowRight, Sparkles } from "lucide-react";
import { DEMO_ACCOUNTS } from "@/data/officers";
import { OfficerUser } from "@/types/application";

interface LoginScreenProps {
  onLogin: (user: OfficerUser) => void;
}

export default function LoginScreen({ onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState("va@nadakacheri.gov.in");
  const [password, setPassword] = useState("seva2026");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const match = DEMO_ACCOUNTS.find(
      (acc) =>
        acc.user.email.toLowerCase() === email.trim().toLowerCase() &&
        acc.password === password
    );
    if (!match) {
      setError("ತಪ್ಪು ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್. ದಯವಿಟ್ಟು ಕೆಳಗಿನ ಡೆಮೊ ಖಾತೆಗಳನ್ನು ಬಳಸಿ.");
      return;
    }
    setError("");
    onLogin(match.user);
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-5 gap-6 items-stretch">
        {/* Left: Brand & Context */}
        <div className="lg:col-span-2 bg-[#0F4C5C] text-white rounded-2xl p-7 flex flex-col justify-between shadow-lg">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium mb-5">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>ಕರ್ನಾಟಕ ಕಂದಾಯ ಇಲಾಖೆ • ನಾಡಕಚೇರಿ</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight mb-2">
              ಜನಸೇವಾ ಸೇತು
            </h1>
            <p className="text-teal-100 text-sm leading-relaxed mb-6">
              ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿಗಳು, ಕಂದಾಯ ನಿರೀಕ್ಷಕರು ಮತ್ತು ತಹಶೀಲ್ದಾರ್‌ಗಳಿಗಾಗಿ
              ವೇಗವಾದ, ಪಾರದರ್ಶಕ ಆದಾಯ, ಜಾತಿ ಮತ್ತು ನಿವಾಸ ಪ್ರಮಾಣಪತ್ರ ಪರಿಶೀಲನಾ ವ್ಯವಸ್ಥೆ.
            </p>
            <div className="space-y-3 text-xs text-teal-50/90 border-t border-white/15 pt-5">
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-200 flex items-center justify-center font-bold shrink-0">
                  1
                </span>
                <span>ಸಕಾಲ (Sakala) ಗಡುವು ಆಧಾರಿತ ತುರ್ತು ಅರ್ಜಿಗಳ ಆದ್ಯತೆ</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-200 flex items-center justify-center font-bold shrink-0">
                  2
                </span>
                <span>4-ಹಂತದ ಕ್ಷೇತ್ರ ಪರಿಶೀಲನೆ ಮತ್ತು ಸ್ಥಳ ಮಹಜರ್ ದಾಖಲಾತಿ</span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-200 flex items-center justify-center font-bold shrink-0">
                  3
                </span>
                <span>ಪ್ರತಿ ಹಂತದಲ್ಲೂ AI ನೆರವು — ಆದರೆ ಅಂತಿಮ ನಿರ್ಧಾರ ಅಧಿಕಾರಿಯದ್ದೇ</span>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/15 text-[11px] text-teal-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>JanaSeva Setu • Field Officer Workflow Prototype</span>
          </div>
        </div>

        {/* Right: Login Form + Quick Demo Accounts */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-7 border border-[#E5E0D5] shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold text-[#1C242B] mb-1">
              ಅಧಿಕಾರಿ ಲಾಗಿನ್ (Officer Sign In)
            </h2>
            <p className="text-xs text-[#5C6670] mb-5">
              ಪರೀಕ್ಷಿಸಲು ಕೆಳಗಿನ ಯಾವುದೇ ಅಧಿಕಾರಿ ಖಾತೆಯನ್ನು ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಆಯ್ಕೆ ಮಾಡಬಹುದು.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  ಅಧಿಕೃತ ಇಮೇಲ್ (Official Email)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  ಪಾಸ್‌ವರ್ಡ್ (Password)
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F4C5C]"
                  required
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#0F4C5C] hover:bg-[#0B3A47] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>ಪ್ರವೇಶಿಸಿ (Sign In)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Demo Accounts for Evaluators */}
          <div className="mt-6 pt-5 border-t border-[#EFECE6]">
            <p className="text-xs font-semibold text-[#475569] mb-2.5 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#0F4C5C]" />
              <span>ತ್ವರಿತ ಡೆಮೊ ಲಾಗಿನ್ (Quick Evaluator Access — Password: seva2026)</span>
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.user.id}
                  type="button"
                  onClick={() => onLogin(acc.user)}
                  className="text-left p-2.5 rounded-xl border border-[#E5E0D5] hover:border-[#0F4C5C] hover:bg-[#F3F8F9] transition-all flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-bold text-[#1C242B]">
                      {acc.user.nameKn} —{" "}
                      <span className="text-[#0F4C5C]">{acc.user.roleKn}</span>
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {acc.user.email} • {acc.ownsStepsKn}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#0F4C5C]/10 text-[#0F4C5C] shrink-0">
                    ಲಾಗಿನ್ →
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
