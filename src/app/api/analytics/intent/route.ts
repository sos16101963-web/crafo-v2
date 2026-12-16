import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Telegram notifications without a customer phone number are intentionally disabled.
 * All quick orders require a phone number and are routed through /api/checkout.
 */
export async function POST() {
  return NextResponse.json({ ok: true, skipped: "disabled_without_phone" });
}
