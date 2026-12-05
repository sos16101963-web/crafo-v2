import type { CrmOrder, CrmOrderInput } from "./types";

function getSheetsConfig() {
  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim() || "";
  const secret = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET?.trim() || "";
  return { url, secret };
}

export function normalizeDateToIso(raw: string | undefined | null): string {
  if (!raw) return "";
  const s = String(raw).trim();
  if (!s) return "";

  // yyyy-MM-dd (or ISO timestamp)
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  // dd.MM.yyyy (with optional time)
  const dotMatch = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (dotMatch) {
    const dd = dotMatch[1].padStart(2, "0");
    const mm = dotMatch[2].padStart(2, "0");
    return `${dotMatch[3]}-${mm}-${dd}`;
  }

  // dd/MM/yyyy
  const slashMatch = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashMatch) {
    const dd = slashMatch[1].padStart(2, "0");
    const mm = slashMatch[2].padStart(2, "0");
    return `${slashMatch[3]}-${mm}-${dd}`;
  }

  return "";
}

export function isoToDisplayDate(iso: string): string {
  if (!iso) return "";
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${m[3]}.${m[2]}.${m[1]}`;
}

export function formatPhoneForLinks(phone: string): {
  tel: string;
  intl: string;
  tg: string;
  viber: string;
} {
  const digits = String(phone || "").replace(/\D/g, "");
  let intl = "";
  if (digits.length === 10 && digits.startsWith("0")) {
    intl = `+38${digits}`;
  } else if (digits.length === 12 && digits.startsWith("380")) {
    intl = `+${digits}`;
  } else if (digits.length > 0) {
    intl = `+${digits}`;
  }

  return {
    tel: intl || phone.trim(),
    intl,
    tg: intl ? `https://t.me/${intl}` : "",
    viber: intl ? `viber://chat?number=${encodeURIComponent(intl)}` : "",
  };
}

function normalizeOrder(raw: Record<string, unknown>, idx: number): CrmOrder {
  const createdAt = String(raw.createdAt ?? "").trim();
  const createdDateIso =
    normalizeDateToIso(String(raw.createdDateIso ?? "")) ||
    normalizeDateToIso(createdAt);

  const deliveryRaw = String(raw.deliveryDate ?? "").trim();
  const deliveryDate = normalizeDateToIso(deliveryRaw);
  const deliveryDateDisplay = deliveryDate
    ? isoToDisplayDate(deliveryDate)
    : deliveryRaw;

  const rawTotal = raw.total;
  const total =
    typeof rawTotal === "number"
      ? rawTotal
      : Number(String(rawTotal ?? "0").replace(/[^\d.,-]/g, "").replace(",", ".")) || 0;

  return {
    rowNumber: Number(raw.rowNumber) || idx + 2,
    orderNumber: String(raw.orderNumber ?? "").trim() || `#${101 + idx}`,
    createdAt,
    createdDateIso,
    deliveryDate,
    deliveryDateDisplay,
    status: String(raw.status ?? "").trim() || "🆕 Новый",
    channel: String(raw.channel ?? "").trim() || "🌐 Сайт",
    messenger: String(raw.messenger ?? "").trim(),
    name: String(raw.name ?? "").trim(),
    phone: String(raw.phone ?? "").trim().replace(/^'/, ""),
    chatLink: String(raw.chatLink ?? "").trim(),
    city: String(raw.city ?? "").trim(),
    itemsText: String(raw.itemsText ?? "").trim(),
    note: String(raw.note ?? "").trim(),
    total,
    payment: String(raw.payment ?? "").trim() || "❌ Не оплачено",
    ttn: String(raw.ttn ?? "").trim().replace(/^'/, ""),
    sourceInfo: String(raw.sourceInfo ?? "").trim(),
  };
}

async function callSheetsWebhook(payload: Record<string, unknown>) {
  const { url, secret } = getSheetsConfig();
  if (!url) {
    throw new Error("GOOGLE_SHEETS_WEBHOOK_URL is not configured");
  }

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      secret,
      ...payload,
    }),
  });

  const text = await res.text();
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      `Google Sheets повернув некоректну відповідь (HTTP ${res.status}). Перевірте, що скрипт Apps Script оновлено та розгорнуто.`
    );
  }

  if (!parsed.ok) {
    throw new Error(String(parsed.error || "Помилка Google Sheets скрипта"));
  }
  return parsed;
}

