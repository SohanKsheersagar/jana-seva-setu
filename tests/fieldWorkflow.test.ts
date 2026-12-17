import assert from "node:assert/strict";
import { test } from "node:test";
import type { Application } from "@prisma/client";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CitizenSummaryCard from "../src/components/detail/CitizenSummaryCard";
import { I18nProvider } from "../src/i18n/I18nProvider";
import { translate } from "../src/i18n/translate";
import { applyFieldVisit } from "../src/lib/workflow/fieldVisit";
import { applyScrutiny } from "../src/lib/workflow/scrutiny";
import { readVoiceResult } from "../src/components/detail/useKannadaSpeech";
import { buildFieldReport } from "../src/lib/formatFieldReport";
import { extractFieldNotes } from "../src/lib/fieldReport";
import { formatSlaDays, remainingSlaDays } from "../src/lib/localeDisplay";
import type { ApplicationDTO, CertificateType } from "../src/types/application";

test("SLA priority follows the due date and marks recently expired cases overdue", () => {
  const due = new Date("2026-12-17T12:00:00Z");
  assert.equal(remainingSlaDays(due, new Date("2026-12-15T12:00:00Z")), 2);
  assert.equal(remainingSlaDays(due, new Date("2026-12-17T11:59:59Z")), 1);
  assert.equal(remainingSlaDays(due, new Date("2026-12-17T12:00:01Z")), -1);
  assert.equal(formatSlaDays(-1, "en"), "Overdue");
  assert.equal(formatSlaDays(-1, "kn"), "ಗಡುವು ಮೀರಿದೆ");
});

test("continuous speech commits each phrase exactly once and exposes interim text", () => {
  const result = (transcript: string, isFinal: boolean) => ({ 0: { transcript }, isFinal });
  const first = readVoiceResult({ resultIndex: 0, results: [result("First phrase", true), result("Sec", false)] }, 0);
  assert.deepEqual(first, { committed: 1, finalText: "First phrase", interimText: "Sec" });
  const second = readVoiceResult({ resultIndex: 0, results: [result("First phrase", true), result("Second phrase", true)] }, first.committed);
  assert.deepEqual(second, { committed: 2, finalText: "Second phrase", interimText: "" });
  assert.equal([first.finalText, second.finalText].join(" "), "First phrase Second phrase");
});

test("offline extraction requires an income label and preserves zero and lakh values", () => {
  assert.equal(extractFieldNotes("INCOME", "Visited on 23 Dec; house has 4 people.").observedIncome, undefined);
  assert.equal(extractFieldNotes("INCOME", "Annual income: ₹0.").observedIncome, 0);
  const draft = extractFieldNotes("INCOME", "ಸಾಕ್ಷಿ: Anita; ಆದಾಯ: ₹೨.೪ ಲಕ್ಷ; occupation: farming; ration card: BPL");
  assert.equal(draft.observedIncome, 240000);
  assert.equal(draft.witnessName, "Anita");
  assert.equal(extractFieldNotes("INCOME", "Witness Anita income 90000").witnessName, "Anita");
  assert.deepEqual(draft.serviceFields, { occupationLand: "farming", rationCardAlignment: "BPL" });
});

const serviceCases: { type: CertificateType; notes: string; expected: Record<string, string> }[] = [
  { type: "INCOME", notes: "Earning members: two; annual income: 90,000; occupation: farming; ration card: BPL", expected: { earningMembers: "two", occupationLand: "farming", rationCardAlignment: "BPL" } },
  { type: "CASTE_INCOME", notes: "Observed caste: Test category; School TC: agrees; annual income: 90,000", expected: { observedCaste: "Test category", schoolTcAlignment: "agrees" } },
  { type: "RESIDENCE", notes: "Lived here for 10 years. House address: 12 Main Street. Utility bill: AP-401. Income: 90,000.", expected: { yearsAtAddress: "10", houseAddress: "12 Main Street", utilityTaxEvidence: "AP-401" } },
];

