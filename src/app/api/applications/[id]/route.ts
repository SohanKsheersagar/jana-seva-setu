import { NextRequest, NextResponse } from "next/server";
import { getApplicationById, updateApplication } from "@/lib/store";
import { Application, HistoryEvent, WorkflowStep } from "@/types/application";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const app = getApplicationById(id);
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
  const existing = getApplicationById(id);
  if (!existing) {
    return NextResponse.json({ error: "ಅರ್ಜಿ ಕಂಡುಬಂದಿಲ್ಲ" }, { status: 404 });
  }

  try {
    const body = await req.json();
    const now = new Date().toISOString();
    const actorName: string = body.actorName || "ಅಧಿಕಾರಿ";
    const actorRoleKn: string = body.actorRoleKn || "ಕಂದಾಯ ಅಧಿಕಾರಿ";
    const aiAssisted = Boolean(body.aiAssisted);

    const updated: Application = JSON.parse(JSON.stringify(existing));

    const addHistory = (
      step: WorkflowStep,
      actionKn: string,
      actionEn: string,
      details: string
    ) => {
      const event: HistoryEvent = {
        id: `h-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timestamp: now,
        actorName,
        actorRoleKn,
        step,
        actionKn,
        actionEn,
        details,
        aiAssisted,
      };
      updated.history.push(event);
    };

    if (body.documents) {
      updated.documents = body.documents;
    }

    if (body.action === "save_step1" || body.action === "complete_step1") {
      updated.step1 = {
        ...updated.step1,
        ...body.step1,
        officerName: actorName,
        checkedAt: now,
        completed: body.action === "complete_step1",
      };
      if (body.action === "complete_step1") {
        updated.currentStep = 2;
        updated.status = "in_progress";
        addHistory(
          1,
          "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಪೂರ್ಣ",
          "Documents Verified",
          updated.step1.remarks || "ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಸ್ಥಳ ಪರಿಶೀಲನೆಗೆ ಕಳುಹಿಸಲಾಗಿದೆ."
        );
      } else {
        addHistory(
          1,
          "ದಾಖಲೆ ಟಿಪ್ಪಣಿ ಉಳಿಸಲಾಗಿದೆ",
          "Document Check Saved",
          updated.step1.remarks || "ದಾಖಲೆ ಪರಿಶೀಲನೆ ಪ್ರಗತಿಯಲ್ಲಿದೆ."
        );
      }
    } else if (body.action === "save_step2" || body.action === "complete_step2") {
      updated.step2 = {
        ...updated.step2,
        ...body.step2,
        officerName: actorName,
        checkedAt: now,
        completed: body.action === "complete_step2",
      };
      if (body.action === "complete_step2") {
        updated.currentStep = 3;
        updated.status = "in_progress";
        addHistory(
          2,
          "ಸ್ಥಳ ಮಹಜರ್ ಪೂರ್ಣ",
          "Field Inspection Completed",
          `${updated.step2.witnessName || "ಸ್ಥಳೀಯ ಸಾಕ್ಷಿ"} ಸಮ್ಮುಖದಲ್ಲಿ ಮಹಜರ್ ಪೂರ್ಣಗೊಳಿಸಿ ಕಂದಾಯ ನಿರೀಕ್ಷಕರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ.`
        );
      } else {
        addHistory(
          2,
          "ಸ್ಥಳ ಪರಿಶೀಲನೆ ಉಳಿಸಲಾಗಿದೆ",
          "Field Notes Saved",
          "ಸ್ಥಳ ಪರಿಶೀಲನಾ ಟಿಪ್ಪಣಿಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ."
        );
      }
    } else if (body.action === "complete_step3") {
      updated.step3 = {
        ...updated.step3,
        ...body.step3,
        officerName: actorName,
        checkedAt: now,
        completed: true,
      };
      if (updated.step3.riRecommendation === "return_to_va") {
        updated.currentStep = 2;
        updated.status = "in_progress";
        addHistory(
          3,
          "ಮರುಪರಿಶೀಲನೆಗೆ VAಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ",
          "Returned to VA for Re-inspection",
          updated.step3.remarks || "ಸ್ಥಳ ಮರುಪರಿಶೀಲನೆಗಾಗಿ ಗ್ರಾಮ ಲೆಕ್ಕಾಧಿಕಾರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ."
        );
      } else {
        updated.currentStep = 4;
        updated.status = "in_progress";
        addHistory(
          3,
          "ಕಂದಾಯ ನಿರೀಕ್ಷಕರ ಶಿಫಾರಸು ಪೂರ್ಣ",
          "RI Recommendation Submitted",
          updated.step3.remarks || "ತಹಶೀಲ್ದಾರ್ ಅಂತಿಮ ಆದೇಶಕ್ಕೆ ಕಡತ ಮಂಡಿಸಲಾಗಿದೆ."
        );
      }
    } else if (body.action === "final_decision") {
      const decision: "approved" | "returned" | "rejected" = body.decision;
      const certNum =
        decision === "approved"
          ? `RD00384920${Math.floor(10000 + Math.random() * 89999)}`
          : undefined;

      updated.step4 = {
        completed: decision !== "returned",
        officerName: actorName,
        finalAction: decision,
        certificateNumber: certNum,
        returnReasons: body.returnReasons || [],
        decisionRemarks: body.decisionRemarks || "",
        citizenSmsDraft: body.citizenSmsDraft || "",
        decidedAt: now,
      };

      if (decision === "approved") {
        updated.status = "approved";
        updated.currentStep = 4;
        addHistory(
          4,
          `ಅರ್ಜಿ ಅನುಮೋದಿತ (${certNum})`,
          "Application Approved",
          body.decisionRemarks || "ಪ್ರಮಾಣಪತ್ರ ಮಂಜೂರು ಮಾಡಲಾಗಿದೆ."
        );
      } else if (decision === "returned") {
        updated.status = "returned";
        updated.currentStep = 1;
        addHistory(
          4,
          "ತಿದ್ದುಪಡಿಗಾಗಿ ಅರ್ಜಿದಾರರಿಗೆ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ",
          "Returned to Citizen",
          body.decisionRemarks || "ದಾಖಲೆ ತಿದ್ದುಪಡಿಗಾಗಿ ಹಿಂತಿರುಗಿಸಲಾಗಿದೆ."
        );
      } else {
        updated.status = "rejected";
        updated.currentStep = 4;
        addHistory(
          4,
          "ಅರ್ಜಿ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ",
          "Application Rejected",
          body.decisionRemarks || "ನಿಯಮಾನುಸಾರ ಅರ್ಜಿ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ."
        );
      }
    }

    const saved = updateApplication(updated);
    return NextResponse.json({ application: saved });
  } catch {
    return NextResponse.json(
      { error: "ಅರ್ಜಿ ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
