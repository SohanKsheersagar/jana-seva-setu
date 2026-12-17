"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ApplicationDTO } from "@/types/application";
import { useTranslations } from "@/i18n/I18nProvider";
import { formatCurrencyINR } from "@/lib/localeDisplay";

type DocumentKind = "certificate" | "mahajar";

export default function ApprovedDocuments({ application }: { application: ApplicationDTO }) {
  const [kind, setKind] = useState<DocumentKind | null>(null);
  const { t } = useTranslations();

  return (
    <>
      <div className="flex flex-wrap gap-2 pt-2">
        <button onClick={() => setKind("certificate")} type="button" className="border rounded-lg px-3 py-2 bg-white">{t("print.certificate")}</button>
        <button onClick={() => setKind("mahajar")} type="button" className="border rounded-lg px-3 py-2 bg-white">{t("print.mahajar")}</button>
      </div>
      {kind && createPortal(
        <PrintPreview application={application} kind={kind} onClose={() => setKind(null)} />,
        document.body
      )}
    </>
  );
}

function PrintPreview({ application: app, kind, onClose }: {
  application: ApplicationDTO;
  kind: DocumentKind;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { isEn, t } = useTranslations();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const service = t(`certificates.${app.certificateType}`);
  const district = isEn ? app.districtEn || app.district : app.district;
  const taluk = isEn ? app.talukEn || app.taluk : app.taluk;
  const hobli = isEn ? app.hobliEn || app.hobli : app.hobli;
  const village = isEn ? app.villageEn || app.village : app.village;
  const name = isEn ? app.applicantNameEn || app.applicantName : app.applicantName;
  const missing = t("print.unrecorded");
  const serviceFields = app.step2ServiceFields ?? {};
  const fields: [string, string][] = [
    [t("print.number"), app.step3IssuedCertNo || missing],
    ["RD", app.rdNumber],
    [t("newApp.applicantNameLabel"), name],
    [t("print.address"), serviceFields.houseAddress || [village, hobli, taluk, district].filter(Boolean).join(", ")],
    [t("newApp.purposeLabel"), isEn ? app.purposeEn : app.purposeKn],
  ];
  if (app.certificateType === "RESIDENCE") {
    fields.push([t("fieldReport.yearsAtAddress"), serviceFields.yearsAtAddress || (app.yearsOfResidence != null ? `${app.yearsOfResidence} (${t("newApp.residenceYearsLabel")})` : missing)]);
  } else {
    fields.push([t("newApp.incomeLabel"), formatCurrencyINR(app.declaredAnnualIncome)]);
    if (app.step2ObservedIncome != null) fields.push([t("step2.observedIncomeLabel"), formatCurrencyINR(app.step2ObservedIncome)]);
  }
  if (app.certificateType === "CASTE_INCOME") {
    fields.push([t("newApp.casteLabel"), app.casteCategory || missing]);
    if (serviceFields.observedCaste) fields.push([t("fieldReport.observedCaste"), serviceFields.observedCaste]);
  }
  if (kind === "mahajar") {
    fields.push(
      [t("step2.visitDate"), app.step2VisitDate || missing],
      [t("step2.locationTag"), app.step2LocationTag || missing],
      [t("step2.witnessLabel"), app.step2WitnessName || missing],
      [t("print.fieldOfficer"), app.step2OfficerName || missing],
    );
  } else {
    const date = app.step3DecidedAt
      ? new Intl.DateTimeFormat(isEn ? "en-IN" : "kn-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(app.step3DecidedAt))
      : missing;
    fields.push([t("print.date"), date], [t("print.signedBy"), app.step3OfficerName || missing]);
  }

  return (
    <dialog id="application-print" ref={ref} onClose={onClose} aria-labelledby="application-print-title"
      className="m-auto w-[calc(100%_-_2rem)] max-w-[44rem] max-h-[90vh] overflow-auto rounded-xl bg-white p-6 text-[#1C242B] backdrop:bg-black/50">
      <style>{`
        @media print {
          body > :not(#application-print) { display: none !important; }
          #application-print { position: static; inset: auto; display: block; width: 100%; max-width: none; max-height: none; margin: 0; padding: 0; overflow: visible; border: 0; }
          #application-print::backdrop, #application-print-controls { display: none; }
          #application-print dt, #application-print dd { break-inside: avoid; }
        }
      `}</style>
      <div id="application-print-controls" className="flex flex-wrap justify-end gap-2 mb-4 text-xs">
        <button type="button" onClick={() => ref.current?.close()} className="rounded-lg border px-3 py-2">{t("print.close")}</button>
        <button type="button" onClick={() => window.print()} className="rounded-lg px-3 py-2 bg-[#0F4C5C] text-white">{t("print.print")}</button>
      </div>
      <article className="space-y-4">
        <header className="border-b pb-3">
          <p className="text-xs font-semibold uppercase tracking-wide">{t("print.demo")}</p>
          <h2 id="application-print-title" className="text-xl font-bold">{kind === "certificate" ? service : t("step2.fieldReportLabel")}</h2>
          {kind === "mahajar" && <p className="text-sm">{service}</p>}
        </header>
        <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-2 text-sm">
          {fields.map(([label, value]) => (
            <div key={label} className="contents"><dt className="font-semibold">{label}</dt><dd className="break-words">{value}</dd></div>
          ))}
        </dl>
        {kind === "mahajar" && <p className="whitespace-pre-wrap break-words border-t pt-3 text-sm">{app.step2FieldReport || missing}</p>}
      </article>
    </dialog>
  );
}
