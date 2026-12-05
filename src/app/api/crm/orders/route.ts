import { NextResponse } from "next/server";
import { isCrmAuthenticated } from "@/lib/crm/auth";
import { computeCrmMetrics } from "@/lib/crm/ai-engine";
import {
  createCrmOrder,
  deleteCrmOrder,
  listCrmOrders,
  updateCrmOrder,
} from "@/lib/crm/sheets";
import type { CrmOrderInput } from "@/lib/crm/types";

export const dynamic = "force-dynamic";

async function unauthorized() {
  return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
}

export async function GET() {
  if (!(await isCrmAuthenticated())) return unauthorized();

  try {
    const { orders, sheetUrl, needsScriptUpgrade } = await listCrmOrders();
    const metrics = computeCrmMetrics(orders);
    return NextResponse.json({
      ok: true,
      orders,
      metrics,
      sheetUrl,
      needsScriptUpgrade: Boolean(needsScriptUpgrade),
      geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  } catch (err) {
    console.error("CRM GET orders error:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Помилка завантаження замовлень" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  if (!(await isCrmAuthenticated())) return unauthorized();

  try {
    const body = (await req.json()) as CrmOrderInput;
    if (!body.name?.trim() || !body.itemsText?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Вкажіть ім'я клієнта та склад замовлення" },
        { status: 400 }
      );
    }

    const created = await createCrmOrder(body);
    return NextResponse.json({ ok: true, ...created });
  } catch (err) {
    console.error("CRM POST order error:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Помилка створення замовлення" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  if (!(await isCrmAuthenticated())) return unauthorized();

  try {
    const body = (await req.json()) as {
      rowNumber: number;
      orderNumber: string;
      patch: Partial<CrmOrderInput>;
    };

    if (!body.rowNumber || !body.orderNumber || !body.patch) {
      return NextResponse.json({ ok: false, error: "Невірні параметри оновлення" }, { status: 400 });
    }

    const updated = await updateCrmOrder(body.rowNumber, body.orderNumber, body.patch);
    return NextResponse.json({ ok: true, ...updated });
  } catch (err) {
    console.error("CRM PATCH order error:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Помилка оновлення замовлення" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  if (!(await isCrmAuthenticated())) return unauthorized();

  try {
    const body = (await req.json()) as { rowNumber: number; orderNumber: string };
    if (!body.rowNumber || !body.orderNumber) {
      return NextResponse.json({ ok: false, error: "Не вказано замовлення для видалення" }, { status: 400 });
    }

    await deleteCrmOrder(body.rowNumber, body.orderNumber);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("CRM DELETE order error:", err);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Помилка видалення замовлення" },
      { status: 500 }
    );
  }
}
