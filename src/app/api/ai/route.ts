import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getApplicationById, toApplicationDTO } from "@/lib/applications";
import { AIMode, generateContextAwareAI } from "@/lib/aiEngine";
import { ROLE_TO_STEP } from "@/lib/constants";
import { cleanServiceFields } from "@/lib/fieldReport";

const STEP_MODES = {
  1: ["step1_check"],
  2: ["step2_report"],
  3: ["step3_brief", "step3_notice_approve", "step3_notice_return", "step3_notice_reject"],
};

export async function POST(req: NextRequest) {
  try {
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

    const body = await req.json().catch(() => null);
    const step = Number(body?.step);
    if (step !== 1 && step !== 2 && step !== 3) {
      return NextResponse.json({ errorEn: "Invalid workflow step." }, { status: 400 });
    }
    const mode = body.mode ?? STEP_MODES[step][0];
    if (!STEP_MODES[step].includes(mode)) {
      return NextResponse.json({ errorEn: "Invalid AI action for this step." }, { status: 400 });
    }
    const applicationId = typeof body.applicationId === "string" ? body.applicationId : "";
    const extraInput = step === 2 && typeof body.extraInput === "string" ? body.extraInput.slice(0, 10000) : undefined;

    const app = await getApplicationById(applicationId);
    if (!app) {
      return NextResponse.json(
        { error: "ಅರ್ಜಿ ಕಂಡುಬಂದಿಲ್ಲ" },
        { status: 404 }
      );
    }

    if (ROLE_TO_STEP[sessionUser.role] !== step || app.currentStep !== step ||
        app.status === "APPROVED" || app.status === "REJECTED") {
      return NextResponse.json({ error: "ಈ ಹಂತಕ್ಕೆ ಅನುಮತಿ ಇಲ್ಲ.", errorEn: "Only the current step’s officer may request AI assistance." }, { status: 403 });
    }

    const draftText = (value: unknown, saved: string) => typeof value === "string" ? value.trim().slice(0, 500) : saved;
    const income = body.observedIncome;
    if (step === 2 && income != null && (typeof income !== "number" || !Number.isInteger(income) || income < 0 || income > 2147483647)) {
      return NextResponse.json({ error: "ಮಾನ್ಯ ಆದಾಯ ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ.", errorEn: "Enter a valid whole-rupee income." }, { status: 400 });
    }
    const appWithDraft = step === 2 ? {
      ...app,
      step2RoughNotes: extraInput ?? app.step2RoughNotes,
      step2ObservedIncome: app.certificateType === "RESIDENCE" ? null : income === undefined ? app.step2ObservedIncome : income,
      step2ObservedStatus: draftText(body.observedStatus, app.step2ObservedStatus),
      step2WitnessName: draftText(body.witnessName, app.step2WitnessName),
      step2VisitDate: draftText(body.visitDate, app.step2VisitDate),
      step2LocationTag: draftText(body.locationTag, app.step2LocationTag),
      step2ServiceFields: body.serviceFields === undefined ? app.step2ServiceFields : cleanServiceFields(app.certificateType, body.serviceFields),
    } : app;

    const result = await generateContextAwareAI({
      app: appWithDraft,
      step,
      mode: mode as AIMode,
      extraInput,
    });

    const aiJson = JSON.parse(JSON.stringify(result)) as Prisma.InputJsonValue;

    const updateData: Prisma.ApplicationUpdateInput = {};
    if (step === 1) updateData.step1AiOutput = aiJson;
    if (step === 2) updateData.step2AiCrossCheck = aiJson;
    if (step === 3) updateData.step3AiBrief = aiJson;

    const updated = await prisma.application.update({
      where: { id: applicationId, currentStep: step, updatedAt: new Date(app.updatedAt) },
      data: {
        ...updateData,
        auditLogs: {
          create: {
            userId: sessionUser?.id || null,
            actorName: sessionUser?.nameKn || "AI ಸಹಾಯಕ ವ್ಯವಸ್ಥೆ",
            actorRole: sessionUser?.role || "SYSTEM",
            actorRoleKn: sessionUser?.roleKn || "AI ಸಹಾಯಕ",
            step,
            actionType: `AI_${mode.toUpperCase()}`,
            actionKn: `AI ನೆರವು: ${result.titleKn}`,
            actionEn: `AI Assist: ${result.titleEn}`,
            details: `${result.summaryKn} (${result.provider === "gemini" ? result.modelUsed : "Kannada Rule Fallback"})`,
            aiAssisted: true,
            aiSnapshot: aiJson,
          },
        },
      },
      include: {
        documents: { orderBy: { sortOrder: "asc" } },
        auditLogs: { orderBy: { createdAt: "asc" } },
      },
    });

    return NextResponse.json({
      result,
      application: toApplicationDTO(updated),
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "ಅರ್ಜಿ ಬದಲಾಗಿದೆ. ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.", errorEn: "The application changed. Reload and try again." }, { status: 409 });
    }
    console.error("POST /api/ai error:", err);
    return NextResponse.json(
      { error: "AI ಸಹಾಯ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
