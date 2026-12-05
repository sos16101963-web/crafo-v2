"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  ExternalLink,
  ListChecks,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  Table2,
} from "lucide-react";
import {
  CRM_PAYMENTS,
  CRM_STATUSES,
  type CrmAiProposedAction,
  type CrmMetrics,
  type CrmOrder,
  type CrmOrderInput,
} from "@/lib/crm/types";
import { CrmVoiceAssistant } from "./crm-voice-assistant";
import { CrmOrderModal, type CatalogQuickItem } from "./crm-order-modal";

export type { CatalogQuickItem };

type TabMode = "plan" | "all" | "channels";
type FilterChip = "all" | "new" | "work" | "unpaid" | "nodate" | "fb" | "site";

function isActiveStatus(status: string): boolean {
  const s = (status || "").toLowerCase();
  return !s.includes("выполнен") && !s.includes("виконан") && !s.includes("отмен") && !s.includes("скасов");
}

function formatLinks(phone: string) {
  const digits = String(phone || "").replace(/\D/g, "");
  let intl = "";
  if (digits.length === 10 && digits.startsWith("0")) intl = `+38${digits}`;
  else if (digits.length === 12 && digits.startsWith("380")) intl = `+${digits}`;
  else if (digits.length > 0) intl = `+${digits}`;
  return {
    tel: intl || phone,
    viber: intl ? `viber://chat?number=${encodeURIComponent(intl)}` : "",
    tg: intl ? `https://t.me/${intl}` : "",
  };
}

function statusBadgeStyle(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("новый")) return "bg-blue-100 text-blue-900 border-blue-200";
  if (s.includes("уточнен")) return "bg-amber-100 text-amber-900 border-amber-200";
  if (s.includes("работ")) return "bg-orange-100 text-orange-900 border-orange-200";
  if (s.includes("упаков")) return "bg-purple-100 text-purple-900 border-purple-200";
  if (s.includes("отправ")) return "bg-sky-100 text-sky-900 border-sky-200";
  if (s.includes("выполн")) return "bg-emerald-100 text-emerald-900 border-emerald-200";
  if (s.includes("отмен")) return "bg-stone-200 text-stone-600 border-stone-300";
  return "bg-stone-100 text-stone-800 border-stone-200";
}

function paymentBadgeStyle(payment: string): string {
  const p = payment.toLowerCase();
  if (p.includes("не оплачено")) return "bg-rose-50 text-rose-800 border-rose-200";
  if (p.includes("оплачено")) return "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (p.includes("предоплат")) return "bg-amber-50 text-amber-800 border-amber-200";
  if (p.includes("налож")) return "bg-sky-50 text-sky-800 border-sky-200";
  return "bg-stone-100 text-stone-700 border-stone-200";
}

