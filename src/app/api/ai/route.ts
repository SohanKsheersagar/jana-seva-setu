import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getApplicationById, toApplicationDTO } from "@/lib/applications";
import { AIMode, generateContextAwareAI } from "@/lib/aiEngine";
import { WorkflowStep } from "@/types/application";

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

    const body = await req.json();
    const applicationId = String(body.applicationId || "");
    const rawStep = Number(body.step);
    const step = (rawStep === 1 || rawStep === 2 || rawStep === 3
      ? rawStep
      : 1) as WorkflowStep;
    const mode = (body.mode || `step${step}_check`) as AIMode;
    const extraInput =
      typeof body.extraInput === "string" ? body.extraInput : undefined;

    const app = await getApplicationById(applicationId);
    if (!app) {
      return NextResponse.json(
        { error: "ಅರ್ಜಿ ಕಂಡುಬಂದಿಲ್ಲ" },
        { status: 404 }
      );
    }

    // Apply any unsaved rough notes / observed income passed in from UI before AI runs
    const appWithDraft = {
      ...app,
      step2RoughNotes:
        step === 2 && extraInput !== undefined ? extraInput : app.step2RoughNotes,
      step2ObservedIncome:
        step === 2 && body.observedIncome
          ? Number(body.observedIncome)
          : app.step2ObservedIncome,
      step2ObservedStatus:
        step === 2 && body.observedStatus
          ? String(body.observedStatus)
          : app.step2ObservedStatus,
      step2WitnessName:
        step === 2 && body.witnessName
          ? String(body.witnessName)
          : app.step2WitnessName,
    };

    const result = await generateContextAwareAI({
      app: appWithDraft,
      step,
      mode,
      extraInput,
    });

    const aiJson = result as unknown as Prisma.InputJsonValue;

    const updateData: Prisma.ApplicationUpdateInput = {};
    if (step === 1) updateData.step1AiOutput = aiJson;
    if (step === 2) updateData.step2AiCrossCheck = aiJson;
    if (step === 3) updateData.step3AiBrief = aiJson;

    const updated = await prisma.application.update({
      where: { id: applicationId },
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
    console.error("POST /api/ai error:", err);
    return NextResponse.json(
      { error: "AI ಸಹಾಯ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
