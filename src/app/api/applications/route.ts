import { NextRequest, NextResponse } from "next/server";
import {
  createApplication,
  readApplications,
  resetApplications,
} from "@/lib/store";

export async function GET() {
  const applications = readApplications();
  return NextResponse.json({ applications });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (body.action === "reset") {
      const applications = resetApplications();
      return NextResponse.json({ applications, reset: true });
    }

    if (!body.applicantName || !body.certificateType) {
      return NextResponse.json(
        { error: "ಅರ್ಜಿದಾರರ ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣಪತ್ರದ ವಿಧ ಅಗತ್ಯವಿದೆ" },
        { status: 400 }
      );
    }

    const created = createApplication({
      certificateType: body.certificateType,
      applicantName: body.applicantName,
      fatherOrSpouseName: body.fatherOrSpouseName || "ನಮೂದಿಸಲಾಗಿಲ್ಲ",
      mobile: body.mobile || "9845000000",
      aadhaarLast4: body.aadhaarLast4 || "1234",
      rationCardNo: body.rationCardNo || "MND-NEW-2026",
      village: body.village || "ಕಿಕ್ಕೇರಿ",
      declaredAnnualIncome: Number(body.declaredAnnualIncome) || 120000,
      casteCategory: body.casteCategory,
      yearsOfResidence: body.yearsOfResidence
        ? Number(body.yearsOfResidence)
        : undefined,
      purposeKn: body.purposeKn || "ಸರ್ಕಾರಿ ಸೇವೆ",
    });

    return NextResponse.json({ application: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "ಅರ್ಜಿ ದಾಖಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
