import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, setSessionCookie } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seedData";
import { UserRole } from "@/types/application";

const VALID_ROLES: UserRole[] = ["CASEWORKER", "VA", "TAHSILDAR"];

export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseSeeded();
    const current = await getSessionUser();
    if (!current) {
      return NextResponse.json(
        { error: "ದಯವಿಟ್ಟು ಮೊದಲು ಲಾಗಿನ್ ಆಗಿ" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const role = String(body.role || "") as UserRole;
    if (!VALID_ROLES.includes(role)) {
      return NextResponse.json({ error: "ಅಮಾನ್ಯ ಹುದ್ದೆ" }, { status: 400 });
    }

    const targetUser = await prisma.user.findFirst({ where: { role } });
    if (!targetUser) {
      return NextResponse.json(
        { error: "ಅಧಿಕಾರಿ ಖಾತೆ ಕಂಡುಬಂದಿಲ್ಲ" },
        { status: 404 }
      );
    }

    await setSessionCookie(targetUser.id, targetUser.role);

    return NextResponse.json({
      user: {
        id: targetUser.id,
        email: targetUser.email,
        nameKn: targetUser.nameKn,
        nameEn: targetUser.nameEn,
        role: targetUser.role,
        roleKn: targetUser.roleKn,
        roleEn: targetUser.roleEn,
        jurisdictionKn: targetUser.jurisdictionKn,
        jurisdictionEn: targetUser.jurisdictionEn,
      },
    });
  } catch (err) {
    console.error("Role switch error:", err);
    return NextResponse.json(
      { error: "ಹುದ್ದೆ ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