for (const { type, notes, expected } of serviceCases) {
  test(`${type} builds a certificate-specific field report`, () => {
    const application = { ...sampleApplication(type), step2RoughNotes: notes };
    const result = buildFieldReport(application);
    assert.deepEqual(result.fieldDraft?.serviceFields, expected);
    for (const value of Object.values(expected)) assert.ok(result.suggestedText.includes(value));
    if (type === "RESIDENCE") {
      assert.equal(result.fieldDraft?.observedIncome, undefined);
      assert.ok(result.highlightsEn.some((highlight) => highlight.includes("years of residence differ")));
      assert.doesNotMatch(result.suggestedText, /ವಾರ್ಷಿಕ ಆದಾಯ:/);
    } else {
      assert.equal(result.fieldDraft?.observedIncome, 90000);
    }
  });
}

function sampleApplication(certificateType: CertificateType): ApplicationDTO {
  return {
    id: "test", certificateType, applicantName: "Test citizen", rdNumber: "TEST",
    sakalaId: "SAK-TEST", fatherOrSpouseName: "", mobile: "", aadhaarMasked: "", rationCardNo: "",
    declaredAnnualIncome: 85000, yearsOfResidence: 8, purposeKn: "", purposeEn: "",
    village: "Village", taluk: "Taluk", district: "District", hobli: "Hobli",
    daysRemaining: 5, dueDate: "2026-12-31", slaDaysTotal: 21, currentStep: 2, status: "PENDING",
    step1Completed: true, step1Remarks: "", step1MismatchFlag: false, step1Recommendation: "",
    step2Completed: false, step2RoughNotes: "", step2VisitDate: "", step2LocationTag: "",
    step2WitnessName: "", step2ObservedStatus: "", step2FieldReport: "",
    step3Completed: false, step3NoticeDraft: "", step3DecisionNotes: "",
    documents: [], auditLogs: [], submittedAt: "", updatedAt: "",
  };
}

test("Step 1 return notices stay in the audit history and leave the active workflow on re-forward", () => {
  const row = { applicantName: "Test citizen", rdNumber: "TEST", step1Remarks: "" } as Application;
  const notice = "Supply an updated document.";
  const returned = applyScrutiny(row, { action: "return_step1", step1Remarks: "Reference missing", noticeDraft: notice }, "Caseworker");
  assert.equal(returned.updateData.step3NoticeDraft, notice);
  assert.ok(returned.auditPayload.details.includes(notice));

  const reopened = applyScrutiny({ ...row, step3NoticeDraft: notice }, { action: "forward_to_va" }, "Caseworker");
  assert.equal(reopened.updateData.currentStep, 2);
  assert.equal(reopened.updateData.step3NoticeDraft, "");

  const legacyFieldVisit = applyFieldVisit({
    ...row, certificateType: "INCOME", step3NoticeDraft: notice,
    step3Decision: null, step2ObservedIncome: null,
  }, { action: "complete_step2", step2RoughNotes: "Updated document checked." }, "VA");
  assert.equal(legacyFieldVisit.updateData.currentStep, 3);
  assert.equal(legacyFieldVisit.updateData.step3NoticeDraft, "");
});

test("the citizen summary omits income for Residence and keeps zero income for Income and Form F", () => {
  const renderSummary = (type: CertificateType) => renderToStaticMarkup(createElement(I18nProvider, null,
    createElement(CitizenSummaryCard, {
      application: { ...sampleApplication(type), declaredAnnualIncome: 0, yearsOfResidence: type === "RESIDENCE" ? 0 : null },
    })
  ));
  const incomeLabel = translate("kn", "detail.declaredIncome");
  const residence = renderSummary("RESIDENCE");
  assert.ok(!residence.includes(incomeLabel));
  assert.ok(residence.includes(translate("kn", "detail.yearsUnit", { years: 0 })));
  assert.ok(renderSummary("INCOME").includes(incomeLabel));
  assert.ok(renderSummary("CASTE_INCOME").includes(incomeLabel));
});
