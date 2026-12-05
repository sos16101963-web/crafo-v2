import type {
  CrmAiProposedAction,
  CrmAiResponse,
  CrmMetrics,
  CrmOrder,
  CrmOrderInput,
} from "./types";
import { isoToDisplayDate } from "./sheets";

const COMPLETED_STATUS = "✅ Выполнен";
const CANCELLED_STATUS = "❌ Отменён";

export function isActiveOrder(o: CrmOrder): boolean {
  const s = (o.status || "").toLowerCase();
  return !s.includes("выполнен") && !s.includes("виконан") && !s.includes("отмен") && !s.includes("скасов");
}

export function isCompletedOrder(o: CrmOrder): boolean {
  const s = (o.status || "").toLowerCase();
  return s.includes("выполнен") || s.includes("виконан");
}

export function isCancelledOrder(o: CrmOrder): boolean {
  const s = (o.status || "").toLowerCase();
  return s.includes("отмен") || s.includes("скасов");
}

export function getKyivDateIso(offsetDays = 0): string {
  const now = new Date();
  // Отримуємо поточну дату в Europe/Kyiv у форматі YYYY-MM-DD
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Kyiv",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const y = Number(parts.find((p) => p.type === "year")?.value ?? now.getUTCFullYear());
  const m = Number(parts.find((p) => p.type === "month")?.value ?? now.getUTCMonth() + 1);
  const d = Number(parts.find((p) => p.type === "day")?.value ?? now.getUTCDate());

  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function getMonthPrefix(iso: string): string {
  return iso.slice(0, 7); // YYYY-MM
}

function getPrevMonthPrefix(todayIso: string): string {
  const y = Number(todayIso.slice(0, 4));
  const m = Number(todayIso.slice(5, 7));
  const dt = new Date(Date.UTC(y, m - 2, 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function computeCrmMetrics(orders: CrmOrder[]): CrmMetrics {
  const todayIso = getKyivDateIso(0);
  const yesterdayIso = getKyivDateIso(-1);
  const tomorrowIso = getKyivDateIso(1);
  const weekStartIso = getKyivDateIso(-6);
  const thisMonth = getMonthPrefix(todayIso);
  const lastMonth = getPrevMonthPrefix(todayIso);

  const validOrders = orders.filter((o) => !isCancelledOrder(o));

  const todayOrders = validOrders.filter((o) => o.createdDateIso === todayIso);
  const yesterdayOrders = validOrders.filter((o) => o.createdDateIso === yesterdayIso);
  const weekOrders = validOrders.filter(
    (o) => o.createdDateIso >= weekStartIso && o.createdDateIso <= todayIso
  );
  const monthOrders = validOrders.filter((o) => o.createdDateIso.startsWith(thisMonth));
  const lastMonthOrders = validOrders.filter((o) => o.createdDateIso.startsWith(lastMonth));

  const activeOrders = orders.filter(isActiveOrder);
  const completedOrders = orders.filter(isCompletedOrder);
  const cancelledOrders = orders.filter(isCancelledOrder);

  const unpaidActive = activeOrders.filter((o) => {
    const p = (o.payment || "").toLowerCase();
    return !p.includes("оплачено") || p.includes("не оплачено");
  });

  const deliveriesToday = activeOrders.filter((o) => o.deliveryDate === todayIso);
  const deliveriesTomorrow = activeOrders.filter((o) => o.deliveryDate === tomorrowIso);
  const withoutDate = activeOrders.filter((o) => !o.deliveryDate);

  const channelMap = new Map<string, { count: number; total: number }>();
  for (const o of validOrders) {
    const key = o.channel || "💬 Другое";
    const prev = channelMap.get(key) || { count: 0, total: 0 };
    channelMap.set(key, { count: prev.count + 1, total: prev.total + (o.total || 0) });
  }

  const statusMap = new Map<string, { count: number; total: number }>();
  for (const o of orders) {
    const key = o.status || "🆕 Новый";
    const prev = statusMap.get(key) || { count: 0, total: 0 };
    statusMap.set(key, { count: prev.count + 1, total: prev.total + (o.total || 0) });
  }

  const sum = (list: CrmOrder[]) => list.reduce((acc, o) => acc + (Number(o.total) || 0), 0);

  return {
    todayIso,
    yesterdayIso,
    tomorrowIso,
    todayCount: todayOrders.length,
    todayTotal: sum(todayOrders),
    todayPaidTotal: sum(
      todayOrders.filter((o) => {
        const p = (o.payment || "").toLowerCase();
        return p.includes("оплачено") && !p.includes("не оплачено");
      })
    ),
    yesterdayCount: yesterdayOrders.length,
    yesterdayTotal: sum(yesterdayOrders),
    weekCount: weekOrders.length,
    weekTotal: sum(weekOrders),
    monthCount: monthOrders.length,
    monthTotal: sum(monthOrders),
    lastMonthCount: lastMonthOrders.length,
    lastMonthTotal: sum(lastMonthOrders),
    allCount: validOrders.length,
    allTotal: sum(validOrders),
    activeCount: activeOrders.length,
    activeTotal: sum(activeOrders),
    completedCount: completedOrders.length,
    completedTotal: sum(completedOrders),
    cancelledCount: cancelledOrders.length,
    unpaidActiveCount: unpaidActive.length,
    unpaidActiveTotal: sum(unpaidActive),
    deliveriesTodayCount: deliveriesToday.length,
    deliveriesTomorrowCount: deliveriesTomorrow.length,
    withoutDateCount: withoutDate.length,
    byChannel: Array.from(channelMap.entries())
      .map(([channel, v]) => ({ channel, ...v }))
      .sort((a, b) => b.total - a.total),
    byStatus: Array.from(statusMap.entries()).map(([status, v]) => ({ status, ...v })),
  };
}

function fmtMoney(n: number): string {
  return `${Math.round(n).toLocaleString("ru-RU")} ₴`;
}

function pluralOrders(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} заказ`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} заказа`;
  return `${n} заказов`;
}

const MONTH_WORDS: Record<string, number> = {
  январ: 1, січн: 1,
  феврал: 2, лют: 2,
  март: 3, березн: 3,
  апрел: 4, квітн: 4,
  ма: 5, травн: 5,
  июн: 6, червн: 6,
  июл: 7, липн: 7,
  август: 8, серпн: 8,
  сентябр: 9, вересн: 9,
  октябр: 10, жовтн: 10,
  ноябр: 11, листопад: 11,
  декабр: 12, грудн: 12,
};

function parseSpecificDateFromText(q: string, todayIso: string): string | null {
  const year = Number(todayIso.slice(0, 4));
  const dot = q.match(/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/);
  if (dot) {
    const dd = dot[1].padStart(2, "0");
    const mm = dot[2].padStart(2, "0");
    let yy = year;
    if (dot[3]) yy = dot[3].length === 2 ? 2000 + Number(dot[3]) : Number(dot[3]);
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${yy}-${mm}-${dd}`;
    }
  }

  const wordMatch = q.match(/\b(\d{1,2})\s+([а-яіїєґ]+)/i);
  if (wordMatch) {
    const day = Number(wordMatch[1]);
    const word = wordMatch[2].toLowerCase();
    for (const [stem, mNum] of Object.entries(MONTH_WORDS)) {
      if (word.startsWith(stem) && day >= 1 && day <= 31) {
        return `${year}-${String(mNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      }
    }
  }
  return null;
}

function tryParseVoiceCreateOrder(query: string, todayIso: string): CrmAiResponse | null {
  const q = query.toLowerCase();
  const isCreate =
    /^(запиши|создай|добавь|додай|новий|новый)\s+(заказ|замовлення)/i.test(q.trim()) ||
    /(запиши|создай|добавь|додай)\s+новый?\s*(заказ|замовлення)/i.test(q);
  if (!isCreate) return null;

  const draft: Partial<CrmOrderInput> = {
    status: "🆕 Новый",
    payment: "❌ Не оплачено",
    notifyTelegram: true,
  };

  // Телефон
  const phoneMatch = query.match(/(?:\+?38\s?)?0\d{2}[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2}/);
  if (phoneMatch) draft.phone = phoneMatch[0].replace(/\s+/g, " ").trim();

  // Сума
  const priceMatch = query.match(/(\d{2,5})\s*(?:грн|гривен|гривень|₴|uah)/i);
  if (priceMatch) draft.total = Number(priceMatch[1]);

  // Дата доставки
  if (q.includes("на завтра") || q.includes("завтра")) {
    draft.deliveryDate = getKyivDateIso(1);
  } else if (q.includes("на сегодня") || q.includes("сегодня") || q.includes("сьогодні")) {
    draft.deliveryDate = todayIso;
  } else if (q.includes("послезавтра") || q.includes("післязавтра")) {
    draft.deliveryDate = getKyivDateIso(2);
  } else {
    const parsed = parseSpecificDateFromText(q, todayIso);
    if (parsed) draft.deliveryDate = parsed;
  }

  // Канал
  if (q.includes("фейсбук") || q.includes("facebook") || q.includes("фб")) {
    draft.channel = "📘 Facebook реклама";
    draft.messenger = "Facebook Messenger";
  } else if (q.includes("инста") || q.includes("інста") || q.includes("instagram")) {
    draft.channel = "📸 Instagram";
    draft.messenger = "Instagram Direct";
  } else if (q.includes("звон") || q.includes("дзвін") || q.includes("позвонил")) {
    draft.channel = "📞 Личный звонок";
    draft.messenger = "Телефон (звонок)";
  } else if (q.includes("повтор")) {
    draft.channel = "⭐ Повторный клиент";
  } else {
    draft.channel = "📞 Личный звонок";
  }

  // Месенджер
  if (q.includes("вайбер") || q.includes("viber")) draft.messenger = "Viber";
  else if (q.includes("телеграм") || q.includes("telegram") || q.includes("тг")) draft.messenger = "Telegram";

  // Оплата
  if (q.includes("оплачен") || q.includes("оплатил")) draft.payment = "✅ Оплачено";
  else if (q.includes("предоплат") || q.includes("передплат")) draft.payment = "💵 Предоплата";
  else if (q.includes("налож")) draft.payment = "📦 Наложка (НП)";

  // Місто + НП
  const cityMatch = query.match(
    /(киев|київ|харьков|харків|одесс?а|днепр|дніпро|львов|львів|полтав[ау]|сум[ыи]|запорожье|запоріжжя|винниц[ая]|вінниц[яі]|черкасс?[ыи]|николаев|миколаїв)(?:[^,.]*)?(?:нп\s*№?\s*\d+|отделени[ея]\s*№?\s*\d+|відділення\s*№?\s*\d+)?/i
  );
  if (cityMatch) draft.city = cityMatch[0].trim();

  // Листівка
  const noteMatch = query.match(/(?:открытка|листівка|пожелани[ея])[:\s]+([^,.]+)/i);
  if (noteMatch) draft.note = noteMatch[1].trim();

  // Ім'я — перше слово після "заказ/замовлення" (якщо це не цифра/місто)
  const afterCmd = query
    .replace(/^.*?(?:заказ|замовлення)[:\s,-]*/i, "")
    .trim();
  const firstWord = afterCmd.split(/[,\s]+/)[0] || "";
  if (firstWord && /^[А-ЯІЇЄҐа-яіїєґA-Za-z]{2,20}$/.test(firstWord)) {
    draft.name = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
  }

  draft.itemsText = afterCmd;

  const summary = [
    draft.name ? `Клиент: ${draft.name}` : null,
    draft.phone ? `Тел: ${draft.phone}` : null,
    draft.deliveryDate ? `Доставка: ${isoToDisplayDate(draft.deliveryDate)}` : null,
    draft.city ? `Куда: ${draft.city}` : null,
    draft.total ? `Сумма: ${fmtMoney(draft.total)}` : null,
    draft.channel ? `Канал: ${draft.channel}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    ok: true,
    engine: "local",
    answer: `Я подготовил черновик нового заказа по вашей голосовой команде:\n${summary || afterCmd}\n\nНажмите кнопку ниже, чтобы проверить поля и сохранить заказ в таблицу и Telegram.`,
    spokenText: `Подготовил черновик нового заказа${draft.name ? ` для ${draft.name}` : ""}${draft.total ? ` на сумму ${draft.total} гривен` : ""}. Нажмите кнопку, чтобы сохранить.`,
    proposedAction: {
      type: "create_order",
      label: "Открыть и сохранить новый заказ",
      draft,
    },
  };
}

function tryParseVoiceUpdateOrder(query: string, orders: CrmOrder[]): CrmAiResponse | null {
  const q = query.toLowerCase();
  const numMatch = q.match(/(?:заказ|замовлення|номер|№|#)\s*#?(\d{2,5})/i);
  if (!numMatch) return null;

  const numStr = numMatch[1];
  const target = orders.find(
    (o) =>
      o.orderNumber.replace(/\D/g, "") === numStr ||
      o.orderNumber.toLowerCase() === `#${numStr}`
  );
  if (!target) return null;

  const patch: Partial<CrmOrderInput> = {};
  const changes: string[] = [];

  if (/(оплачен|оплатив|оплатил|оплачено)/i.test(q) && !/не\s+оплачен/i.test(q)) {
    patch.payment = "✅ Оплачено";
    changes.push("Оплата → ✅ Оплачено");
  } else if (/(предоплат|передплат)/i.test(q)) {
    patch.payment = "💵 Предоплата";
    changes.push("Оплата → 💵 Предоплата");
  } else if (/налож/i.test(q)) {
    patch.payment = "📦 Наложка (НП)";
    changes.push("Оплата → 📦 Наложка (НП)");
  }

  if (/(выполнен|виконан|закрыт|закрий|заверш)/i.test(q)) {
    patch.status = COMPLETED_STATUS;
    changes.push(`Статус → ${COMPLETED_STATUS}`);
  } else if (/(отправлен|відправлен|поехал|поїхав)/i.test(q)) {
    patch.status = "🚚 Отправлен";
    changes.push("Статус → 🚚 Отправлен");
  } else if (/(упакован|запакован)/i.test(q)) {
    patch.status = "📦 Упакован";
    changes.push("Статус → 📦 Упакован");
  } else if (/(в работ|в робот|готовим)/i.test(q)) {
    patch.status = "🍫 В работе";
    changes.push("Статус → 🍫 В работе");
  } else if (/(отмен|скасуй|скасован)/i.test(q)) {
    patch.status = CANCELLED_STATUS;
    changes.push(`Статус → ${CANCELLED_STATUS}`);
  }

  const ttnMatch = query.match(/(?:ттн|накладная|накладна)[\s:#-]*(\d{10,16})/i);
  if (ttnMatch) {
    patch.ttn = ttnMatch[1];
    changes.push(`ТТН → ${ttnMatch[1]}`);
  }

  if (changes.length === 0) return null;

  return {
    ok: true,
    engine: "local",
    answer: `Готов обновить заказ **${target.orderNumber}** (${target.name}, ${fmtMoney(target.total)}):\n• ${changes.join("\n• ")}`,
    spokenText: `Обновить заказ номер ${numStr} для ${target.name}: ${changes.join(", ")}. Нажмите подтвердить.`,
    matchedOrders: [target],
    proposedAction: {
      type: "update_order",
      label: `Применить изменения для ${target.orderNumber}`,
      rowNumber: target.rowNumber,
      orderNumber: target.orderNumber,
      patch,
    },
  };
}

export function runLocalAiEngine(query: string, orders: CrmOrder[], metrics: CrmMetrics): CrmAiResponse {
  const q = query.trim().toLowerCase();
  const validOrders = orders.filter((o) => !isCancelledOrder(o));
  const activeOrders = orders.filter(isActiveOrder);

  // 1. Створення замовлення голосом
  const createRes = tryParseVoiceCreateOrder(query, metrics.todayIso);
  if (createRes) return createRes;

  // 2. Оновлення статусу/оплати/ТТН голосом
  const updateRes = tryParseVoiceUpdateOrder(query, orders);
  if (updateRes) return updateRes;

  // 3. Доставки / відправки ("что отправить завтра / сегодня / без даты")
  if (/(отправ|відправ|достав|готови|готува|на завтра|без дат)/i.test(q)) {
    if (/без дат/i.test(q)) {
      const list = activeOrders.filter((o) => !o.deliveryDate);
      const sum = list.reduce((a, o) => a + o.total, 0);
      const ans =
        list.length === 0
          ? "Отлично! У всех активных заказов уже проставлена дата доставки."
          : `Сейчас без даты доставки ${pluralOrders(list.length)} на сумму ${fmtMoney(sum)}. Лучше уточнить дату у клиентов.`;
      return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
    }

    if (/завтра/i.test(q) && !/послезавтра|післязавтра/i.test(q)) {
      const list = activeOrders.filter((o) => o.deliveryDate === metrics.tomorrowIso);
      const sum = list.reduce((a, o) => a + o.total, 0);
      const ans =
        list.length === 0
          ? `На завтра (${isoToDisplayDate(metrics.tomorrowIso)}) запланированных доставок пока нет.`
          : `На завтра (${isoToDisplayDate(metrics.tomorrowIso)}) запланировано ${pluralOrders(list.length)} на сумму ${fmtMoney(sum)}.`;
      return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
    }

    if (/послезавтра|післязавтра/i.test(q)) {
      const d2 = getKyivDateIso(2);
      const list = activeOrders.filter((o) => o.deliveryDate === d2);
      const sum = list.reduce((a, o) => a + o.total, 0);
      const ans =
        list.length === 0
          ? `На послезавтра (${isoToDisplayDate(d2)}) доставок пока нет.`
          : `На послезавтра (${isoToDisplayDate(d2)}) запланировано ${pluralOrders(list.length)} на сумму ${fmtMoney(sum)}.`;
      return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
    }

    const specific = parseSpecificDateFromText(q, metrics.todayIso);
    if (specific) {
      const list = activeOrders.filter((o) => o.deliveryDate === specific);
      const sum = list.reduce((a, o) => a + o.total, 0);
      const ans =
        list.length === 0
          ? `На ${isoToDisplayDate(specific)} запланированных доставок нет.`
          : `На ${isoToDisplayDate(specific)} запланировано ${pluralOrders(list.length)} на сумму ${fmtMoney(sum)}.`;
      return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
    }

    // За замовчуванням — доставки на сьогодні + завтра
    const todayList = activeOrders.filter((o) => o.deliveryDate === metrics.todayIso);
    const tomorrowList = activeOrders.filter((o) => o.deliveryDate === metrics.tomorrowIso);
    const combined = [...todayList, ...tomorrowList];
    const ans = `На сегодня (${isoToDisplayDate(metrics.todayIso)}) к отправке: ${pluralOrders(todayList.length)}. На завтра (${isoToDisplayDate(metrics.tomorrowIso)}): ${pluralOrders(tomorrowList.length)}. Без даты: ${metrics.withoutDateCount}.`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: combined };
  }

  // 4. Неоплачені / оплата / наложка
  if (/(не\s*оплач|неоплач|долг|борг|налож|предоплат|передплат)/i.test(q)) {
    if (/налож/i.test(q)) {
      const list = activeOrders.filter((o) => (o.payment || "").toLowerCase().includes("налож"));
      const sum = list.reduce((a, o) => a + o.total, 0);
      const ans = `В работе с наложенным платежом (НП): ${pluralOrders(list.length)} на сумму ${fmtMoney(sum)}.`;
      return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
    }
    const list = activeOrders.filter((o) => {
      const p = (o.payment || "").toLowerCase();
      return !p.includes("оплачено") || p.includes("не оплачено");
    });
    const sum = list.reduce((a, o) => a + o.total, 0);
    const ans =
      list.length === 0
        ? "Все активные заказы полностью оплачены!"
        : `Сейчас не оплачено (или частично оплачено) ${pluralOrders(list.length)} на общую сумму ${fmtMoney(sum)}.`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
  }

  // 5. Канали (Facebook, Instagram, Сайт, Звонки)
  if (/(фейсбук|facebook|фб|инста|інста|instagram|сайт|звон|дзвін|канал|откуда|звідки)/i.test(q)) {
    const pickChannel = (kw: string, label: string) => {
      const list = validOrders.filter((o) => (o.channel || "").toLowerCase().includes(kw));
      const sum = list.reduce((a, o) => a + o.total, 0);
      const ans = `${label}: ${pluralOrders(list.length)} на общую сумму ${fmtMoney(sum)}.`;
      return { ok: true, engine: "local" as const, answer: ans, spokenText: ans, matchedOrders: list.slice(0, 15) };
    };
    if (/(фейсбук|facebook|фб)/i.test(q)) return pickChannel("facebook", "Из рекламы Facebook");
    if (/(инста|інста|instagram)/i.test(q)) return pickChannel("instagram", "Из Instagram");
    if (/(звон|дзвін)/i.test(q)) return pickChannel("звонок", "По личным звонкам");
    if (/сайт/i.test(q)) return pickChannel("сайт", "С сайта crafo.com.ua");

    const breakdown = metrics.byChannel
      .map((c) => `• ${c.channel}: ${pluralOrders(c.count)} (${fmtMoney(c.total)})`)
      .join("\n");
    const ans = breakdown
      ? `Статистика заказов по каналам:\n${breakdown}`
      : "Пока нет заказов для анализа по каналам.";
    return {
      ok: true,
      engine: "local",
      answer: ans,
      spokenText: metrics.byChannel
        .slice(0, 4)
        .map((c) => `${c.channel.replace(/[^\p{L}\p{N}\s]/gu, "").trim()}: ${pluralOrders(c.count)} на ${Math.round(c.total)} гривен`)
        .join(". "),
    };
  }

  // 6. Статистика за вчора
  if (/(вчера|вчора)/i.test(q) && !/позавчера|позавчора/i.test(q)) {
    const list = validOrders.filter((o) => o.createdDateIso === metrics.yesterdayIso);
    const ans =
      list.length === 0
        ? `Вчера (${isoToDisplayDate(metrics.yesterdayIso)}) заказов не поступало.`
        : `Вчера (${isoToDisplayDate(metrics.yesterdayIso)}) поступило ${pluralOrders(list.length)} на общую сумму ${fmtMoney(metrics.yesterdayTotal)}.`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
  }

  // 7. Статистика за позавчора
  if (/(позавчера|позавчора)/i.test(q)) {
    const d2 = getKyivDateIso(-2);
    const list = validOrders.filter((o) => o.createdDateIso === d2);
    const sum = list.reduce((a, o) => a + o.total, 0);
    const ans =
      list.length === 0
        ? `Позавчера (${isoToDisplayDate(d2)}) заказов не было.`
        : `Позавчера (${isoToDisplayDate(d2)}) поступило ${pluralOrders(list.length)} на сумму ${fmtMoney(sum)}.`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
  }

  // 8. Статистика за сьогодні
  if (/(сегодня|сьогодні)/i.test(q)) {
    const list = validOrders.filter((o) => o.createdDateIso === metrics.todayIso);
    const ans =
      list.length === 0
        ? `Сегодня (${isoToDisplayDate(metrics.todayIso)}) новых заказов пока не поступало. В работе сейчас ${pluralOrders(metrics.activeCount)} на сумму ${fmtMoney(metrics.activeTotal)}.`
        : `Сегодня (${isoToDisplayDate(metrics.todayIso)}) поступило ${pluralOrders(list.length)} на сумму ${fmtMoney(metrics.todayTotal)} (оплачено: ${fmtMoney(metrics.todayPaidTotal)}).`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list };
  }

  // 9. Конкретна дата (наприклад, "сколько заказов 3 декабря")
  const exactDate = parseSpecificDateFromText(q, metrics.todayIso);
  if (exactDate) {
    const byCreated = validOrders.filter((o) => o.createdDateIso === exactDate);
    const byDelivery = activeOrders.filter((o) => o.deliveryDate === exactDate);
    const sumCreated = byCreated.reduce((a, o) => a + o.total, 0);
    const sumDelivery = byDelivery.reduce((a, o) => a + o.total, 0);
    const ans = `За ${isoToDisplayDate(exactDate)}: поступило ${pluralOrders(byCreated.length)} (${fmtMoney(sumCreated)}), запланировано к доставке на эту дату: ${pluralOrders(byDelivery.length)} (${fmtMoney(sumDelivery)}).`;
    const merged = Array.from(new Map([...byCreated, ...byDelivery].map((o) => [o.rowNumber, o])).values());
    return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: merged };
  }

  // 10. Тиждень / Місяць / Минулий місяць
  if (/(недел|тижд|7 дн)/i.test(q)) {
    const ans = `За последние 7 дней поступило ${pluralOrders(metrics.weekCount)} на общую сумму ${fmtMoney(metrics.weekTotal)}.`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans };
  }

  if (/(прошл\w*\s+месяц|минул\w*\s+місяц)/i.test(q)) {
    const ans = `За прошлый месяц было ${pluralOrders(metrics.lastMonthCount)} на сумму ${fmtMoney(metrics.lastMonthTotal)}.`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans };
  }

  if (/(месяц|місяц)/i.test(q)) {
    const ans = `За текущий месяц поступило ${pluralOrders(metrics.monthCount)} на общую сумму ${fmtMoney(metrics.monthTotal)}.`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans };
  }

  // 11. В работе / новые / сводка / всего
  if (/(в работ|в робот|активн|новых|новые|нові)/i.test(q)) {
    const list = /(новых|новые|нові)/i.test(q)
      ? activeOrders.filter((o) => (o.status || "").toLowerCase().includes("новый"))
      : activeOrders;
    const sum = list.reduce((a, o) => a + o.total, 0);
    const ans = `Сейчас ${/(новых|новые|нові)/i.test(q) ? "новых" : "в работе"} ${pluralOrders(list.length)} на сумму ${fmtMoney(sum)}.`;
    return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: list.slice(0, 15) };
  }

  if (/(сводк|статистик|отчет|отчёт|звіт|итог|всего|всього|сумм|выручк|заработ)/i.test(q)) {
    const ans =
      `Сводка CraftChoco CRM:\n` +
      `• Сегодня: ${pluralOrders(metrics.todayCount)} (${fmtMoney(metrics.todayTotal)})\n` +
      `• Вчера: ${pluralOrders(metrics.yesterdayCount)} (${fmtMoney(metrics.yesterdayTotal)})\n` +
      `• За 7 дней: ${pluralOrders(metrics.weekCount)} (${fmtMoney(metrics.weekTotal)})\n` +
      `• В работе сейчас: ${pluralOrders(metrics.activeCount)} (${fmtMoney(metrics.activeTotal)})\n` +
      `• Выполнено всего: ${pluralOrders(metrics.completedCount)} (${fmtMoney(metrics.completedTotal)})`;
    const spoken = `Сегодня ${pluralOrders(metrics.todayCount)} на ${Math.round(metrics.todayTotal)} гривен. Вчера ${pluralOrders(metrics.yesterdayCount)} на ${Math.round(metrics.yesterdayTotal)} гривен. Сейчас в работе ${pluralOrders(metrics.activeCount)} на ${Math.round(metrics.activeTotal)} гривен.`;
    return { ok: true, engine: "local", answer: ans, spokenText: spoken };
  }

  // 12. Пошук по номеру, імені, телефону, місту або товару
  const searchTerm = q
    .replace(/^(найди|покажи|знайди|где|де|поиск|заказ|замовлення|клиент|клієнт)\s+/gi, "")
    .trim();

  if (searchTerm.length >= 2) {
    const digits = searchTerm.replace(/\D/g, "");
    const found = orders.filter((o) => {
      const hay = `${o.orderNumber} ${o.name} ${o.phone} ${o.city} ${o.itemsText} ${o.note} ${o.ttn} ${o.channel}`.toLowerCase();
      if (hay.includes(searchTerm)) return true;
      if (digits.length >= 3 && o.phone.replace(/\D/g, "").includes(digits)) return true;
      return false;
    });

    if (found.length > 0) {
      const sum = found.reduce((a, o) => a + o.total, 0);
      const ans = `По запросу «${searchTerm}» нашлось ${pluralOrders(found.length)} на общую сумму ${fmtMoney(sum)}.`;
      return { ok: true, engine: "local", answer: ans, spokenText: ans, matchedOrders: found.slice(0, 15) };
    }
  }

  // Fallback підказка
  const help =
    `По запросу «${query}» точных совпадений не нашлось. Попробуйте спросить, например:\n` +
    `• «Сколько было заказов вчера?»\n` +
    `• «На какую сумму поступило заказов сегодня?»\n` +
    `• «Что отправить завтра?»\n` +
    `• «Какие заказы не оплачены?»\n` +
    `• «Заказ 102 оплачен» или «Запиши заказ: Аня, 067..., Киев НП 12, на завтра, 445 грн»`;
  return {
    ok: true,
    engine: "local",
    answer: help,
    spokenText: "Не совсем понял запрос. Спросите, например: сколько было заказов вчера, на какую сумму сегодня, или что отправить завтра.",
  };
}

