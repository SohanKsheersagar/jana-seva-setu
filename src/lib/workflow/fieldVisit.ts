import { ApplicationStatus, Prisma, type Application } from "@prisma/client";
import { type AuditPayload, invalidWorkflow } from "./action";
import { cleanServiceFields } from "@/lib/fieldReport";

export function applyFieldVisit(existing: Application, body: Record<string, unknown>, actorName: string) {
  const updateData: Prisma.ApplicationUpdateInput = {};
  let auditPayload: AuditPayload;

  const visitDate = String(
    body.step2VisitDate ?? existing.step2VisitDate ?? ""
  );
  const locationTag = String(
    body.step2LocationTag ?? existing.step2LocationTag ?? ""
  );
  const witnessName = String(
    body.step2WitnessName ?? existing.step2WitnessName ?? ""
  );
  const roughNotes = String(
    body.step2RoughNotes ?? existing.step2RoughNotes ?? ""
  );
  const fieldReport = String(
    body.step2FieldReport ?? existing.step2FieldReport ?? ""
  );
  const observedStatus = String(
    body.step2ObservedStatus ?? existing.step2ObservedStatus ?? ""
  );
  const isResidence = existing.certificateType === "RESIDENCE";
  const inputIncome = body.step2ObservedIncome;
  const observedIncome = isResidence || inputIncome === null || inputIncome === ""
    ? null
    : inputIncome === undefined ? existing.step2ObservedIncome : Number(inputIncome);

  if (observedIncome !== null && (!Number.isInteger(observedIncome) || observedIncome < 0 || observedIncome > 2147483647)) {
    invalidWorkflow("ಮಾನ್ಯ ಆದಾಯ ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ.", "Enter a valid whole-rupee income.");
  }

  const inputFields = body.step2ServiceFields;
  if (inputFields !== undefined) {
    if (!inputFields || typeof inputFields !== "object" || Array.isArray(inputFields) ||
        Object.values(inputFields).some((value) => typeof value !== "string" || value.length > 500)) {
      invalidWorkflow("ಕ್ಷೇತ್ರ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.", "Check the field report details.");
    }
    const fields = cleanServiceFields(existing.certificateType, inputFields);
    if (isResidence && "yearsAtAddress" in inputFields && inputFields.yearsAtAddress && !fields.yearsAtAddress) {
      invalidWorkflow("ಮಾನ್ಯ ವಾಸಾವಧಿ ನಮೂದಿಸಿ.", "Enter whole years of residence from 0 to 150.");
    }
    updateData.step2ServiceFields = fields;
  }

  if (
    body.action === "complete_step2" &&
    !roughNotes.trim() &&
    !fieldReport.trim()
  ) {
    invalidWorkflow("ಸ್ಥಳ ವರದಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿ ಅಥವಾ ಔಪಚಾರಿಕ ವರದಿಯನ್ನು ನಮೂದಿಸಿ.", "Please enter rough field notes or a formal field verification report before submitting.");
  }

  updateData.step2OfficerName = actorName;
  updateData.step2VisitDate = visitDate;
  updateData.step2LocationTag = locationTag;
  updateData.step2WitnessName = witnessName;
  updateData.step2RoughNotes = roughNotes;
  updateData.step2FieldReport = fieldReport;
  updateData.step2ObservedStatus = observedStatus;
  updateData.step2ObservedIncome = observedIncome;
  updateData.step2CheckedAt = new Date();

  if (body.action === "complete_step2") {
    const finalReport =
      fieldReport.trim() || roughNotes.trim();
    updateData.step2FieldReport = finalReport;
    updateData.step2Completed = true;
    updateData.currentStep = 3;
    updateData.step3NoticeDraft = "";
    if (existing.step3Decision === "RETURNED") {
      updateData.step3OfficerName = null;
      updateData.step3Decision = null;
      updateData.step3DecisionNotes = "";
      updateData.step3DecidedAt = null;
    }
    updateData.status = ApplicationStatus.PENDING;

    const hasConflict =
      observedIncome !== null &&
      observedIncome > existing.declaredAnnualIncome * 1.25;

    updateData.priorityNoteKn = hasConflict
      ? `ವೈರುಧ್ಯ ಎಚ್ಚರಿಕೆ: ಘೋಷಿತ ₹${existing.declaredAnnualIncome.toLocaleString("en-IN")} vs ಸ್ಥಳ ₹${observedIncome.toLocaleString("en-IN")}`
      : "ಸ್ಥಳ ವರದಿ ಸಲ್ಲಿಕೆಯಾಗಿದೆ — ತಹಶೀಲ್ದಾರ್ ಅಂತಿಮ ನಿರ್ಣಯ ಬಾಕಿ";
    updateData.priorityNoteEn = hasConflict
      ? `Conflict: Declared ₹${existing.declaredAnnualIncome.toLocaleString("en-IN")} vs Field ₹${observedIncome.toLocaleString("en-IN")}`
      : "Field report submitted — Tahsildar final sign-off pending";

    auditPayload = {
      step: 2,
      actionType: "FIELD_VERIFIED",
      actionKn: "ಸ್ಥಳ ಪರಿಶೀಲನಾ ವರದಿ ಸಲ್ಲಿಕೆ — ತಹಶೀಲ್ದಾರ್ ಹಂತಕ್ಕೆ",
      actionEn: "Field Verification Submitted — Sent to Tahsildar",
      details: `${witnessName ? `ಸಾಕ್ಷಿ: ${witnessName}. ` : ""}${observedStatus || finalReport.slice(0, 140)}`,
    };
  } else {
    auditPayload = {
      step: 2,
      actionType: "SAVE_STEP2",
      actionKn: "ಸ್ಥಳ ಪರಿಶೀಲನೆ ಟಿಪ್ಪಣಿ ಉಳಿಸಲಾಗಿದೆ",
      actionEn: "Saved Field Verification Draft",
      details: "ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿಗಳನ್ನು ಉಳಿಸಿದ್ದಾರೆ.",
    };
  }

  return { updateData, auditPayload };
}
