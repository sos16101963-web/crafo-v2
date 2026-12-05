import crypto from "crypto";
import { cookies } from "next/headers";

export const CRM_COOKIE_NAME = "crafo_crm_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 днів

function getSessionSecret(): string {
  return (
    process.env.CRM_SESSION_SECRET?.trim() ||
    process.env.GOOGLE_SHEETS_WEBHOOK_SECRET?.trim() ||
    process.env.CRM_PASSWORD?.trim() ||
    ""
  );
}

export function getCrmPassword(): string {
  return process.env.CRM_PASSWORD?.trim() || "";
}

export function verifyPassword(input: string): boolean {
  const expected = getCrmPassword();
  if (!expected || !input) return false;

  const a = Buffer.from(input.trim(), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("CRM session secret is not configured");
  }
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = `crafo-crm:${exp}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return `${payload}:${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const secret = getSessionSecret();
  if (!secret) return false;

  const parts = token.split(":");
  if (parts.length !== 3 || parts[0] !== "crafo-crm") return false;

  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }

  const payload = `${parts[0]}:${parts[1]}`;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  const a = Buffer.from(parts[2], "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isCrmAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(CRM_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function sessionCookieOptions(remember = true) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    ...(remember ? { maxAge: SESSION_MAX_AGE_SECONDS } : {}),
  };
}