export async function askCrmAi(query: string, orders: CrmOrder[]): Promise<CrmAiResponse> {
  const metrics = computeCrmMetrics(orders);
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!geminiKey) {
    return runLocalAiEngine(query, orders, metrics);
  }

  try {
    const compactOrders = orders.slice(-150).map((o) => ({
      row: o.rowNumber,
      num: o.orderNumber,
      created: o.createdDateIso,
      delivery: o.deliveryDate,
      status: o.status,
      channel: o.channel,
      messenger: o.messenger,
      name: o.name,
      phone: o.phone,
      city: o.city,
      items: o.itemsText,
      note: o.note,
      total: o.total,
      payment: o.payment,
      ttn: o.ttn,
    }));

    const systemPrompt = `Ты — персональный голосовой ИИ-помощник владельца шоколадной мастерской CraftChoco (crafo.com.ua, Харьков).
Отвечай кратко, по делу, на том языке (русский или украинский), на котором задал вопрос пользователь.
Сегодняшняя дата (Киев): ${metrics.todayIso}. Вчера: ${metrics.yesterdayIso}. Завтра: ${metrics.tomorrowIso}.

ТОЧНЫЕ ПРЕДРАССЧИТАННЫЕ ПОКАЗАТЕЛИ (используй их для цифр, не ошибайся в математике!):
${JSON.stringify(metrics)}

СПИСОК ЗАКАЗОВ (последние ${compactOrders.length}):
${JSON.stringify(compactOrders)}

Верни СТРОГО валидный JSON без markdown-обёртки со следующей структурой:
{
  "answer": "Красивый краткий текст ответа для экрана (можно с • списками и цифрами в ₴)",
  "spokenText": "Короткий естественный текст для озвучки голосом (без эмодзи и спецсимволов, 1–3 предложения)",
  "matchedOrderNumbers": ["#101", "#102"],
  "proposedAction": null
}

Если пользователь просит СОЗДАТЬ новый заказ голосом, заполни proposedAction:
{
  "type": "create_order",
  "label": "Сохранить новый заказ",
  "draft": { "name": "", "phone": "", "deliveryDate": "YYYY-MM-DD", "channel": "📘 Facebook реклама", "messenger": "Viber", "city": "", "itemsText": "", "note": "", "total": 0, "payment": "❌ Не оплачено" }
}
Если пользователь просит ИЗМЕНИТЬ статус / оплату / ТТН / дату существующего заказа, заполни proposedAction:
{
  "type": "update_order",
  "label": "Обновить заказ #101",
  "rowNumber": 2,
  "orderNumber": "#101",
  "patch": { "status": "🍫 В работе", "payment": "✅ Оплачено" }
}
Допустимые статусы: "🆕 Новый", "⏳ Ждёт уточнения", "🍫 В работе", "📦 Упакован", "🚚 Отправлен", "✅ Выполнен", "❌ Отменён".
Допустимые оплаты: "❌ Не оплачено", "💵 Предоплата", "✅ Оплачено", "📦 Наложка (НП)".`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: query }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!res.ok) {
      console.error("Gemini API HTTP error:", res.status);
      return runLocalAiEngine(query, orders, metrics);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const parsed = JSON.parse(rawText) as {
      answer?: string;
      spokenText?: string;
      matchedOrderNumbers?: string[];
      proposedAction?: CrmAiProposedAction | null;
    };

    const matchedSet = new Set(
      (parsed.matchedOrderNumbers || []).map((n) => String(n).replace(/\D/g, ""))
    );
    const matchedOrders =
      matchedSet.size > 0
        ? orders.filter((o) => matchedSet.has(o.orderNumber.replace(/\D/g, "")))
        : undefined;

    return {
      ok: true,
      engine: "gemini",
      answer: parsed.answer || "Готово.",
      spokenText: parsed.spokenText || parsed.answer || "Готово.",
      matchedOrders,
      proposedAction: parsed.proposedAction || undefined,
    };
  } catch (err) {
    console.error("Gemini AI fallback to local engine:", err);
    return runLocalAiEngine(query, orders, metrics);
  }
}
