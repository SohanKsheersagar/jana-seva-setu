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
    if (!sessionUser) {
      return NextResponse.json(
        {
          error: "ದಯವಿಟ್ಟು ಮೊದಲು ಲಾಗಿನ್ ಆಗಿ",
          errorEn: "Please sign in first.",
        },
        { status: 401 }
      );
    }

    if (
      existing.status === ApplicationStatus.APPROVED ||
      existing.status === ApplicationStatus.REJECTED
    ) {
      return NextResponse.json(
        {
          error: "ಈ ಅರ್ಜಿಯ ಅಂತಿಮ ನಿರ್ಣಯ ಈಗಾಗಲೇ ಪೂರ್ಣಗೊಂಡಿದೆ.",
          errorEn: "This application is already finalized and cannot be modified.",
        },
        { status: 400 }
      );
    }

    const actorName: string = sessionUser.nameKn;
    const actorRole: string = sessionUser.role;
    const actorRoleKn: string = sessionUser.roleKn;
    const aiAssisted = Boolean(body.aiAssisted);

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
      if (actorRole !== "CASEWORKER" || existing.currentStep !== 1) {
        return NextResponse.json(
          {
            error:
              "ಹಂತ 1ರಲ್ಲಿ ಕ್ರಮ ಕೈಗೊಳ್ಳಲು ವಿಷಯ ನಿರ್ವಾಹಕರ (Caseworker) ಹುದ್ದೆಯಲ್ಲಿರಬೇಕು.",
            errorEn:
              "Switch role to Caseworker to act on Step 1.",
          },
          { status: 403 }
        );
      }

      const remarks = String(body.step1Remarks ?? existing.step1Remarks ?? "");
      if (body.action === "return_step1" && !remarks.trim()) {
        return NextResponse.json(
          {
            error: "ನಾಗರಿಕರಿಗೆ ಹಿಂತಿರುಗಿಸಲು ದಯವಿಟ್ಟು ಕಾರಣ/ಟಿಪ್ಪಣಿ ನಮೂದಿಸಿ.",
            errorEn: "Please enter scrutiny remarks before returning to citizen.",
          },
          { status: 400 }
        );
      }
      const mismatchFlag = Boolean(body.step1MismatchFlag);

      if (Array.isArray(body.documents)) {
        for (const doc of body.documents) {
          if (doc.id && doc.status) {
            await prisma.documentCheck.updateMany({
              where: { id: doc.id, applicationId: id },
              data: {
                status: doc.status as DocumentStatus,
                officerNote:
                  typeof doc.officerNote === "string" ? doc.officerNote : undefined,
              },
            });
          }
        }
      }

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
      if (actorRole !== "VA" || existing.currentStep !== 2) {
        return NextResponse.json(
          {
            error:
              "ಹಂತ 2ರಲ್ಲಿ ಕ್ರಮ ಕೈಗೊಳ್ಳಲು ಗ್ರಾಮ ಆಡಳಿತಾಧಿಕಾರಿ (VA) ಹುದ್ದೆಗೆ ಬದಲಿಸಿ.",
            errorEn: "Switch role to Village Accountant (VA) to act on Step 2.",
          },
          { status: 403 }
        );
      }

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

      if (observedIncome !== null && observedIncome !== undefined && (!Number.isFinite(observedIncome) || observedIncome < 0)) {
        return NextResponse.json(
          {
            error: "ದಯವಿಟ್ಟು ಮಾನ್ಯ ಧನಾತ್ಮಕ ಆದಾಯ ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ.",
            errorEn: "Please enter a valid non-negative observed income.",
          },
          { status: 400 }
        );
      }

      if (
        body.action === "complete_step2" &&
        !roughNotes.trim() &&
        !fieldReport.trim()
      ) {
        return NextResponse.json(
          {
            error:
              "ಸ್ಥಳ ವರದಿ ಸಲ್ಲಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ಕ್ಷೇತ್ರ ಟಿಪ್ಪಣಿ ಅಥವಾ ಔಪಚಾರಿಕ ವರದಿಯನ್ನು ನಮೂದಿಸಿ.",
            errorEn:
              "Please enter rough field notes or a formal field verification report before submitting.",
          },
          { status: 400 }
        );
      }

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
      if (actorRole !== "TAHSILDAR" || existing.currentStep !== 3) {
        return NextResponse.json(
          {
            error:
              "ಹಂತ 3ರಲ್ಲಿ ಅಂತಿಮ ನಿರ್ಣಯ ಕೈಗೊಳ್ಳಲು ತಹಶೀಲ್ದಾರ್ (Tahsildar) ಹುದ್ದೆಗೆ ಬದಲಿಸಿ.",
            errorEn: "Switch role to Tahsildar to act on Step 3.",
          },
          { status: 403 }
        );
      }

      const decision = String(body.decision || "APPROVED") as
        | "APPROVED"
        | "RETURNED"
        | "REJECTED";
      const decisionNotes = String(body.decisionNotes || "");
      const noticeDraft = String(body.noticeDraft || "");

      if (
        (decision === "RETURNED" || decision === "REJECTED") &&
        !noticeDraft.trim() &&
        !decisionNotes.trim()
      ) {
        return NextResponse.json(
          {
            error:
              "ಹಿಂತಿರುಗಿಸಲು ಅಥವಾ ತಿರಸ್ಕರಿಸಲು ದಯವಿಟ್ಟು ನಾಗರಿಕ ನೋಟಿಸ್ ಅಥವಾ ಕಾರಣವನ್ನು ನಮೂದಿಸಿ.",
            errorEn:
              "Please enter a reason or citizen notice before returning or rejecting.",
          },
          { status: 400 }
        );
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
