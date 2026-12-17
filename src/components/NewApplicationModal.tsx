"use client";

import { useState, type FormEvent } from "react";
import { X, PlusCircle } from "lucide-react";
import { ApplicationIntake, CertificateType } from "@/types/application";
import { buildDynamicChecklistTemplates, CERTIFICATE_META } from "@/lib/constants";
import { useTranslations } from "@/i18n/I18nProvider";

const inputClass = "w-full h-10 px-3 rounded-xl border border-[#D4CFC4] bg-[#FAF9F6] text-sm";

export default function NewApplicationModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (payload: ApplicationIntake) => Promise<void>;
}) {
  const { isEn, t } = useTranslations();
  const [certificateType, setCertificateType] = useState<CertificateType>("INCOME");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const references = buildDynamicChecklistTemplates(certificateType).filter(
    ({ docKey }) => docKey !== "aadhaar" && docKey !== "ration_card"
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? "").trim();
    const applicantName = read("applicantName");
    if (!applicantName) {
      setFormError(t("newApp.errName"));
      return;
    }
    setSubmitting(true);
    try {
      await onCreate({
        certificateType,
        applicantName,
        fatherOrSpouseName: read("fatherOrSpouseName"),
        mobile: read("mobile"),
        aadhaarLast4: read("aadhaarLast4"),
        rationCardNo: read("rationCardNo"),
        village: read("village"),
        hobli: read("hobli"),
        taluk: read("taluk"),
        district: read("district"),
        declaredAnnualIncome: Number(read("declaredAnnualIncome")),
        casteCategory: read("casteCategory") || undefined,
        yearsOfResidence: read("yearsOfResidence") === "" ? undefined : Number(read("yearsOfResidence")),
        purposeKn: read("purposeKn"),
        documentRefs: Object.fromEntries(references.map(({ docKey }) => [docKey, read(docKey)])),
      });
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : t("newApp.errCreate"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="new-application-title" className="bg-white rounded-2xl border border-[#E5E0D5] w-full max-w-lg p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[#EFECE6] pb-3">
          <div>
            <h3 id="new-application-title" className="text-base font-bold text-[#1C242B]">{t("newApp.title")}</h3>
            <p className="text-xs text-[#64748B]">{t("newApp.subtitle")}</p>
          </div>
          <button type="button" aria-label={t("newApp.cancel")} onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-[#64748B]">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <fieldset>
            <legend className="mb-1.5 text-xs font-semibold">{t("newApp.serviceLabel")}</legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(["INCOME", "CASTE_INCOME", "RESIDENCE"] as const).map((type) => (
                <button key={type} type="button" aria-pressed={type === certificateType} onClick={() => setCertificateType(type)}
                  className={`p-2.5 rounded-xl border text-left text-xs font-bold ${type === certificateType ? "bg-[#0F4C5C] text-white" : "bg-[#FAF9F6] border-[#D4CFC4]"}`}>
                  {t(`certificates.${type}`)}
                  <span className="block mt-0.5 text-[10px] font-normal">{t("sla.sakalaDays", { days: CERTIFICATE_META[type].slaDays })}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <IntakeInput name="applicantName" label={t("newApp.applicantNameLabel")} required placeholder={t("newApp.applicantNamePlaceholder")} />
            <IntakeInput name="fatherOrSpouseName" label={t("newApp.fatherNameLabel")} placeholder={t("newApp.fatherNamePlaceholder")} />
            <IntakeInput name="mobile" label={t("newApp.mobileLabel")} type="tel" />
            <IntakeInput name="aadhaarLast4" label={t("newApp.aadhaarLast4")} inputMode="numeric" pattern="[0-9]{4}" maxLength={4} />
            <IntakeInput name="rationCardNo" label={t("newApp.rationCardNo")} />
            <IntakeInput name="village" label={t("newApp.villageLabel")} required />
            <IntakeInput name="hobli" label={t("newApp.hobli")} />
            <IntakeInput name="taluk" label={t("newApp.taluk")} required />
            <IntakeInput name="district" label={t("newApp.district")} required />
            <IntakeInput name="purposeKn" label={t("newApp.purposeLabel")} required />
            {certificateType !== "RESIDENCE" && <IntakeInput name="declaredAnnualIncome" label={t("newApp.incomeLabel")} type="number" min={0} max={2147483647} required />}
            {certificateType === "CASTE_INCOME" && <IntakeInput name="casteCategory" label={t("newApp.casteLabel")} required />}
            {certificateType === "RESIDENCE" && <IntakeInput name="yearsOfResidence" label={t("newApp.residenceYearsLabel")} type="number" min={0} max={150} required />}
          </div>
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold">{t("newApp.documentRefs")}</legend>
            {references.map(({ docKey, nameKn, nameEn }) => (
              <IntakeInput key={`${certificateType}:${docKey}`} name={docKey} label={isEn ? nameEn : nameKn} />
            ))}
          </fieldset>
          {formError && <p role="alert" className="p-2.5 rounded-xl bg-red-50 text-xs text-red-700">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="h-10 px-4 rounded-xl border border-[#D4CFC4] text-xs font-semibold">{t("newApp.cancel")}</button>
            <button type="submit" disabled={submitting} className="h-10 px-4 rounded-xl bg-[#0F4C5C] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5">
              <PlusCircle className="w-4 h-4" />
              {submitting ? t("newApp.saving") : t("newApp.submit")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function IntakeInput({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block text-xs font-semibold text-[#334155]">
      <span className="block mb-1">{label}</span>
      <input maxLength={160} {...input} className={inputClass} />
    </label>
  );
}
