import { ApplicationStatus, DocumentStatus, Prisma, type Application } from "@prisma/client";
import { type AuditPayload, invalidWorkflow } from "./action";

export function applyScrutiny(existing: Application, body: Record<string, unknown>, actorName: string) {
  const updateData: Prisma.ApplicationUpdateInput = {};
  let auditPayload: AuditPayload;

  const remarks = String(body.step1Remarks ?? existing.step1Remarks ?? "");
  if (body.action === "return_step1" && !remarks.trim()) {
    invalidWorkflow("ನಾಗರಿಕರಿಗೆ ಹಿಂತಿರುಗಿಸಲು ದಯವಿಟ್ಟು ಕಾರಣ/ಟಿಪ್ಪಣಿ ನಮೂದಿಸಿ.", "Please enter scrutiny remarks before returning to citizen.");
  }
  const mismatchFlag = Boolean(body.step1MismatchFlag);

  if (Array.isArray(body.documents)) {
    const updates: Prisma.DocumentCheckUpdateManyWithWhereWithoutApplicationInput[] = [];
    for (const doc of body.documents) {
      if (!doc || typeof doc.id !== "string" || !Object.values(DocumentStatus).includes(doc.status) ||
          (doc.officerNote !== undefined && (typeof doc.officerNote !== "string" || doc.officerNote.length > 1000))) {
        invalidWorkflow("ದಾಖಲೆಯ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.", "Check the document status and officer note.");
      }
      updates.push({
        where: { id: doc.id },
        data: { status: doc.status, officerNote: doc.officerNote },
      });
    }
    updateData.documents = { updateMany: updates };
  }

  updateData.step1OfficerName = actorName;
  updateData.step1Remarks = remarks;
  updateData.step1MismatchFlag = mismatchFlag;
  updateData.step1CheckedAt = new Date();

  if (body.action === "forward_to_va") {
    updateData.step1Completed = true;
    updateData.step1Recommendation = "FORWARD_TO_VA";
    updateData.currentStep = 2;
    updateData.step2Completed = false;
    updateData.step2AiCrossCheck = Prisma.DbNull;
    updateData.step3AiBrief = Prisma.DbNull;
    updateData.step3NoticeDraft = "";
    updateData.status = ApplicationStatus.PENDING;
    updateData.priorityNoteKn = mismatchFlag
      ? "ದಾಖಲೆ ವ್ಯತ್ಯಾಸ ಗುರುತಿಸಿ VA ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ"
      : "ಹಂತ 2: ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ ಸ್ಥಳ ಪರಿಶೀಲನೆ ಬಾಕಿ";
    updateData.priorityNoteEn = mismatchFlag
      ? "Forwarded to VA with document discrepancy flag"
      : "Step 2: Village Accountant field verification pending";

    auditPayload = {
      step: 1,
      actionType: "FORWARD_TO_VA",
      actionKn: "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಪೂರ್ಣ — VAಗೆ ರವಾನೆ",
      actionEn: "Document Scrutiny Complete — Forwarded to VA",
      details:
        remarks ||
        "ವಿಷಯ ನಿರ್ವಾಹಕರು ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ರವಾನಿಸಿದ್ದಾರೆ.",
    };
  } else if (body.action === "return_step1") {
    updateData.step1Completed = false;
    updateData.step1Recommendation = "RETURN_TO_CITIZEN";
    updateData.currentStep = 1;
    updateData.status = ApplicationStatus.RETURNED;
    const notice =
      (typeof body.noticeDraft === "string" && body.noticeDraft) ||
      `ಪ್ರಿಯ ${existing.applicantName}, ನಿಮ್ಮ ಅರ್ಜಿ (${existing.rdNumber}) ದಾಖಲೆ ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಸ್ಪಷ್ಟ ಮೂಲ ದಾಖಲೆಗಳನ್ನು ಸಲ್ಲಿಸಿ.`;
    updateData.step3NoticeDraft = notice;
    updateData.priorityNoteKn = "ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ";
    updateData.priorityNoteEn = "Returned to citizen for document correction";

    auditPayload = {
      step: 1,
      actionType: "RETURNED_BY_CASEWORKER",
      actionKn: "ತಿದ್ದುಪಡಿಗಾಗಿ ನಾಗರಿಕರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ",
      actionEn: "Returned to Citizen (Step 1)",
      details: `${remarks.trim()}\n\n${notice}`,
    };
  } else {
    auditPayload = {
      step: 1,
      actionType: "SAVE_STEP1",
      actionKn: "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಕರಡು ಉಳಿಸಲಾಗಿದೆ",
      actionEn: "Saved Step 1 Draft",
      details: remarks || "ಹಂತ 1ರ ದಾಖಲೆ ಪರಿಶೀಲನಾ ಟಿಪ್ಪಣಿ ಉಳಿಸಲಾಗಿದೆ.",
    };
  }

  return { updateData, auditPayload };
}
