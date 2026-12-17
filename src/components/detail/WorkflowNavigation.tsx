import { ArrowLeft, CheckCircle2 } from "lucide-react";
import type { ApplicationDTO, OfficerUser, WorkflowStep } from "@/types/application";
import { WORKFLOW_STEPS } from "@/lib/constants";
import { useTranslations } from "@/i18n/I18nProvider";
import CitizenSummaryCard from "./CitizenSummaryCard";

export default function WorkflowNavigation({ application, user, toast, activeStep, officerStep, busy, onBack, onStep }: {
  application: ApplicationDTO;
  user: OfficerUser;
  toast: string;
  activeStep: WorkflowStep;
  officerStep: WorkflowStep;
  busy: boolean;
  onBack: () => void;
  onStep: (step: WorkflowStep) => void;
}) {
  const { t, isEn } = useTranslations();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3.5 rounded-xl bg-white border border-[#E5E0D5] hover:border-[#0F4C5C] text-xs font-semibold text-[#1C242B] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t("detail.back")}</span>
        </button>

        <div className="flex items-center gap-2">
          {toast && (
            <div className="px-3.5 py-1.5 rounded-xl bg-[#0F4C5C] text-white text-xs font-medium shadow-sm">
              ✓ {toast}
            </div>
          )}
          <span className="text-xs px-3 py-1 rounded-xl bg-white border border-[#E5E0D5] text-[#475569]">
            {t("detail.activeRole")}{" "}
            <strong className="text-[#0F4C5C]">
              {isEn ? user.roleEn : user.roleKn}
            </strong>
          </span>
        </div>
      </div>

      <CitizenSummaryCard application={application} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {WORKFLOW_STEPS.map((s) => {
          const isCurrent = application.currentStep === s.step;
          const isViewing = activeStep === s.step;
          const isDone =
            (s.step === 1 && application.step1Completed) ||
            (s.step === 2 && application.step2Completed) ||
            (s.step === 3 && application.step3Completed);

          return (
            <button
              key={s.step}
              type="button"
              aria-current={isViewing ? "step" : undefined}
              disabled={busy}
              onClick={() => onStep(s.step)}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                isViewing
                  ? "bg-[#0F4C5C] text-white border-[#0F4C5C] shadow-sm"
                  : isDone
                  ? "bg-emerald-50/80 border-emerald-300 text-[#1C242B]"
                  : isCurrent
                  ? "bg-amber-50 border-[#C85A17] text-[#1C242B]"
                  : "bg-white border-[#E5E0D5] text-[#5C6670]"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span>
                  {t("detail.stepLabel", { step: s.step })}
                  {officerStep === s.step && (
                    <span
                      className={`ml-1.5 text-[10px] px-1.5 py-0.5 rounded ${
                        isViewing
                          ? "bg-white/20 text-amber-200"
                          : "bg-[#0F4C5C]/10 text-[#0F4C5C]"
                      }`}
                    >
                      {t("detail.yourStep")}
                    </span>
                  )}
                </span>
                {isDone ? (
                  <CheckCircle2
                    className={`w-4 h-4 ${
                      isViewing ? "text-amber-300" : "text-emerald-600"
                    }`}
                  />
                ) : isCurrent ? (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full ${
                      isViewing
                        ? "bg-amber-400 text-[#1C242B]"
                        : "bg-[#C85A17] text-white"
                    }`}
                  >
                    {t("detail.activeBadge")}
                  </span>
                ) : null}
              </div>
              <div className="text-xs font-bold leading-snug">
                {t(`steps.${s.step}.label`)}
              </div>
              <div
                className={`text-[10px] mt-0.5 ${
                  isViewing ? "text-teal-100" : "text-[#64748B]"
                }`}
              >
                {t(`steps.${s.step}.owner`)}
              </div>
            </button>
          );
        })}
      </div>

    </>
  );
}
