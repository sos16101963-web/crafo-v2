"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, MessageCircle, Phone, Send, X } from "lucide-react";
import { useQuickOrder, type QuickOrderChannel } from "@/store/quick-order";
import { site } from "@/lib/site";
import { trackEvent, trackFb } from "@/lib/analytics";

function countPhoneDigits(value: string): number {
  return value.replace(/\D/g, "").length;
}

export function QuickOrderModal() {
  const { open, productName, price, channel: initialChannel, locale, closeQuickOrder } =
    useQuickOrder();

  const [channel, setChannel] = useState<QuickOrderChannel>(initialChannel);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [doneOrderNumber, setDoneOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setChannel(initialChannel);
      setError("");
      setDoneOrderNumber(null);
    }
  }, [open, initialChannel, productName]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeQuickOrder();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeQuickOrder]);

  if (!open) return null;

  const uk = locale === "uk";
  const digits = countPhoneDigits(phone);
  const isPhoneValid = digits >= 9;
  const messengerHref = channel === "viber" ? site.messengers[0].href : site.messengers[2].href;
  const channelLabel = channel === "viber" ? "Viber" : "Telegram";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPhoneValid) {
      setError(
        uk
          ? "Введіть, будь ласка, коректний номер телефону (мінімум 9 цифр)"
          : "Введите, пожалуйста, корректный номер телефона (минимум 9 цифр)"
      );
      return;
    }

    setSubmitting(true);
    setError("");

    let trafficSource = "Прямий перехід на сайт";
    try {
      const stored = sessionStorage.getItem("crafo_traffic_source");
      if (stored) {
        const parsed = JSON.parse(stored) as { source?: string };
        if (parsed.source) trafficSource = parsed.source;
      }
    } catch {
      /* ignore storage errors */
    }

    const cleanName =
      name.trim() ||
      (uk ? `Швидке замовлення (${channelLabel})` : `Быстрый заказ (${channelLabel})`);

    const noteText = uk
      ? `⚡ Швидке замовлення · зв'язатися у ${channelLabel}`
      : `⚡ Быстрый заказ · связаться в ${channelLabel}`;

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          phone: phone.trim(),
          items: [{ name: productName, qty: 1, price }],
          total: price,
          locale,
          source: trafficSource,
          note: noteText,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; orderNumber?: string; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(
          uk
            ? "Не вдалося надіслати замовлення. Спробуйте ще раз або зателефонуйте нам."
            : "Не удалось отправить заказ. Попробуйте ещё раз или позвоните нам."
        );
      }

      // Фіксуємо реальну покупку в GA4 та Meta Pixel (для точного навчання реклами!)
      trackEvent("purchase", { currency: "UAH", value: price, method: `quick_${channel}` });
      trackFb("Purchase", {
        currency: "UAH",
        value: price,
        num_items: 1,
        content_name: productName,
      });
      trackFb("Contact", {
        content_name: productName,
        content_category: channel,
        value: price,
        currency: "UAH",
      });

      setDoneOrderNumber(data.orderNumber || "✓");
      setPhone("");
      setName("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : uk
            ? "Помилка з'єднання. Спробуйте ще раз."
            : "Ошибка соединения. Попробуйте ещё раз."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={closeQuickOrder}
      role="dialog"
      aria-modal="true"
      aria-label={uk ? "Швидке замовлення" : "Быстрый заказ"}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-gold-500/30 bg-cream p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold-700">
              ⚡ {uk ? "Швидке замовлення в 1 клік" : "Быстрый заказ в 1 клик"}
            </p>
            <h3 className="mt-1 font-display text-xl font-bold leading-snug text-choco-900">
              {productName}
            </h3>
            <p className="mt-0.5 text-base font-extrabold text-gold-700">
              {price.toLocaleString(uk ? "uk-UA" : "ru-RU")} ₴
            </p>
            {price >= 380 && (
              <p className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
                🎁{" "}
                {uk
                  ? "+3 авторські цукерки на пробу та листівка у подарунок!"
                  : "+3 авторские конфеты на пробу и открытка в подарок!"}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={closeQuickOrder}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-choco-900/10 text-choco-700 transition hover:bg-choco-900/20"
            aria-label={uk ? "Закрити" : "Закрыть"}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {doneOrderNumber ? (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 text-center">
            <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600" />
            <h4 className="mt-2.5 font-display text-xl font-bold text-choco-900">
              {uk
                ? `Замовлення ${doneOrderNumber !== "✓" ? doneOrderNumber : ""} прийнято!`
                : `Заказ ${doneOrderNumber !== "✓" ? doneOrderNumber : ""} принят!`}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-choco-700">
              {uk
                ? `Майстер вже отримав ваш номер і напише вам у ${channelLabel} протягом 5–10 хвилин, щоб узгодити смаки та доставку.`
                : `Мастер уже получил ваш номер и напишет вам в ${channelLabel} в течение 5–10 минут, чтобы согласовать вкусы и доставку.`}
            </p>

            <div className="mt-4 flex flex-col gap-2">
              <a
                href={messengerHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold text-white transition ${
                  channel === "viber"
                    ? "bg-[#7360f2] hover:bg-[#5e4ad9]"
                    : "bg-[#229ed9] hover:bg-[#1989c2]"
                }`}
              >
                {channel === "viber" ? (
                  <MessageCircle className="h-4 w-4" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {uk
                  ? `Або відкрити чат у ${channelLabel} зараз`
                  : `Или открыть чат в ${channelLabel} сейчас`}
              </a>
              <button
                type="button"
                onClick={closeQuickOrder}
                className="h-10 w-full rounded-xl border border-choco-200 bg-white text-xs font-semibold text-choco-700 hover:bg-choco-50"
              >
                {uk ? "Повернутися до каталогу" : "Вернуться в каталог"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            {/* Вибір месенджера для зв'язку */}
            <div>
              <span className="text-xs font-semibold text-choco-700">
                {uk ? "Де вам зручніше отримати відповідь?" : "Где вам удобнее получить ответ?"}
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setChannel("viber")}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                    channel === "viber"
                      ? "border-[#7360f2] bg-[#7360f2] text-white shadow-sm"
                      : "border-[#7360f2]/30 bg-[#7360f2]/10 text-[#5c49d6]"
                  }`}
                >
                  <MessageCircle className="h-4 w-4" /> Viber
                </button>
                <button
                  type="button"
                  onClick={() => setChannel("telegram")}
                  className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                    channel === "telegram"
                      ? "border-[#229ed9] bg-[#229ed9] text-white shadow-sm"
                      : "border-[#229ed9]/30 bg-[#229ed9]/10 text-[#0088cc]"
                  }`}
                >
                  <Send className="h-4 w-4" /> Telegram
                </button>
              </div>
            </div>

            {/* Обов'язковий телефон */}
            <label className="block">
              <span className="text-xs font-bold text-choco-900">
                {uk ? "Ваш номер телефону *" : "Ваш номер телефона *"}
              </span>
              <div className="relative mt-1">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-700" />
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  autoFocus
                  required
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="+380 96 000 00 00"
                  className="h-12 w-full rounded-xl border border-choco-300 bg-white pl-10 pr-4 text-base font-semibold text-choco-900 placeholder:font-normal placeholder:text-choco-400 focus:border-gold-600 focus:outline-none focus:ring-2 focus:ring-gold-500/25"
                />
              </div>
            </label>

            {/* Необов'язкове ім'я */}
            <label className="block">
              <span className="text-xs font-medium text-choco-600">
                {uk ? "Ваше ім'я (необов'язково)" : "Ваше имя (необязательно)"}
              </span>
              <input
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={uk ? "Наприклад: Олена" : "Например: Елена"}
                className="mt-1 h-11 w-full rounded-xl border border-choco-200 bg-white px-3.5 text-sm text-choco-900 placeholder:text-choco-400 focus:border-gold-600 focus:outline-none"
              />
            </label>

            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || !isPhoneValid}
              className="btn-choco-luxe flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold shadow-lg transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span>
                  ⚡ {uk ? `Замовити зараз (${price} ₴)` : `Заказать сейчас (${price} ₴)`}
                </span>
              )}
            </button>

            <p className="text-center text-[11px] leading-snug text-choco-600">
              {uk
                ? `Напишемо вам у ${channelLabel} за 5 хвилин і надішлемо фото готового набору перед відправкою. Листівка — безкоштовно.`
                : `Напишем вам в ${channelLabel} за 5 минут и пришлём фото готового набора перед отправкой. Открытка — бесплатно.`}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
