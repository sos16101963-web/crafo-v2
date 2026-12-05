import { NextResponse } from "next/server";
import {
  CRM_COOKIE_NAME,
  createSessionToken,
  getCrmPassword,
  isCrmAuthenticated,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/crm/auth";

export async function GET() {
  const authenticated = await isCrmAuthenticated();
  return NextResponse.json({
    authenticated,
    configured: Boolean(getCrmPassword()),
    geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { password?: string; remember?: boolean };
    const password = String(body.password || "");
    const remember = body.remember !== false;

    if (!getCrmPassword()) {
      return NextResponse.json(
        { ok: false, error: "CRM_PASSWORD не налаштовано на сервері" },
        { status: 500 }
      );
    }

    if (!verifyPassword(password)) {
      return NextResponse.json(
        { ok: false, error: "Невірний пароль. Спробуйте ще раз." },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    const res = NextResponse.json({
      ok: true,
      authenticated: true,
      geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
    res.cookies.set(CRM_COOKIE_NAME, token, sessionCookieOptions(remember));
    return res;
  } catch (err) {
    console.error("CRM auth POST error:", err);
    return NextResponse.json({ ok: false, error: "Помилка авторизації" }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authenticated: false });
  res.cookies.set(CRM_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
