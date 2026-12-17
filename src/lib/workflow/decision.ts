import { ApplicationStatus, Prisma, type Application } from "@prisma/client";
import { type AuditPayload, invalidWorkflow } from "./action";

export function applyDecision(existing: Application, body: Record<string, unknown>, actorName: string) {
  const updateData: Prisma.ApplicationUpdateInput = {};
  let auditPayload: AuditPayload;

  const decision = body.decision;
  if (decision !== "APPROVED" && decision !== "RETURNED" && decision !== "REJECTED") {
    invalidWorkflow("ಮಾನ್ಯ ನಿರ್ಣಯವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ.", "Choose approve, return or reject.");
  }
  const decisionNotes = String(body.decisionNotes || "");
  const noticeDraft = String(body.noticeDraft || "");

  if (
    (decision === "RETURNED" || decision === "REJECTED") &&
    !noticeDraft.trim() &&
    !decisionNotes.trim()
  ) {
    invalidWorkflow("ಹಿಂತಿರುಗಿಸಲು ಅಥವಾ ತಿರಸ್ಕರಿಸಲು ದಯವಿಟ್ಟು ನಾಗರಿಕ ನೋಟಿಸ್ ಅಥವಾ ಕಾರಣವನ್ನು ನಮೂದಿಸಿ.", "Please enter a reason or citizen notice before returning or rejecting.");
  }

  updateData.step3OfficerName = actorName;
  updateData.step3Decision = decision;
  updateData.step3DecisionNotes = decisionNotes;
  updateData.step3NoticeDraft = noticeDraft;
  updateData.step3DecidedAt = new Date();

  if (decision === "APPROVED") {
    const certNo = existing.rdNumber;
    updateData.step3Completed = true;
    updateData.step3IssuedCertNo = certNo;
    updateData.status = ApplicationStatus.APPROVED;
    updateData.currentStep = 3;
    updateData.priorityNoteKn = "ಅನುಮೋದಿತ — ಪ್ರಮಾಣ ಪತ್ರ ಜಾರಿಯಾಗಿದೆ";
    updateData.priorityNoteEn = "Approved — Certificate Issued";

    auditPayload = {
      step: 3,
      actionType: "APPROVED",
      actionKn: `ಅರ್ಜಿ ಅನುಮೋದಿತ (${certNo})`,
      actionEn: `Application Approved (${certNo})`,
      details:
        decisionNotes ||
        "ಹಂತ 1 ಮತ್ತು ಹಂತ 2ರ ವರದಿಗಳ ಆಧಾರದ ಮೇಲೆ ಪ್ರಮಾಣ ಪತ್ರ ಮಂಜೂರು ಮಾಡಲಾಗಿದೆ.",
    };
  } else if (decision === "RETURNED") {
    updateData.step3Completed = false;
    updateData.status = ApplicationStatus.RETURNED;
    updateData.currentStep = 1;
    updateData.step1Completed = false;
    updateData.step2Completed = false;
    updateData.priorityNoteKn = "ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ";
    updateData.priorityNoteEn = "Returned to citizen for correction";

    auditPayload = {
      step: 3,
      actionType: "RETURNED",
      actionKn: "ತಿದ್ದುಪಡಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ (ನೋಟಿಸ್ ಜಾರಿ)",
      actionEn: "Returned for Correction (Notice Issued)",
      details:
        noticeDraft ||
        decisionNotes ||
        "ಅರ್ಜಿದಾರರಿಗೆ ತಿದ್ದುಪಡಿ ಸೂಚನಾ ಪತ್ರ ಕಳುಹಿಸಲಾಗಿದೆ.",
    };
  } else {
    updateData.step3Completed = true;
    updateData.status = ApplicationStatus.REJECTED;
    updateData.currentStep = 3;
    updateData.priorityNoteKn = "ಅರ್ಜಿ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ";
    updateData.priorityNoteEn = "Application Rejected";

    auditPayload = {
      step: 3,
      actionType: "REJECTED",
      actionKn: "ಅರ್ಜಿ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ",
      actionEn: "Application Rejected",
      details:
        noticeDraft ||
        decisionNotes ||
        "ನಿಯಮಾನುಸಾರ ಅರ್ಹತೆ ಇಲ್ಲದ ಕಾರಣ ಅರ್ಜಿಯನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ.",
    };
  }

  return { updateData, auditPayload };
}
