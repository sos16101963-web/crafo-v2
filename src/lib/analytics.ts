type EventParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

/** Отправка события в GA4 и Clarity (если счётчики подключены). */
export function trackEvent(name: string, params: EventParams = {}) {
  if (typeof window === "undefined") return;
  try {
    window.gtag?.("event", name, params);
    window.clarity?.("event", name);
    if (name === "contact_click") {
      trackFb("Contact", {
        content_name: String(params.channel ?? params.label ?? "contact"),
        content_category: String(params.source ?? "site_contact"),
      });
    }
  } catch {
    /* аналитика не должна ломать сайт */
  }
}

/** Отправка стандартного события в Facebook Pixel (если пиксель подключён). */
export function trackFb(name: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  try {
    window.fbq?.("track", name, params);
  } catch {
    /* пиксель не должен ломать сайт */
  }
}

/** Отправка сигнала намерения заказа в аналитику (GA4 / Clarity / Meta Pixel) */
export function trackIntent(
  channel: "viber" | "telegram" | "phone" | "sommelier_add_to_cart",
  productName?: string,
  price?: number
) {
  if (typeof window === "undefined") return;
  try {
    trackEvent("quick_order_click", { channel, product: productName, price });
    if (channel === "viber" || channel === "telegram" || channel === "phone") {
      trackFb("Contact", {
        content_name: productName || channel,
        content_category: channel,
        ...(price ? { value: price, currency: "UAH" } : {}),
      });
    }
  } catch {
    /* аналитика не должна ломать сайт */
  }
}