export function CrmApp({
  initialAuthenticated,
  geminiEnabled: initialGeminiEnabled,
  catalogItems,
}: {
  initialAuthenticated: boolean;
  geminiEnabled: boolean;
  catalogItems: CatalogQuickItem[];
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [geminiEnabled, setGeminiEnabled] = useState(initialGeminiEnabled);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [orders, setOrders] = useState<CrmOrder[]>([]);
  const [metrics, setMetrics] = useState<CrmMetrics | null>(null);
  const [sheetUrl, setSheetUrl] = useState("");
  const [needsScriptUpgrade, setNeedsScriptUpgrade] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState<string>("");

  const [tab, setTab] = useState<TabMode>("plan");
  const [filterChip, setFilterChip] = useState<FilterChip>("all");
  const [search, setSearch] = useState("");
  const [updatingRow, setUpdatingRow] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingOrder, setEditingOrder] = useState<CrmOrder | null>(null);
  const [draftOrder, setDraftOrder] = useState<Partial<CrmOrderInput> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 3800);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    setLoadError("");
    try {
      const res = await fetch("/api/crm/orders", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        orders?: CrmOrder[];
        metrics?: CrmMetrics;
        sheetUrl?: string;
        needsScriptUpgrade?: boolean;
        geminiEnabled?: boolean;
        error?: string;
      };
      if (!data.ok) {
        throw new Error(data.error || "Ошибка загрузки");
      }
      setOrders(data.orders || []);
      setMetrics(data.metrics || null);
      if (data.sheetUrl) setSheetUrl(data.sheetUrl);
      setNeedsScriptUpgrade(Boolean(data.needsScriptUpgrade));
      if (typeof data.geminiEnabled === "boolean") setGeminiEnabled(data.geminiEnabled);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Не удалось загрузить заказы");
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      void fetchOrders();
    }
  }, [authenticated, fetchOrders]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/crm/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, remember: true }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; geminiEnabled?: boolean };
      if (!res.ok || !data.ok) {
        setLoginError(data.error || "Неверный пароль");
        return;
      }
      setPassword("");
      if (typeof data.geminiEnabled === "boolean") setGeminiEnabled(data.geminiEnabled);
      setAuthenticated(true);
    } catch {
      setLoginError("Ошибка сети. Попробуйте снова.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/crm/auth", { method: "DELETE" });
    setAuthenticated(false);
    setOrders([]);
    setMetrics(null);
  };

  const handleInlinePatch = async (order: CrmOrder, patch: Partial<CrmOrderInput>) => {
    setUpdatingRow(order.rowNumber);
    try {
      const res = await fetch("/api/crm/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rowNumber: order.rowNumber,
          orderNumber: order.orderNumber,
          patch,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Ошибка обновления");
      showToast(`Заказ ${order.orderNumber} обновлён в Google Таблице`);
      await fetchOrders();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Ошибка сохранения");
    } finally {
      setUpdatingRow(null);
    }
  };

  const handleModalSave = async (input: CrmOrderInput) => {
    if (modalMode === "edit" && editingOrder) {
      const res = await fetch("/api/crm/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rowNumber: editingOrder.rowNumber,
          orderNumber: editingOrder.orderNumber,
          patch: input,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || "Ошибка сохранения");
      showToast(`Заказ ${editingOrder.orderNumber} сохранён`);
    } else {
      const res = await fetch("/api/crm/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        orderNumber?: string;
        telegramSent?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || "Ошибка создания заказа");
      showToast(
        `Заказ ${data.orderNumber || ""} добавлен в таблицу${data.telegramSent ? " и Telegram" : ""}!`
      );
    }
    await fetchOrders();
  };

  const handleModalDelete = async (order: CrmOrder) => {
    const res = await fetch("/api/crm/orders", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rowNumber: order.rowNumber,
        orderNumber: order.orderNumber,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) throw new Error(data.error || "Ошибка удаления");
    showToast(`Заказ ${order.orderNumber} удалён`);
    await fetchOrders();
  };

  const handleAiAction = async (action: CrmAiProposedAction) => {
    if (action.type === "create_order") {
      setModalMode("create");
      setEditingOrder(null);
      setDraftOrder(action.draft);
      setModalOpen(true);
      return;
    }
    if (action.type === "update_order") {
      const res = await fetch("/api/crm/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rowNumber: action.rowNumber,
          orderNumber: action.orderNumber,
          patch: action.patch,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showToast(data.error || "Не удалось обновить заказ");
        return;
      }
      showToast(`Заказ ${action.orderNumber} обновлён голосовой командой!`);
      await fetchOrders();
    }
  };

  const visibleOrders = useMemo(() => {
    let list = [...orders];

    if (tab === "plan") {
      list = list.filter((o) => isActiveStatus(o.status));
    }

    if (filterChip === "new") {
      list = list.filter((o) => o.status.toLowerCase().includes("новый"));
    } else if (filterChip === "work") {
      list = list.filter((o) => o.status.toLowerCase().includes("работ"));
    } else if (filterChip === "unpaid") {
      list = list.filter((o) => {
        const p = o.payment.toLowerCase();
        return !p.includes("оплачено") || p.includes("не оплачено");
      });
    } else if (filterChip === "nodate") {
      list = list.filter((o) => !o.deliveryDate && isActiveStatus(o.status));
    } else if (filterChip === "fb") {
      list = list.filter((o) => o.channel.toLowerCase().includes("facebook"));
    } else if (filterChip === "site") {
      list = list.filter((o) => o.channel.toLowerCase().includes("сайт"));
    }

    const q = search.trim().toLowerCase();
    if (q) {
      const qDigits = q.replace(/\D/g, "");
      list = list.filter((o) => {
        const hay = `${o.orderNumber} ${o.name} ${o.phone} ${o.city} ${o.itemsText} ${o.note} ${o.ttn} ${o.channel} ${o.messenger}`.toLowerCase();
        if (hay.includes(q)) return true;
        if (qDigits.length >= 3 && o.phone.replace(/\D/g, "").includes(qDigits)) return true;
        return false;
      });
    }

    if (tab === "plan") {
      // Спочатку замовлення без дати (щоб не забути уточнити), далі — найближчі дати доставки
      list.sort((a, b) => {
        if (!a.deliveryDate && !b.deliveryDate) return b.rowNumber - a.rowNumber;
        if (!a.deliveryDate) return -1;
        if (!b.deliveryDate) return 1;
        return a.deliveryDate.localeCompare(b.deliveryDate);
      });
    } else {
      // У вкладці «Всі замовлення» — найновіші зверху
      list.sort((a, b) => b.rowNumber - a.rowNumber);
    }

    return list;
  }, [orders, tab, filterChip, search]);

  // Екран входу
  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#2C1A12] to-[#1A0F0A] p-4">
        <div className="w-full max-w-sm rounded-3xl border border-[#D4A853]/30 bg-[#FFFDF9] p-6 shadow-2xl sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2C1A12] text-[#F1C974] shadow-md">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-center text-2xl font-bold text-[#2C1A12]">
            CraftChoco CRM
          </h1>
          <p className="mt-1 text-center text-sm text-[#7D6352]">
            Заказы · Google Таблица · Telegram · Голосовой ИИ
          </p>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Пароль доступа</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Введите пароль"
                autoFocus
                required
                className="mt-1.5 w-full rounded-2xl border border-[#DFD2C3] bg-white px-4 py-3 text-base focus:border-[#B8862D] focus:outline-none"
              />
            </label>

            {loginError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-700">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2C1A12] py-3.5 text-sm font-bold text-[#F6D58E] shadow-lg transition hover:bg-[#3F261B] disabled:opacity-60"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Войти в CRM</span>
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Липка верхня панель */}
      <header className="sticky top-0 z-30 border-b border-[#E5D7C5] bg-[#FFFDF9]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2C1A12] text-sm font-black text-[#F1C974]">
              CC
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight text-[#2C1A12] sm:text-lg">
                CraftChoco CRM
              </h1>
              <p className="hidden text-[11px] text-[#7D6352] sm:block">
                Единая база: Сайт · Facebook · Instagram · Звонки ↔ Google Таблица ↔ Telegram
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setModalMode("create");
                setEditingOrder(null);
                setDraftOrder(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#2C1A12] px-3.5 py-2 text-xs font-bold text-[#F6D58E] shadow transition hover:bg-[#3E261B] sm:px-4 sm:py-2.5 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Заказ</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchOrders()}
              disabled={loadingOrders}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2D4C3] bg-white text-[#4A3224] transition hover:bg-[#F6EFE6]"
              title="Обновить из Google Таблицы"
              aria-label="Обновить"
            >
              <RefreshCw className={`h-4 w-4 ${loadingOrders ? "animate-spin" : ""}`} />
            </button>

            {sheetUrl && (
              <a
                href={sheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden items-center gap-1.5 rounded-xl border border-[#E2D4C3] bg-white px-3 py-2 text-xs font-semibold text-[#2E6F40] transition hover:bg-[#EFF8F1] sm:inline-flex"
              >
                <Table2 className="h-4 w-4" />
                <span>Таблица</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2D4C3] bg-white text-[#7D6352] transition hover:bg-rose-50 hover:text-rose-700"
              title="Выйти"
              aria-label="Выйти"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-3 pt-4 sm:px-6 sm:pt-6">
        {/* Попередження, якщо скрипт Google Таблиці ще старої версії */}
        {needsScriptUpgrade && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">
                  Остался последний шаг: обновите скрипт в вашей Google Таблице (1 минута)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  Сейчас таблица только принимает новые заказы с сайта, но ещё не отдаёт их обратно в CRM.
                  Обновите код в <b>Расширения → Apps Script</b> (я прислал готовый код в чате) и нажмите{" "}
                  <b>Начать развертывание → Управление развертываниями → ✏️ → Новая версия</b> — после этого
                  все ваши заказы сразу появятся здесь и голосовой ИИ начнёт по ним отвечать!
                </p>
              </div>
            </div>
          </div>
        )}

        {loadError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            {loadError}
          </div>
        )}

        {/* 4 верхні KPI картки */}
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
          <div className="rounded-2xl border border-[#E5D7C5] bg-white p-3.5 shadow-xs sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8A705E]">
              Сегодня
            </p>
            <p className="mt-1 text-xl font-black text-[#2C1A12] sm:text-2xl">
              {metrics ? `${Math.round(metrics.todayTotal).toLocaleString("ru-RU")} ₴` : "—"}
            </p>
            <p className="mt-0.5 text-xs text-[#6E5544]">
              {metrics ? `${metrics.todayCount} зак.` : "загрузка..."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5D7C5] bg-white p-3.5 shadow-xs sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8A705E]">
              Вчера
            </p>
            <p className="mt-1 text-xl font-black text-[#2C1A12] sm:text-2xl">
              {metrics ? `${Math.round(metrics.yesterdayTotal).toLocaleString("ru-RU")} ₴` : "—"}
            </p>
            <p className="mt-0.5 text-xs text-[#6E5544]">
              {metrics ? `${metrics.yesterdayCount} зак.` : "загрузка..."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5D7C5] bg-white p-3.5 shadow-xs sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8A705E]">
              В работе
            </p>
            <p className="mt-1 text-xl font-black text-[#B36A1B] sm:text-2xl">
              {metrics ? `${Math.round(metrics.activeTotal).toLocaleString("ru-RU")} ₴` : "—"}
            </p>
            <p className="mt-0.5 text-xs text-[#6E5544]">
              {metrics ? `${metrics.activeCount} активных` : "загрузка..."}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E5D7C5] bg-white p-3.5 shadow-xs sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8A705E]">
              Отправки
            </p>
            <p className="mt-1 text-xl font-black text-[#2C1A12] sm:text-2xl">
              {metrics
                ? `${metrics.deliveriesTodayCount} / ${metrics.deliveriesTomorrowCount}`
                : "—"}
            </p>
            <p className="mt-0.5 text-xs text-[#6E5544]">
              {metrics
                ? `сег. / завт.${metrics.withoutDateCount > 0 ? ` · ⚠️ ${metrics.withoutDateCount} без даты` : ""}`
                : "загрузка..."}
            </p>
          </div>
        </section>

        {/* Голосовий ІІ-Асистент */}
        <CrmVoiceAssistant
          geminiEnabled={geminiEnabled}
          onSelectOrder={(order) => {
            setModalMode("edit");
            setEditingOrder(order);
            setDraftOrder(null);
            setModalOpen(true);
          }}
          onExecuteAction={handleAiAction}
        />

        {/* Вкладки та пошук */}
        <section className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex rounded-2xl border border-[#E5D7C5] bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setTab("plan")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  tab === "plan"
                    ? "bg-[#2C1A12] text-[#F6D58E]"
                    : "text-[#5D4334] hover:bg-[#FAF4EB]"
                }`}
              >
                <Calendar className="h-4 w-4" />
                <span>План по датам ({metrics?.activeCount ?? 0})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("all")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  tab === "all"
                    ? "bg-[#2C1A12] text-[#F6D58E]"
                    : "text-[#5D4334] hover:bg-[#FAF4EB]"
                }`}
              >
                <ListChecks className="h-4 w-4" />
                <span>Все ({orders.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("channels")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  tab === "channels"
                    ? "bg-[#2C1A12] text-[#F6D58E]"
                    : "text-[#5D4334] hover:bg-[#FAF4EB]"
                }`}
              >
                <BarChart3 className="h-4 w-4" />
                <span>Каналы</span>
              </button>
            </div>

            {tab !== "channels" && (
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B8270]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Поиск: имя, тел, город, #101..."
                  className="w-full rounded-2xl border border-[#E5D7C5] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#B8862D] focus:outline-none"
                />
              </div>
            )}
          </div>

          {tab !== "channels" && (
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ["all", "Все"],
                  ["new", "🆕 Новые"],
                  ["work", "🍫 В работе"],
                  ["unpaid", "❌ Не оплачено"],
                  ["nodate", "⚠️ Без даты"],
                  ["fb", "📘 Facebook"],
                  ["site", "🌐 Сайт"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilterChip(id)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    filterChip === id
                      ? "border-[#2C1A12] bg-[#2C1A12] text-[#F6D58E]"
                      : "border-[#E5D7C5] bg-white text-[#5D4334] hover:bg-[#FAF4EB]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Вкладка «Канали» */}
        {tab === "channels" ? (
          <section className="rounded-3xl border border-[#E5D7C5] bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-[#2C1A12]">
              Эффективность каналов продаж (без отменённых)
            </h2>
            <p className="mt-1 text-xs text-[#7D6352]">
              Сразу видно, откуда приходит больше всего заказов и выручки
            </p>
            <div className="mt-4 space-y-3">
              {metrics?.byChannel.length ? (
                metrics.byChannel.map((item) => {
                  const pct =
                    metrics.allTotal > 0 ? Math.round((item.total / metrics.allTotal) * 100) : 0;
                  return (
                    <div key={item.channel} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-[#2C1A12]">{item.channel}</span>
                        <span className="font-bold text-[#2C1A12]">
                          {item.count} зак. · {Math.round(item.total).toLocaleString("ru-RU")} ₴ ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#F2E9DE]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2C1A12] to-[#D4A853]"
                          style={{ width: `${Math.max(pct, 4)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="py-6 text-center text-sm text-[#8A705E]">
                  Пока нет данных по каналам
                </p>
              )}
            </div>

            {metrics && (
              <div className="mt-6 grid gap-3 border-t border-[#EEE4D8] pt-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-[#FAF6F0] p-3.5">
                  <p className="text-xs text-[#7D6352]">За последние 7 дней</p>
                  <p className="mt-1 text-lg font-black text-[#2C1A12]">
                    {metrics.weekCount} зак. · {Math.round(metrics.weekTotal).toLocaleString("ru-RU")} ₴
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF6F0] p-3.5">
                  <p className="text-xs text-[#7D6352]">За текущий месяц</p>
                  <p className="mt-1 text-lg font-black text-[#2C1A12]">
                    {metrics.monthCount} зак. · {Math.round(metrics.monthTotal).toLocaleString("ru-RU")} ₴
                  </p>
                </div>
                <div className="rounded-2xl bg-[#FAF6F0] p-3.5">
                  <p className="text-xs text-[#7D6352]">Выполнено всего</p>
                  <p className="mt-1 text-lg font-black text-emerald-800">
                    {metrics.completedCount} зак. · {Math.round(metrics.completedTotal).toLocaleString("ru-RU")} ₴
                  </p>
                </div>
              </div>
            )}
          </section>
        ) : (
          /* Список карток замовлень */
          <section className="space-y-3">
            {loadingOrders && orders.length === 0 ? (
              <div className="flex items-center justify-center gap-2 rounded-3xl border border-[#E5D7C5] bg-white py-14 text-sm text-[#7D6352]">
                <Loader2 className="h-5 w-5 animate-spin text-[#B8862D]" />
                <span>Загружаем заказы из Google Таблицы...</span>
              </div>
            ) : visibleOrders.length === 0 ? (
              <div className="rounded-3xl border border-[#E5D7C5] bg-white py-12 text-center">
                <p className="text-sm font-semibold text-[#5D4334]">
                  {orders.length === 0
                    ? "Заказов пока нет — нажмите «+ Заказ» или оформите заказ на сайте"
                    : "По выбранному фильтру заказов не найдено"}
                </p>
              </div>
            ) : (
              visibleOrders.map((o) => {
                const links = formatLinks(o.phone);
                const isTodayDelivery = metrics && o.deliveryDate === metrics.todayIso;
                const isTomorrowDelivery = metrics && o.deliveryDate === metrics.tomorrowIso;
                const isBusy = updatingRow === o.rowNumber;

                return (
                  <article
                    key={`${o.rowNumber}-${o.orderNumber}`}
                    className={`rounded-3xl border bg-white p-4 shadow-xs transition sm:p-5 ${
                      !o.deliveryDate && isActiveStatus(o.status)
                        ? "border-amber-300 ring-1 ring-amber-200/70"
                        : isTodayDelivery
                          ? "border-emerald-300 ring-1 ring-emerald-200/70"
                          : "border-[#E5D7C5]"
                    }`}
                  >
                    {/* Верхній рядок картки */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[#2C1A12] px-2.5 py-1 text-xs font-bold text-[#F6D58E]">
                          {o.orderNumber}
                        </span>
                        <h3 className="text-base font-bold text-[#2C1A12]">
                          {o.name || "Без имени"}
                        </h3>
                        <span className="rounded-full bg-[#F5EFE6] px-2.5 py-0.5 text-[11px] font-semibold text-[#5D4334]">
                          {o.channel}
                        </span>
                        {o.messenger && (
                          <span className="rounded-full border border-[#E5D7C5] px-2 py-0.5 text-[11px] text-[#7D6352]">
                            {o.messenger}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-lg font-black text-[#2C1A12]">
                          {Math.round(o.total).toLocaleString("ru-RU")} ₴
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setModalMode("edit");
                            setEditingOrder(o);
                            setDraftOrder(null);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#E2D4C3] bg-[#FAF6F0] px-2.5 py-1.5 text-xs font-semibold text-[#4A3224] hover:bg-[#EFE5D8]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Изменить</span>
                        </button>
                      </div>
                    </div>

                    {/* Дата доставки та місто */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                      {o.deliveryDateDisplay ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ${
                            isTodayDelivery
                              ? "bg-emerald-100 text-emerald-900"
                              : isTomorrowDelivery
                                ? "bg-amber-100 text-amber-900"
                                : "bg-[#F3EAE0] text-[#3E271C]"
                          }`}
                        >
                          📅 {o.deliveryDateDisplay}
                          {isTodayDelivery ? " (СЕГОДНЯ)" : isTomorrowDelivery ? " (ЗАВТРА)" : ""}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-bold text-amber-900">
                          ⚠️ Дата доставки не указана
                        </span>
                      )}

                      {o.city && (
                        <span className="rounded-full bg-[#FAF6F0] px-2.5 py-1 text-[#4A3224]">
                          📍 {o.city}
                        </span>
                      )}

                      {o.ttn && (
                        <span className="rounded-full bg-sky-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-900">
                          ТТН: {o.ttn}
                        </span>
                      )}

                      {o.createdAt && (
                        <span className="text-[11px] text-[#9B8270]">
                          создан: {o.createdAt}
                        </span>
                      )}
                    </div>

                    {/* Склад замовлення та листівка */}
                    <div className="mt-3 rounded-2xl bg-[#FAF6F0] p-3 text-sm text-[#2C1A12]">
                      <div className="whitespace-pre-line leading-snug">{o.itemsText || "—"}</div>
                      {o.note && (
                        <div className="mt-2 border-t border-[#E8DDD0] pt-2 text-xs text-[#6E5544]">
                          💌 <b>Открытка / пожелание:</b> {o.note}
                        </div>
                      )}
                    </div>

                    {/* Нижній рядок: швидкий зв'язок + швидка зміна статусу та оплати */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {o.phone && (
                          <a
                            href={`tel:${links.tel}`}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E2D4C3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#2C1A12] hover:bg-[#FAF4EB]"
                          >
                            <Phone className="h-3.5 w-3.5 text-emerald-700" />
                            <span>{o.phone}</span>
                          </a>
                        )}
                        {links.viber && (
                          <a
                            href={links.viber}
                            className="inline-flex items-center gap-1 rounded-xl border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-semibold text-purple-900 hover:bg-purple-100"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Viber</span>
                          </a>
                        )}
                        {links.tg && (
                          <a
                            href={links.tg}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>Telegram</span>
                          </a>
                        )}
                        {o.chatLink && o.chatLink !== links.tg && (
                          <a
                            href={o.chatLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-900 hover:bg-blue-100"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Чат</span>
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Статус заказа"
                          disabled={isBusy}
                          value={o.status}
                          onChange={(e) => void handleInlinePatch(o, { status: e.target.value })}
                          className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold focus:outline-none disabled:opacity-50 ${statusBadgeStyle(o.status)}`}
                        >
                          {CRM_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label="Статус оплаты"
                          disabled={isBusy}
                          value={o.payment}
                          onChange={(e) => void handleInlinePatch(o, { payment: e.target.value })}
                          className={`rounded-xl border px-2.5 py-1.5 text-xs font-bold focus:outline-none disabled:opacity-50 ${paymentBadgeStyle(o.payment)}`}
                        >
                          {CRM_PAYMENTS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </section>
        )}
      </main>

      {/* Модалка створення / редагування */}
      <CrmOrderModal
        open={modalOpen}
        mode={modalMode}
        order={editingOrder}
        draft={draftOrder}
        catalogItems={catalogItems}
        onClose={() => setModalOpen(false)}
        onSave={handleModalSave}
        onDelete={handleModalDelete}
      />

      {/* Спливаюче повідомлення */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-[#2C1A12] px-4 py-2.5 text-xs font-bold text-[#F6D58E] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