export async function listCrmOrders(): Promise<{
  orders: CrmOrder[];
  sheetUrl: string;
  needsScriptUpgrade?: boolean;
}> {
  const data = await callSheetsWebhook({ action: "list" });

  // Якщо скрипт ще старої версії (не підтримує action: "list"), він поверне { ok: true, orderNumber: ... } без масиву orders
  if (!Array.isArray(data.orders)) {
    return {
      orders: [],
      sheetUrl: typeof data.sheetUrl === "string" ? data.sheetUrl : "",
      needsScriptUpgrade: true,
    };
  }

  const orders = (data.orders as Record<string, unknown>[]).map(normalizeOrder);
  return {
    orders,
    sheetUrl: typeof data.sheetUrl === "string" ? data.sheetUrl : "",
  };
}

export async function createCrmOrder(input: CrmOrderInput): Promise<{
  orderNumber: string;
  rowNumber?: number;
  order?: CrmOrder;
  telegramSent: boolean;
}> {
  const now = new Date().toLocaleString("uk-UA", {
    timeZone: "Europe/Kyiv",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const deliveryIso = normalizeDateToIso(input.deliveryDate);
  const deliveryDisplay = deliveryIso ? isoToDisplayDate(deliveryIso) : "";
  const phoneLinks = formatPhoneForLinks(input.phone);

  const data = await callSheetsWebhook({
    action: "create",
    createdAt: now,
    deliveryDate: deliveryDisplay,
    status: input.status || "🆕 Новый",
    channel: input.channel || "📞 Личный звонок",
    messenger: input.messenger || "",
    name: input.name.trim(),
    phone: input.phone.trim(),
    chatLink: input.chatLink?.trim() || phoneLinks.tg,
    city: input.city?.trim() || "",
    itemsText: input.itemsText.trim(),
    note: input.note?.trim() || "",
    total: Number(input.total) || 0,
    payment: input.payment || "❌ Не оплачено",
    ttn: input.ttn?.trim() || "",
    source: input.sourceInfo?.trim() || "Додано через CraftChoco CRM",
  });

  const orderNumber = String(data.orderNumber || "");
  let telegramSent = false;

  if (input.notifyTelegram !== false) {
    telegramSent = await mirrorCrmOrderToTelegram({
      orderNumber,
      now,
      deliveryDisplay,
      input,
      phoneLinks,
    });
  }

  return {
    orderNumber,
    rowNumber: typeof data.rowNumber === "number" ? data.rowNumber : undefined,
    order:
      data.order && typeof data.order === "object"
        ? normalizeOrder(data.order as Record<string, unknown>, 0)
        : undefined,
    telegramSent,
  };
}

export async function updateCrmOrder(
  rowNumber: number,
  orderNumber: string,
  patch: Partial<CrmOrderInput>
): Promise<{ order?: CrmOrder }> {
  const cleanPatch: Record<string, unknown> = {};
  if (patch.deliveryDate !== undefined) {
    const iso = normalizeDateToIso(patch.deliveryDate);
    cleanPatch.deliveryDate = iso ? isoToDisplayDate(iso) : patch.deliveryDate;
  }
  if (patch.status !== undefined) cleanPatch.status = patch.status;
  if (patch.channel !== undefined) cleanPatch.channel = patch.channel;
  if (patch.messenger !== undefined) cleanPatch.messenger = patch.messenger;
  if (patch.name !== undefined) cleanPatch.name = patch.name.trim();
  if (patch.phone !== undefined) cleanPatch.phone = patch.phone.trim();
  if (patch.chatLink !== undefined) cleanPatch.chatLink = patch.chatLink.trim();
  if (patch.city !== undefined) cleanPatch.city = patch.city.trim();
  if (patch.itemsText !== undefined) cleanPatch.itemsText = patch.itemsText.trim();
  if (patch.note !== undefined) cleanPatch.note = patch.note.trim();
  if (patch.total !== undefined) cleanPatch.total = Number(patch.total) || 0;
  if (patch.payment !== undefined) cleanPatch.payment = patch.payment;
  if (patch.ttn !== undefined) cleanPatch.ttn = patch.ttn.trim();

  const data = await callSheetsWebhook({
    action: "update",
    rowNumber,
    orderNumber,
    patch: cleanPatch,
  });

  return {
    order:
      data.order && typeof data.order === "object"
        ? normalizeOrder(data.order as Record<string, unknown>, 0)
        : undefined,
  };
}

export async function deleteCrmOrder(rowNumber: number, orderNumber: string): Promise<void> {
  await callSheetsWebhook({
    action: "delete",
    rowNumber,
    orderNumber,
  });
}

async function mirrorCrmOrderToTelegram({
  orderNumber,
  now,
  deliveryDisplay,
  input,
  phoneLinks,
}: {
  orderNumber: string;
  now: string;
  deliveryDisplay: string;
  input: CrmOrderInput;
  phoneLinks: ReturnType<typeof formatPhoneForLinks>;
}): Promise<boolean> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!botToken || !chatId) return false;

  try {
    const lines = [
      `🍫 <b>НОВЕ ЗАМОВЛЕННЯ ${orderNumber} (З CRM)</b>`,
      `━━━━━━━━━━━━━━━━━━━━`,
      `👤 <b>Клієнт:</b> ${escapeHtml(input.name)}`,
      `📞 <b>Телефон:</b> <a href="tel:${escapeHtml(phoneLinks.tel)}">${escapeHtml(input.phone)}</a>`,
      phoneLinks.viber ? `💬 <b>Viber:</b> <a href="${phoneLinks.viber}">Написати у Viber</a>` : "",
      phoneLinks.tg ? `✈️ <b>Telegram:</b> <a href="${phoneLinks.tg}">Написати у Telegram</a>` : "",
      input.chatLink?.trim() && input.chatLink.trim() !== phoneLinks.tg
        ? `🔗 <b>Чат:</b> ${escapeHtml(input.chatLink.trim())}`
        : "",
      ``,
      `📣 <b>Канал:</b> ${escapeHtml(input.channel || "📞 Личный звонок")}${input.messenger ? ` · ${escapeHtml(input.messenger)}` : ""}`,
      deliveryDisplay ? `📅 <b>Дата доставки:</b> <b>${escapeHtml(deliveryDisplay)}</b>` : `📅 <b>Дата доставки:</b> <i>уточнити</i>`,
      input.city?.trim() ? `🏙️ <b>Доставка:</b> ${escapeHtml(input.city.trim())}` : "",
      `📌 <b>Статус:</b> ${escapeHtml(input.status || "🆕 Новый")} | ${escapeHtml(input.payment || "❌ Не оплачено")}`,
      ``,
      `📦 <b>Склад замовлення:</b>`,
      escapeHtml(input.itemsText),
      input.note?.trim() ? `💌 <b>Листівка / Коментар:</b> ${escapeHtml(input.note.trim())}` : "",
      input.ttn?.trim() ? `🚚 <b>ТТН:</b> <code>${escapeHtml(input.ttn.trim())}</code>` : "",
      ``,
      `💰 <b>Сума:</b> <b>${Number(input.total) || 0} ₴</b>`,
      `🕐 <b>Створено:</b> ${now}`,
      `📊 <b>Google Таблиця:</b> ✅ Записано (${escapeHtml(orderNumber)})`,
      `━━━━━━━━━━━━━━━━━━━━`,
    ].filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""));

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const json = (await res.json()) as { ok?: boolean };
    return Boolean(res.ok && json.ok);
  } catch (err) {
    console.error("CRM Telegram mirror error:", err);
    return false;
  }
}

function escapeHtml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
