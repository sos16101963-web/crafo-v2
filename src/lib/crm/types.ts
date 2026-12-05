export const CRM_STATUSES = [
  "🆕 Новый",
  "⏳ Ждёт уточнения",
  "🍫 В работе",
  "📦 Упакован",
  "🚚 Отправлен",
  "✅ Выполнен",
  "❌ Отменён",
] as const;

export const CRM_CHANNELS = [
  "🌐 Сайт",
  "📘 Facebook реклама",
  "📸 Instagram",
  "📞 Личный звонок",
  "⭐ Повторный клиент",
  "🗺️ Google Карты",
  "💬 Другое",
] as const;

export const CRM_MESSENGERS = [
  "Viber",
  "Telegram",
  "Facebook Messenger",
  "Instagram Direct",
  "Телефон (звонок)",
] as const;

export const CRM_PAYMENTS = [
  "❌ Не оплачено",
  "💵 Предоплата",
  "✅ Оплачено",
  "📦 Наложка (НП)",
] as const;

export type CrmStatus = (typeof CRM_STATUSES)[number] | string;
export type CrmChannel = (typeof CRM_CHANNELS)[number] | string;
export type CrmMessenger = (typeof CRM_MESSENGERS)[number] | string;
export type CrmPayment = (typeof CRM_PAYMENTS)[number] | string;

export interface CrmOrder {
  rowNumber: number;
  orderNumber: string;
  createdAt: string;       // dd.MM.yyyy HH:mm
  createdDateIso: string;  // yyyy-MM-dd (Europe/Kyiv)
  deliveryDate: string;    // yyyy-MM-dd or ""
  deliveryDateDisplay: string; // dd.MM.yyyy or ""
  status: CrmStatus;
  channel: CrmChannel;
  messenger: CrmMessenger;
  name: string;
  phone: string;
  chatLink: string;
  city: string;
  itemsText: string;
  note: string;
  total: number;
  payment: CrmPayment;
  ttn: string;
  sourceInfo: string;
}

export interface CrmOrderInput {
  orderNumber?: string;
  deliveryDate?: string; // yyyy-MM-dd or dd.MM.yyyy
  status?: string;
  channel?: string;
  messenger?: string;
  name: string;
  phone: string;
  chatLink?: string;
  city?: string;
  itemsText: string;
  note?: string;
  total: number;
  payment?: string;
  ttn?: string;
  sourceInfo?: string;
  notifyTelegram?: boolean;
}

export interface CrmMetrics {
  todayIso: string;
  yesterdayIso: string;
  tomorrowIso: string;
  todayCount: number;
  todayTotal: number;
  todayPaidTotal: number;
  yesterdayCount: number;
  yesterdayTotal: number;
  weekCount: number;
  weekTotal: number;
  monthCount: number;
  monthTotal: number;
  lastMonthCount: number;
  lastMonthTotal: number;
  allCount: number;
  allTotal: number;
  activeCount: number;
  activeTotal: number;
  completedCount: number;
  completedTotal: number;
  cancelledCount: number;
  unpaidActiveCount: number;
  unpaidActiveTotal: number;
  deliveriesTodayCount: number;
  deliveriesTomorrowCount: number;
  withoutDateCount: number;
  byChannel: Array<{ channel: string; count: number; total: number }>;
  byStatus: Array<{ status: string; count: number; total: number }>;
}

export type CrmAiProposedAction =
  | {
      type: "create_order";
      label: string;
      draft: Partial<CrmOrderInput>;
    }
  | {
      type: "update_order";
      label: string;
      rowNumber: number;
      orderNumber: string;
      patch: Partial<CrmOrderInput>;
    };

export interface CrmAiResponse {
  ok: boolean;
  answer: string;
  spokenText: string;
  engine: "gemini" | "local";
  matchedOrders?: CrmOrder[];
  proposedAction?: CrmAiProposedAction;
  error?: string;
}
