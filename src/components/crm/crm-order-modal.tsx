"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import {
  CRM_CHANNELS,
  CRM_MESSENGERS,
  CRM_PAYMENTS,
  CRM_STATUSES,
  type CrmOrder,
  type CrmOrderInput,
} from "@/lib/crm/types";

export interface CatalogQuickItem {
  id: string;
  label: string;
  price: number;
}

export function CrmOrderModal({
  open,
  mode,
  order,
  draft,
  catalogItems,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  mode: "create" | "edit";
  order: CrmOrder | null;
  draft: Partial<CrmOrderInput> | null;
  catalogItems: CatalogQuickItem[];
  onClose: () => void;
  onSave: (data: CrmOrderInput) => Promise<void>;
  onDelete?: (order: CrmOrder) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [status, setStatus] = useState<string>("🆕 Новый");
  const [channel, setChannel] = useState<string>("📞 Личный звонок");
  const [messenger, setMessenger] = useState<string>("Viber");
  const [chatLink, setChatLink] = useState("");
  const [city, setCity] = useState("");
  const [itemsText, setItemsText] = useState("");
  const [note, setNote] = useState("");
  const [total, setTotal] = useState<string>("");
  const [payment, setPayment] = useState<string>("❌ Не оплачено");
  const [ttn, setTtn] = useState("");
  const [notifyTelegram, setNotifyTelegram] = useState(true);
  const [selectedCatalogId, setSelectedCatalogId] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    setSelectedCatalogId("");
    if (mode === "edit" && order) {
      setName(order.name);
      setPhone(order.phone);
      setDeliveryDate(order.deliveryDate);
      setStatus(order.status || "🆕 Новый");
      setChannel(order.channel || "🌐 Сайт");
      setMessenger(order.messenger || "");
      setChatLink(order.chatLink || "");
      setCity(order.city || "");
      setItemsText(order.itemsText || "");
      setNote(order.note || "");
      setTotal(order.total ? String(order.total) : "");
      setPayment(order.payment || "❌ Не оплачено");
      setTtn(order.ttn || "");
      setNotifyTelegram(false);
    } else {
      setName(draft?.name || "");
      setPhone(draft?.phone || "");
      setDeliveryDate(draft?.deliveryDate || "");
      setStatus(draft?.status || "🆕 Новый");
      setChannel(draft?.channel || "📘 Facebook реклама");
      setMessenger(draft?.messenger || "Viber");
      setChatLink(draft?.chatLink || "");
      setCity(draft?.city || "");
      setItemsText(draft?.itemsText || "");
      setNote(draft?.note || "");
      setTotal(draft?.total ? String(draft.total) : "");
      setPayment(draft?.payment || "❌ Не оплачено");
      setTtn(draft?.ttn || "");
      setNotifyTelegram(draft?.notifyTelegram ?? true);
    }
  }, [open, mode, order, draft]);

  if (!open) return null;

  const addCatalogItem = () => {
    const item = catalogItems.find((c) => c.id === selectedCatalogId);
    if (!item) return;
    const line = `«${item.label}» × 1 (${item.price} ₴)`;
    setItemsText((prev) => (prev.trim() ? `${prev.trim()}\n${line}` : line));
    setTotal((prev) => {
      const cur = Number(prev) || 0;
      return String(cur + item.price);
    });
    setSelectedCatalogId("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Укажите имя клиента");
      return;
    }
    if (!itemsText.trim()) {
      setError("Укажите состав заказа (или выберите набор из списка)");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave({
        name: name.trim(),
        phone: phone.trim(),
        deliveryDate,
        status,
        channel,
        messenger,
        chatLink: chatLink.trim(),
        city: city.trim(),
        itemsText: itemsText.trim(),
        note: note.trim(),
        total: Number(total) || 0,
        payment,
        ttn: ttn.trim(),
        notifyTelegram,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка сохранения");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!order || !onDelete) return;
    if (!window.confirm(`Удалить заказ ${order.orderNumber} (${order.name}) из CRM и Google Таблицы?`)) {
      return;
    }
    setDeleting(true);
    try {
      await onDelete(order);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка удаления");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-[#FFFDF9] p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E8DDD0] pb-3.5">
          <div>
            <h3 className="text-lg font-bold text-[#2C1A12]">
              {mode === "edit" && order ? `Заказ ${order.orderNumber}` : "Новый заказ"}
            </h3>
            <p className="text-xs text-[#7D6352]">
              {mode === "edit"
                ? "Изменения сразу обновятся в Google Таблице"
                : "Запишется в CRM, Google Таблицу и (по желанию) в Telegram"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F3EAE0] text-[#5D4334] hover:bg-[#E7D8C8]"
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Клієнт та телефон */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Имя клиента *</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например: Анна"
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
                required
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Телефон</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+380 67 ..."
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              />
            </label>
          </div>

          {/* Дата доставки, Статус, Оплата */}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">📅 Дата доставки</span>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Статус</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              >
                {CRM_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Оплата</span>
              <select
                value={payment}
                onChange={(e) => setPayment(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              >
                {CRM_PAYMENTS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Канал, Месенджер, Посилання */}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Откуда (Канал)</span>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              >
                {CRM_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Мессенджер</span>
              <select
                value={messenger}
                onChange={(e) => setMessenger(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              >
                <option value="">— не выбран —</option>
                {CRM_MESSENGERS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Ссылка на чат (FB/IG/TG)</span>
              <input
                type="text"
                value={chatLink}
                onChange={(e) => setChatLink(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              />
            </label>
          </div>

          {/* Швидке додавання наборів з каталогу crafo.com.ua */}
          <div className="rounded-2xl border border-[#E6D7C3] bg-[#FAF4EB] p-3">
            <span className="text-xs font-semibold text-[#5D4334]">
              🍫 Быстро добавить набор из каталога crafo.com.ua
            </span>
            <div className="mt-2 flex gap-2">
              <select
                value={selectedCatalogId}
                onChange={(e) => setSelectedCatalogId(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-[#DFD2C3] bg-white px-3 py-2 text-sm focus:border-[#B8862D] focus:outline-none"
              >
                <option value="">Выберите набор (цена добавится сама)...</option>
                {catalogItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label} — {item.price} ₴
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addCatalogItem}
                disabled={!selectedCatalogId}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2C1A12] px-3.5 py-2 text-xs font-bold text-[#F6D58E] transition hover:bg-[#3F261B] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" /> Добавить
              </button>
            </div>
          </div>

          {/* Склад та сума */}
          <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Состав заказа *</span>
              <textarea
                rows={3}
                value={itemsText}
                onChange={(e) => setItemsText(e.target.value)}
                placeholder="Например: «Грань насолоди» (9 шт.) × 1"
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2 text-sm focus:border-[#B8862D] focus:outline-none"
                required
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Сумма (₴) *</span>
              <input
                type="number"
                min={0}
                step={1}
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                placeholder="445"
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2.5 text-base font-bold text-[#2C1A12] focus:border-[#B8862D] focus:outline-none"
                required
              />
            </label>
          </div>

          {/* Місто / НП + ТТН */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">Город и доставка (НП / курьер)</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Киев, НП №45 или Харьков, ул. Сумская 10"
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#5D4334]">ТТН Новой Почты</span>
              <input
                type="text"
                value={ttn}
                onChange={(e) => setTtn(e.target.value)}
                placeholder="20450..."
                className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2.5 text-sm focus:border-[#B8862D] focus:outline-none"
              />
            </label>
          </div>

          {/* Листівка / побажання */}
          <label className="block">
            <span className="text-xs font-semibold text-[#5D4334]">💌 Пожелания / Текст открытки</span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Текст на бесплатную открытку, предпочтения по вкусам..."
              className="mt-1 w-full rounded-xl border border-[#DFD2C3] bg-white px-3.5 py-2 text-sm focus:border-[#B8862D] focus:outline-none"
            />
          </label>

          {mode === "create" && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E6D7C3] bg-[#FAF4EB] px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={notifyTelegram}
                onChange={(e) => setNotifyTelegram(e.target.checked)}
                className="h-4 w-4 accent-[#2C1A12]"
              />
              <span className="text-xs font-medium text-[#3E271C]">
                Также отправить копию этого заказа в Telegram-бот
              </span>
            </label>
          )}

          {/* Кнопки */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8DDD0] pt-4">
            {mode === "edit" && order && onDelete ? (
              <button
                type="button"
                disabled={deleting || saving}
                onClick={() => void handleDelete()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                Удалить
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#DFD2C3] bg-white px-4 py-2.5 text-sm font-semibold text-[#5D4334] hover:bg-[#F5EFE6]"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saving || deleting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2C1A12] px-5 py-2.5 text-sm font-bold text-[#F6D58E] shadow-md transition hover:bg-[#3E261B] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{mode === "edit" ? "Сохранить изменения" : "Создать заказ"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
