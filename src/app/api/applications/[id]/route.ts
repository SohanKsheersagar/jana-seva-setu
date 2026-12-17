import { NextRequest, NextResponse } from "next/server";
import { ApplicationStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getApplicationById, toApplicationDTO } from "@/lib/applications";
import { ROLE_TO_STEP } from "@/lib/constants";
import { WorkflowError } from "@/lib/workflow/action";
import { applyScrutiny } from "@/lib/workflow/scrutiny";
import { applyFieldVisit } from "@/lib/workflow/fieldVisit";
import { applyDecision } from "@/lib/workflow/decision";

const actions = {
  save_step1: { step: 1, apply: applyScrutiny },
  forward_to_va: { step: 1, apply: applyScrutiny },
  return_step1: { step: 1, apply: applyScrutiny },
  save_step2: { step: 2, apply: applyFieldVisit },
  complete_step2: { step: 2, apply: applyFieldVisit },
  final_decision: { step: 3, apply: applyDecision },
};

type DetailContext = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: DetailContext) {
  if (!(await getSessionUser())) return signInRequired();
  const { id } = await params;
  const application = await getApplicationById(id);
  if (!application) return notFound();
  return NextResponse.json({ application });
}

export async function PATCH(req: NextRequest, { params }: DetailContext) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return signInRequired();
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body.action !== "string" || !Object.hasOwn(actions, body.action)) {
    return NextResponse.json({ error: "ಅಮಾನ್ಯ ಕ್ರಮ.", errorEn: "Invalid workflow action." }, { status: 400 });
  }
  const { step, apply } = actions[body.action as keyof typeof actions];

  try {
    const existing = await prisma.application.findUnique({ where: { id } });
    if (!existing) return notFound();
    if (existing.status === ApplicationStatus.APPROVED || existing.status === ApplicationStatus.REJECTED) {
      return NextResponse.json({
        error: "ಈ ಅರ್ಜಿಯ ಅಂತಿಮ ನಿರ್ಣಯ ಈಗಾಗಲೇ ಪೂರ್ಣಗೊಂಡಿದೆ.",
        errorEn: "This application is already finalized and cannot be modified.",
      }, { status: 400 });
    }
    if (existing.currentStep !== step || ROLE_TO_STEP[sessionUser.role] !== step) {
      return NextResponse.json({
        error: "ಈ ಹಂತಕ್ಕೆ ಅನುಮತಿ ಇಲ್ಲ.",
        errorEn: "Only the current step’s officer may make this change.",
      }, { status: 403 });
    }

    const { updateData, auditPayload } = apply(existing, body, sessionUser.nameKn);
    const updated = await prisma.application.update({
      where: { id, currentStep: step, updatedAt: existing.updatedAt },
      data: {
        ...updateData,
        auditLogs: {
          create: {
            ...auditPayload,
            userId: sessionUser.id,
            actorName: sessionUser.nameKn,
            actorRole: sessionUser.role,
            actorRoleKn: sessionUser.roleKn,
            aiAssisted: body.aiAssisted === true,
          },
        },
      },
      include: {
        documents: { orderBy: { sortOrder: "asc" } },
        auditLogs: { orderBy: { createdAt: "asc" } },
      },
    });
    return NextResponse.json({ application: toApplicationDTO(updated) });
  } catch (err) {
    if (err instanceof WorkflowError) {
      return NextResponse.json({ error: err.messageKn, errorEn: err.message }, { status: 400 });
    }
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2025") {
      return NextResponse.json({ error: "ಅರ್ಜಿ ಬದಲಾಗಿದೆ. ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.", errorEn: "The application changed. Reload and try again." }, { status: 409 });
    }
    console.error("PATCH /api/applications/[id] error:", err);
    return NextResponse.json({ error: "ಅರ್ಜಿ ನವೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" }, { status: 500 });
  }
}

function signInRequired() {
  return NextResponse.json({ error: "ದಯವಿಟ್ಟು ಮೊದಲು ಲಾಗಿನ್ ಆಗಿ", errorEn: "Please sign in first." }, { status: 401 });
}

function notFound() {
  return NextResponse.json({ error: "ಅರ್ಜಿ ಕಂಡುಬಂದಿಲ್ಲ", errorEn: "Application not found." }, { status: 404 });
}
