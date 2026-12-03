import { NextResponse } from "next/server";

interface OrderItem {
  id?: string;
  name: string;
  qty: number;
  price: number;
}

interface OrderRequest {
  name: string;
  phone: string;
  items: OrderItem[];
  total: number;
  locale?: string;
  source?: string;
  note?: string;
}

const cityNames: Record<string, string> = {
  Kharkiv: "Харків",
  Kyiv: "Київ",
  Dnipro: "Дніпро",
  Odesa: "Одеса",
  Lviv: "Львів",
  Zaporizhzhia: "Запоріжжя",
  Poltava: "Полтава",
  Sumy: "Суми",
  Chernihiv: "Чернігів",
  Cherkasy: "Черкаси",
  Vinnytsia: "Вінниця",
  Zhytomyr: "Житомир",
  Rivne: "Рівне",
  Khmelnytskyi: "Хмельницький",
  Chernivtsi: "Чернівці",
  Ternopil: "Тернопіль",
  IvanoFrankivsk: "Івано-Франківськ",
  Uzhhorod: "Ужгород",
  Lutsk: "Луцьк",
  Mykolaiv: "Миколаїв",
  Kropyvnytskyi: "Кропивницький",
  KryvyiRih: "Кривий Ріг",
  Kremenchuk: "Кременчук",
};

export async function POST(req: Request) {
  try {
    const data: OrderRequest = await req.json();

    const { name, phone, items, total, locale, source, note } = data;

    if (!name?.trim() || !phone?.trim() || !items?.length) {
      return NextResponse.json(
        { ok: false, error: "Invalid order data" },
        { status: 400 }
      );
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN || "8946140766:AAHsVrskyjsMMLyomSNcduNpqBP5_S1FCpk";
    const chatId = process.env.TELEGRAM_CHAT_ID || "1149100939";

    // Визначення геолокації та пристрою
    const rawCity = req.headers.get("x-vercel-ip-city");
    const cityDecoded = rawCity ? decodeURIComponent(rawCity) : "";
    const displayCity = cityNames[cityDecoded] || cityDecoded || "Україна";

    const ua = req.headers.get("user-agent") || "";
    let device = "💻 Комп'ютер / Ноутбук";
    if (/iphone|ipad|ipod/i.test(ua)) {
      device = "📱 iPhone (iOS)";
    } else if (/android/i.test(ua)) {
      device = "📱 Android";
    } else if (/mobile/i.test(ua)) {
      device = "📱 Мобільний телефон";
    }

    const trafficSource = source?.trim() || "Прямий перехід на сайт";

    // Форматування красивого повідомлення для Telegram
    const now = new Date().toLocaleString("uk-UA", {
      timeZone: "Europe/Kyiv",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const itemsText = items
      .map(
        (it) =>
          `• <b>${it.name}</b> × ${it.qty} = <b>${it.price * it.qty} ₴</b>`
      )
      .join("\n");

    const itemsPlain = items
      .map((it) => `${it.name} × ${it.qty} (${it.price * it.qty} ₴)`)
      .join("\n");

    // Автоматичний запис замовлення у Google Таблицю (Apps Script Web App)
    let sheetSaved = false;
    let orderNumber = "";
    const sheetsWebhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL?.trim();
    const sheetsWebhookSecret = process.env.GOOGLE_SHEETS_WEBHOOK_SECRET?.trim() || "";

    if (sheetsWebhookUrl) {
      try {
        const sheetRes = await fetch(sheetsWebhookUrl, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          redirect: "follow",
          signal: AbortSignal.timeout(6500),
          body: JSON.stringify({
            secret: sheetsWebhookSecret,
            createdAt: now,
            name: name.trim(),
            phone: phone.trim(),
            city: displayCity,
            itemsText: itemsPlain,
            note: note?.trim() || "",
            total,
            source: trafficSource,
            device: device.replace(/^[^\s]+\s+/, ""),
            locale: locale === "ru" ? "RU" : "UK",
          }),
        });

        const rawText = await sheetRes.text();
        try {
          const parsed = JSON.parse(rawText) as { ok?: boolean; orderNumber?: string };
          if (parsed.ok) {
            sheetSaved = true;
            orderNumber = parsed.orderNumber || "";
          } else {
            console.error("Google Sheets webhook returned error:", parsed);
          }
        } catch {
          if (sheetRes.ok) {
            sheetSaved = true;
          } else {
            console.error("Google Sheets non-JSON response:", sheetRes.status, rawText.slice(0, 200));
          }
        }
      } catch (sheetErr) {
        console.error("Google Sheets sync failed (continuing to Telegram):", sheetErr);
      }
    }

    const noteLine = note?.trim() ? `\n💌 <b>Листівка / Коментар:</b> ${note.trim()}` : "";
    const orderBadge = orderNumber ? ` ${orderNumber}` : "";
    const sheetStatusLine = sheetsWebhookUrl
      ? sheetSaved
        ? `\n📊 <b>Google Таблиця:</b> ✅ Записано${orderNumber ? ` (${orderNumber})` : ""}`
        : `\n📊 <b>Google Таблиця:</b> ⚠️ Не вдалося записати — внесіть вручну`
      : "";

    const message = `🍫 <b>НОВЕ ЗАМОВЛЕННЯ${orderBadge} НА САЙТІ CRAFO!</b>
━━━━━━━━━━━━━━━━━━━━
👤 <b>Клієнт:</b> ${name}
📞 <b>Телефон:</b> <a href="tel:${phone}">${phone}</a>
💬 <b>Viber:</b> <a href="viber://chat?number=${encodeURIComponent(phone.replace(/[^0-9+]/g, ""))}">Написати у Viber</a>
✈️ <b>Telegram:</b> <a href="https://t.me/${phone.replace(/[^0-9+]/g, "")}">Написати у Telegram</a>

📍 <b>Звідки прийшов:</b> ${trafficSource}
🏙️ <b>Місто:</b> ${displayCity}
📱 <b>Пристрій:</b> ${device}

📦 <b>Склад замовлення:</b>
${itemsText}${noteLine}

💰 <b>Разом до сплати:</b> <b>${total} ₴</b>
🕐 <b>Час:</b> ${now}
🌐 <b>Мова замовлення:</b> ${locale === "ru" ? "RU" : "UK"}${sheetStatusLine}
━━━━━━━━━━━━━━━━━━━━
🔗 <i>Сайт: crafo.com.ua</i>`;

    if (botToken && chatId) {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: "HTML",
            disable_web_page_preview: true,
          }),
        }
      );

      const tgJson = await tgRes.json();
      if (!tgRes.ok || !tgJson.ok) {
        console.error("Telegram API Error:", tgJson);
        return NextResponse.json({ ok: false, error: tgJson, sheetSaved, orderNumber });
      }
      return NextResponse.json({
        ok: true,
        sent: true,
        sheetSaved,
        orderNumber,
        message_id: tgJson.result?.message_id,
      });
    } else {
      console.warn(
        "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not set. Order logged:",
        { name, phone, total }
      );
      return NextResponse.json({
        ok: sheetSaved,
        sent: false,
        sheetSaved,
        orderNumber,
        error: sheetSaved ? undefined : "Credentials missing",
        botTokenSet: Boolean(botToken),
        chatIdSet: Boolean(chatId),
      });
    }
  } catch (error) {
    console.error("Order processing error:", error);
    return NextResponse.json(
      { ok: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
