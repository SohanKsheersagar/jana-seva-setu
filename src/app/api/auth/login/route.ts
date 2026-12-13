import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { ensureDatabaseSeeded } from "@/lib/seedData";

export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseSeeded();
    const body = await req.json();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");
    const demoQuick = Boolean(body.demoQuick);

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        {
          error: "ದಯವಿಟ್ಟು ಮಾನ್ಯ ಅಧಿಕೃತ ಇಮೇಲ್ ವಿಳಾಸವನ್ನು ನಮೂದಿಸಿ",
          errorEn: "Please enter a valid official email address.",
        },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        {
          error: "ತಪ್ಪು ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್. ಕೆಳಗಿನ ಡೆಮೊ ಖಾತೆಗಳನ್ನು ಬಳಸಿ.",
          errorEn: "Invalid email or password. Use one of the demo accounts below.",
        },
        { status: 401 }
      );
    }

    if (!demoQuick && !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        {
          error: "ತಪ್ಪು ಇಮೇಲ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್. (Demo Password: seva2026)",
          errorEn: "Incorrect password. (Demo Password: seva2026)",
        },
        { status: 401 }
      );
    }

    await setSessionCookie(user.id, user.role);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        nameKn: user.nameKn,
        nameEn: user.nameEn,
        role: user.role,
        roleKn: user.roleKn,
        roleEn: user.roleEn,
        jurisdictionKn: user.jurisdictionKn,
        jurisdictionEn: user.jurisdictionEn,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "ಲಾಗಿನ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ" },
      { status: 500 }
    );
  }
}
