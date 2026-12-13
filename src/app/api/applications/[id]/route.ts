import { NextRequest, NextResponse } from "next/server";
import { ApplicationStatus, DocumentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getApplicationById, toApplicationDTO } from "@/lib/applications";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const app = await getApplicationById(id);
  if (!app) {
    return NextResponse.json({ error: "ಅರ್ಜಿ ಕಂಡುಬಂದಿಲ್ಲ" }, { status: 404 });
  }
  return NextResponse.json({ application: app });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const existing = await prisma.application.findUnique({
      where: { id },
      include: { documents: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "ಅರ್ಜಿ ಕಂಡುಬಂದಿಲ್ಲ" }, { status: 404 });
    }

    const body = await req.json();
    const sessionUser = await getSessionUser();

    const actorName: string =
      sessionUser?.nameKn || body.actorName || "ಕಂದಾಯ ಅಧಿಕಾರಿ";
    const actorRole: string =
      sessionUser?.role || body.actorRole || "CASEWORKER";
    const actorRoleKn: string =
      sessionUser?.roleKn || body.actorRoleKn || "ಅಧಿಕಾರಿ";
    const aiAssisted = Boolean(body.aiAssisted);

    // Update DocumentCheck statuses if provided
    if (Array.isArray(body.documents)) {
      for (const doc of body.documents) {
        if (doc.id && doc.status) {
          await prisma.documentCheck.updateMany({
            where: { id: doc.id, applicationId: id },
            data: {
              status: doc.status as DocumentStatus,
              officerNote: typeof doc.officerNote === "string" ? doc.officerNote : undefined,
            },
          });
        }
      }
    }

    const updateData: Prisma.ApplicationUpdateInput = {};
    let auditPayload: {
      step: number;
      actionType: string;
      actionKn: string;
      actionEn: string;
      details: string;
    } | null = null;

    if (
      body.action === "save_step1" ||
      body.action === "forward_to_va" ||
      body.action === "return_step1"
    ) {
      const remarks = String(body.step1Remarks ?? existing.step1Remarks ?? "");
      const mismatchFlag = Boolean(body.step1MismatchFlag);

      updateData.step1OfficerName = actorName;
      updateData.step1Remarks = remarks;
      updateData.step1MismatchFlag = mismatchFlag;
      updateData.step1CheckedAt = new Date();

      if (body.action === "forward_to_va") {
        updateData.step1Completed = true;
        updateData.step1Recommendation = "FORWARD_TO_VA";
        updateData.currentStep = 2;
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
        updateData.step3NoticeDraft =
          body.noticeDraft ||
          `ಪ್ರಿಯ ${existing.applicantName}, ನಿಮ್ಮ ಅರ್ಜಿ (${existing.rdNumber}) ದಾಖಲೆ ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಸ್ಪಷ್ಟ ಮೂಲ ದಾಖಲೆಗಳನ್ನು ಸಲ್ಲಿಸಿ.`;
        updateData.priorityNoteKn = "ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ";
        updateData.priorityNoteEn = "Returned to citizen for document correction";

        auditPayload = {
          step: 1,
          actionType: "RETURNED_BY_CASEWORKER",
          actionKn: "ತಿದ್ದುಪಡಿಗಾಗಿ ನಾಗರಿಕರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ",
          actionEn: "Returned to Citizen (Step 1)",
          details:
            remarks ||
            "ಅಪೂರ್ಣ/ಅಸ್ಪಷ್ಟ ದಾಖಲೆಗಳ ಕಾರಣ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ.",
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
    } else if (body.action === "save_step2" || body.action === "complete_step2") {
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
      const observedIncome =
        body.step2ObservedIncome !== undefined &&
        body.step2ObservedIncome !== null &&
        body.step2ObservedIncome !== ""
          ? Number(body.step2ObservedIncome)
          : existing.step2ObservedIncome;

      updateData.step2OfficerName = actorName;
      updateData.step2VisitDate = visitDate;
      updateData.step2LocationTag = locationTag;
      updateData.step2WitnessName = witnessName;
      updateData.step2RoughNotes = roughNotes;
      updateData.step2FieldReport = fieldReport;
      updateData.step2ObservedStatus = observedStatus;
      updateData.step2ObservedIncome = Number.isFinite(observedIncome)
        ? observedIncome
        : null;
      updateData.step2CheckedAt = new Date();

      if (body.action === "complete_step2") {
        const finalReport =
          fieldReport || roughNotes || "ಸ್ಥಳ ಪರಿಶೀಲನೆ ಪೂರ್ಣಗೊಳಿಸಲಾಗಿದೆ.";
        updateData.step2FieldReport = finalReport;
        updateData.step2Completed = true;
        updateData.currentStep = 3;
        updateData.status = ApplicationStatus.PENDING;

        const hasConflict =
          Boolean(observedIncome) &&
          Number(observedIncome) > existing.declaredAnnualIncome * 1.25;

        updateData.priorityNoteKn = hasConflict
          ? `ವೈರುಧ್ಯ ಎಚ್ಚರಿಕೆ: ಘೋಷಿತ ₹${existing.declaredAnnualIncome.toLocaleString("en-IN")} vs ಸ್ಥಳ ₹${Number(observedIncome).toLocaleString("en-IN")}`
          : "ಸ್ಥಳ ವರದಿ ಸಲ್ಲಿಕೆಯಾಗಿದೆ — ತಹಶೀಲ್ದಾರ್ ಅಂತಿಮ ನಿರ್ಣಯ ಬಾಕಿ";
        updateData.priorityNoteEn = hasConflict
          ? `Conflict: Declared ₹${existing.declaredAnnualIncome.toLocaleString("en-IN")} vs Field ₹${Number(observedIncome).toLocaleString("en-IN")}`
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
    } else if (body.action === "final_decision") {
      const decision = String(body.decision || "APPROVED") as
        | "APPROVED"
        | "RETURNED"
        | "REJECTED";
      const decisionNotes = String(body.decisionNotes || "");
      const noticeDraft = String(body.noticeDraft || "");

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
    }

    const updated = await prisma.application.update({
      where: { id },
      data: {
        ...updateData,
        ...(auditPayload
          ? {
              auditLogs: {
                create: {
                  userId: sessionUser?.id || null,
                  actorName,
                  actorRole,
                  actorRoleKn,
                  step: auditPayload.step,
                  actionType: auditPayload.actionType,
                  actionKn: auditPayload.actionKn,
                  actionEn: auditPayload.actionEn,
                  details: auditPayload.details,
                  aiAssisted,
                },
              },
            }
          : {}),
      },
      include: {
        documents: { orderBy: { sortOrder: "asc" } },
        auditLogs: { orderBy: { createdAt: "asc" } },
      },
    });

    return NextResponse.json({ application: toApplicationDTO(updated) });
  } catch (err) {
    console.error("PATCH /api/applications/[id] error:", err);
    return NextResponse.json(
      { error: "ಅರ್ಜಿ ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
