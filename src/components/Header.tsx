"use client";

import React from "react";
import {
  Landmark,
  LogOut,
  PlusCircle,
  RotateCcw,
  Languages,
} from "lucide-react";
import { OfficerUser } from "@/types/application";

interface HeaderProps {
  user: OfficerUser;
  showEnglish: boolean;
  onToggleEnglish: () => void;
  onNewApplication: () => void;
  onResetDemo: () => void;
  onLogout: () => void;
}

export default function Header({
  user,
  showEnglish,
  onToggleEnglish,
  onNewApplication,
  onResetDemo,
  onLogout,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#0F4C5C] text-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                ಜನಸೇವಾ ಸೇತು
              </h1>
              <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 font-medium">
                ನಾಡಕಚೇರಿ ಕಾರ್ಯಪ್ರವಾಹ
              </span>
            </div>
            <p className="text-[11px] text-teal-100">
              {user.jurisdictionKn}
              {showEnglish && " • Karnataka Revenue Field Workflow"}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleEnglish}
            title="Toggle English helper labels"
            className={`h-9 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
              showEnglish
                ? "bg-amber-400 text-[#1C242B] border-amber-300"
                : "bg-white/10 text-white border-white/20 hover:bg-white/20"
            }`}
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{showEnglish ? "EN ಸಹಾಯ: ON" : "EN ಸಹಾಯ"}</span>
          </button>

          <button
            type="button"
            onClick={onNewApplication}
            className="h-9 px-3.5 rounded-lg bg-[#C85A17] hover:bg-[#B04D12] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>ಹೊಸ ಅರ್ಜಿ</span>
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            title="Reset demo data"
            className="h-9 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-teal-100 text-xs flex items-center gap-1 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">ಮರುಹೊಂದಿಸಿ</span>
          </button>

          <div className="h-6 w-px bg-white/20 hidden sm:block mx-0.5" />

          <div className="flex items-center gap-2 bg-white/10 rounded-lg px-2.5 py-1">
            <div className="text-right leading-tight">
              <div className="text-xs font-semibold">{user.nameKn}</div>
              <div className="text-[10px] text-teal-200">{user.roleKn}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="ಲಾಗ್ ಔಟ್ (Logout)"
              className="p-1.5 rounded-md hover:bg-white/20 text-teal-100 hover:text-white cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
