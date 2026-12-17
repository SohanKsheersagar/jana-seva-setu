import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createNewApplication } from "@/lib/applicationIntake";
import { listApplications } from "@/lib/applications";
import { buildDynamicChecklistTemplates } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { seedSampleApplications } from "@/lib/seedData";

export async function GET() {
  if (!(await getSessionUser())) return signInRequired();
  try {
    return NextResponse.json({ applications: await listApplications() });
  } catch (err) {
    console.error("GET /api/applications error:", err);
    return NextResponse.json({ error: "ಅರ್ಜಿಗಳನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return signInRequired();
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return invalidIntake();

  try {
    if (body.action === "reset") {
      await seedSampleApplications(prisma, { reset: true });
      return NextResponse.json({ applications: await listApplications(), reset: true });
    }

    const { certificateType } = body;
    const read = (key: string) => typeof body[key] === "string" ? body[key].trim() : "";
    const applicantName = read("applicantName");
    const aadhaarLast4 = read("aadhaarLast4");
    const income = body.declaredAnnualIncome == null ? 120000 : Number(body.declaredAnnualIncome);
    const years = body.yearsOfResidence == null || body.yearsOfResidence === "" ? undefined : Number(body.yearsOfResidence);
    if (
      (certificateType !== "INCOME" && certificateType !== "CASTE_INCOME" && certificateType !== "RESIDENCE") ||
      !applicantName || (body.aadhaarLast4 != null && (typeof body.aadhaarLast4 !== "string" || (aadhaarLast4 && !/^\d{4}$/.test(aadhaarLast4)))) ||
      !Number.isInteger(income) || income < 0 || income > 2147483647 ||
      (years !== undefined && (!Number.isInteger(years) || years < 0 || years > 150))
    ) return invalidIntake();

    const documentRefs: Record<string, string> = {};
    for (const { docKey } of buildDynamicChecklistTemplates(certificateType)) {
      if (docKey === "aadhaar" || docKey === "ration_card") continue;
      const ref = body.documentRefs?.[docKey];
      if (ref === undefined) continue;
      if (typeof ref !== "string" || ref.length > 160) return invalidIntake();
      documentRefs[docKey] = ref.trim();
    }

    const village = read("village") || "ವಿಜಯಪುರ";
    const application = await createNewApplication({
      certificateType,
      applicantName,
      fatherOrSpouseName: read("fatherOrSpouseName"),
      mobile: read("mobile"),
      aadhaarLast4,
      rationCardNo: read("rationCardNo"),
      village,
      hobli: read("hobli") || village,
      taluk: read("taluk") || "ದೇವನಹಳ್ಳಿ",
      district: read("district") || "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ",
      declaredAnnualIncome: income,
      casteCategory: certificateType === "CASTE_INCOME" ? read("casteCategory") : undefined,
      yearsOfResidence: certificateType === "RESIDENCE" ? years : undefined,
      purposeKn: read("purposeKn") || "ಸರ್ಕಾರಿ ಸೇವೆ",
      purposeEn: read("purposeEn"),
      documentRefs,
    }, sessionUser);
    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    console.error("POST /api/applications error:", err);
    return NextResponse.json({ error: "ಅರ್ಜಿ ದಾಖಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" }, { status: 500 });
  }
}

function signInRequired() {
  return NextResponse.json({ error: "ದಯವಿಟ್ಟು ಮೊದಲು ಲಾಗಿನ್ ಆಗಿ", errorEn: "Please sign in first." }, { status: 401 });
}

function invalidIntake() {
  return NextResponse.json({
    error: "ಅರ್ಜಿಯ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ. ಆಧಾರ್‌ನ ಕೊನೆಯ ನಾಲ್ಕು ಅಂಕೆಗಳನ್ನು ಮಾತ್ರ ನಮೂದಿಸಿ.",
    errorEn: "Check the application details. Enter only the last four digits of Aadhaar.",
  }, { status: 400 });
}
