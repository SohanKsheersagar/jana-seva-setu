import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createNewApplication, listApplications } from "@/lib/applications";
import { prisma } from "@/lib/prisma";
import { seedSampleApplications } from "@/lib/seedData";
import { CertificateType } from "@/types/application";

export async function GET() {
  try {
    const applications = await listApplications();
    return NextResponse.json({ applications });
  } catch (err) {
    console.error("GET /api/applications error:", err);
    return NextResponse.json(
      { error: "ಅರ್ಜಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (body.action === "reset") {
      await seedSampleApplications(prisma, { reset: true });
      const applications = await listApplications();
      return NextResponse.json({ applications, reset: true });
    }

    if (!body.applicantName || !body.certificateType) {
      return NextResponse.json(
        { error: "ಅರ್ಜಿದಾರರ ಹೆಸರು ಮತ್ತು ಪ್ರಮಾಣಪತ್ರದ ವಿಧ ಅಗತ್ಯವಿದೆ" },
        { status: 400 }
      );
    }

    const sessionUser = await getSessionUser();

    const created = await createNewApplication(
      {
        certificateType: body.certificateType as CertificateType,
        applicantName: String(body.applicantName).trim(),
        fatherOrSpouseName: String(body.fatherOrSpouseName || "ನಮೂದಿಸಲಾಗಿಲ್ಲ").trim(),
        mobile: String(body.mobile || "9845000000").trim(),
        aadhaarLast4: String(body.aadhaarLast4 || "1234").slice(-4),
        rationCardNo: String(body.rationCardNo || "KA-RC-2026-101").trim(),
        village: String(body.village || "ವಿಜಯಪುರ").trim(),
        hobli: String(body.hobli || body.village || "ವಿಜಯಪುರ").trim(),
        taluk: String(body.taluk || "ದೇವನಹಳ್ಳಿ").trim(),
        district: String(body.district || "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ").trim(),
        declaredAnnualIncome: Number(body.declaredAnnualIncome) || 120000,
        casteCategory: body.casteCategory ? String(body.casteCategory) : undefined,
        yearsOfResidence: body.yearsOfResidence
          ? Number(body.yearsOfResidence)
          : undefined,
        purposeKn: String(body.purposeKn || "ಸರ್ಕಾರಿ ಸೇವೆ").trim(),
        purposeEn: body.purposeEn ? String(body.purposeEn) : undefined,
      },
      sessionUser
        ? {
            id: sessionUser.id,
            nameKn: sessionUser.nameKn,
            role: sessionUser.role,
            roleKn: sessionUser.roleKn,
          }
        : undefined
    );

    return NextResponse.json({ application: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/applications error:", err);
    return NextResponse.json(
      { error: "ಅರ್ಜಿ ದಾಖಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
