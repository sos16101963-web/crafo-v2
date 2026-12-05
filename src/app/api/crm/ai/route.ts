import { NextResponse } from "next/server";
import { isCrmAuthenticated } from "@/lib/crm/auth";
import { askCrmAi } from "@/lib/crm/ai-engine";
import { listCrmOrders } from "@/lib/crm/sheets";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await isCrmAuthenticated())) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { query?: string };
    const query = String(body.query || "").trim();
    if (!query) {
      return NextResponse.json(
        { ok: false, error: "Скажіть або напишіть запитання" },
        { status: 400 }
      );
    }

    const { orders, needsScriptUpgrade } = await listCrmOrders();
    if (needsScriptUpgrade) {
      return NextResponse.json({
        ok: true,
        engine: "local",
        answer:
          "Чтобы ИИ-помощник мог видеть ваши заказы из Google Таблицы, нужно один раз обновить скрипт Apps Script (инструкция ниже в жёлтом баннере).",
        spokenText:
          "Нужно один раз обновить скрипт в Google Таблице, чтобы я увидел все ваши заказы.",
      });
    }

    const result = await askCrmAi(query, orders);
    return NextResponse.json(result);
  } catch (err) {
    console.error("CRM AI error:", err);
    return NextResponse.json(
      {
        ok: false,
        answer: "Не удалось обработать голосовой запрос.",
        spokenText: "Не удалось обработать запрос. Попробуйте ещё раз.",
        engine: "local",
        error: err instanceof Error ? err.message : "AI error",
      },
      { status: 500 }
    );
  }
}
