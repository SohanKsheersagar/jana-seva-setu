import { NextRequest, NextResponse } from "next/server";
import { getApplicationById } from "@/lib/store";
import { generateStepAssistance } from "@/lib/aiEngine";
import { WorkflowStep } from "@/types/application";

export async function POST(req: NextRequest) {
  try {
    const { applicationId, step, extraInput } = await req.json();
    const app = getApplicationById(applicationId);
    if (!app) {
      return NextResponse.json(
        { error: "ಅರ್ಜಿ ಕಂಡುಬಂದಿಲ್ಲ" },
        { status: 404 }
      );
    }
    const result = await generateStepAssistance(
      app,
      Number(step) as WorkflowStep,
      extraInput
    );
    return NextResponse.json({ result });
  } catch {
    return NextResponse.json(
      { error: "AI ಸಹಾಯ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
