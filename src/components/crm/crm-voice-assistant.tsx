"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { CrmAiProposedAction, CrmAiResponse, CrmOrder } from "@/lib/crm/types";

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
}

const QUICK_PROMPTS = [
  "Сколько было заказов вчера?",
  "На какую сумму поступило заказов сегодня?",
  "Что нужно отправить завтра?",
  "Какие заказы не оплачены?",
  "Сколько заказов с Facebook?",
  "Общая сводка",
];

export function CrmVoiceAssistant({
  geminiEnabled,
  onSelectOrder,
  onExecuteAction,
}: {
  geminiEnabled: boolean;
  onSelectOrder: (order: CrmOrder) => void;
  onExecuteAction: (action: CrmAiProposedAction) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"ru-RU" | "uk-UA">("ru-RU");
  const [speakEnabled, setSpeakEnabled] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [micError, setMicError] = useState("");
  const [response, setResponse] = useState<CrmAiResponse | null>(null);
  const [executingAction, setExecutingAction] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      recognitionRef.current?.abort();
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!speakEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = voiceLang;
        utter.rate = 1.04;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ігноруємо помилки синтезу мовлення на деяких мобільних браузерах
      }
    },
    [speakEnabled, voiceLang]
  );

  const runQuery = useCallback(
    async (textToAsk: string) => {
      const trimmed = textToAsk.trim();
      if (!trimmed) return;
      setLoading(true);
      setMicError("");

      try {
        const res = await fetch("/api/crm/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: trimmed }),
        });
        const data = (await res.json()) as CrmAiResponse;
        setResponse(data);
        if (data.spokenText) {
          speak(data.spokenText);
        }
      } catch {
        setResponse({
          ok: false,
          engine: "local",
          answer: "Не удалось связаться с сервером. Проверьте интернет и попробуйте снова.",
          spokenText: "Не удалось связаться с сервером.",
        });
      } finally {
        setLoading(false);
      }
    },
    [speak]
  );

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicError("Голосовой ввод не поддерживается в этом браузере. Откройте в Chrome/Safari или напишите вопрос текстом.");
      return;
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setMicError("");
    const rec = new SpeechRec();
    rec.lang = voiceLang;
    rec.continuous = false;
    rec.interimResults = true;

    let finalTranscript = "";

    rec.onstart = () => {
      setListening(true);
    };

    rec.onresult = (event) => {
      let interim = "";
      for (let i = 0; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript || "";
        if (event.results[i].isFinal) {
          finalTranscript += chunk;
        } else {
          interim += chunk;
        }
      }
      setQuery((finalTranscript || interim).trim());
    };

    rec.onerror = (event) => {
      setListening(false);
      if (event.error === "not-allowed") {
        setMicError("Разрешите доступ к микрофону в браузере, чтобы задавать вопросы голосом.");
      } else if (event.error === "no-speech") {
        setMicError("Голос не распознан — нажмите на микрофон и скажите чуть громче.");
      } else {
        setMicError("Ошибка микрофона. Попробуйте ещё раз или введите текст.");
      }
    };

    rec.onend = () => {
      setListening(false);
      const spoken = finalTranscript.trim();
      if (spoken) {
        setQuery(spoken);
        void runQuery(spoken);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
      setMicError("Не удалось запустить микрофон. Попробуйте снова.");
    }
  };

  const handleActionClick = async (action: CrmAiProposedAction) => {
    setExecutingAction(true);
    try {
      await onExecuteAction(action);
      if (action.type === "update_order") {
        setResponse((prev) =>
          prev
            ? {
                ...prev,
                proposedAction: undefined,
                answer: `${prev.answer}\n\n✅ Изменения применены и сохранены в Google Таблице!`,
              }
            : prev
        );
      }
    } finally {
      setExecutingAction(false);
    }
  };

  return (
    <section className="rounded-3xl border border-[#D8C3A5]/70 bg-gradient-to-br from-[#2C1A12] via-[#3A2218] to-[#24140D] p-4 text-[#FAF3E8] shadow-lg sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#D4A853]/20 text-[#F1C974]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-base font-bold tracking-tight sm:text-lg">
              Голосовой ИИ-Ассистент
            </h2>
            <p className="text-xs text-[#DFC9AE]/80">
              {geminiEnabled
                ? "Gemini AI + точная аналитика заказов"
                : "Умная голосовая аналитика и управление заказами"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setVoiceLang((v) => (v === "ru-RU" ? "uk-UA" : "ru-RU"))}
            className="rounded-xl border border-[#F1C974]/25 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-[#F5E6CC] transition hover:bg-white/10"
            title="Язык распознавания речи"
          >
            {voiceLang === "ru-RU" ? "RU" : "UK"}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !speakEnabled;
              setSpeakEnabled(next);
              if (!next && typeof window !== "undefined" && "speechSynthesis" in window) {
                window.speechSynthesis.cancel();
              }
            }}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
              speakEnabled
                ? "border-[#D4A853]/50 bg-[#D4A853]/20 text-[#F6D58E]"
                : "border-white/15 bg-white/5 text-white/60"
            }`}
            title={speakEnabled ? "Озвучка ответов включена" : "Озвучка ответов выключена"}
          >
            {speakEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{speakEnabled ? "Озвучка вкл" : "Без звука"}</span>
          </button>
        </div>
      </div>

      {/* Кнопка мікрофона + поле вводу */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runQuery(query);
        }}
        className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <button
          type="button"
          onClick={toggleMic}
          disabled={!speechSupported || loading}
          className={`flex items-center justify-center gap-2.5 rounded-2xl px-5 py-3.5 text-sm font-bold shadow-md transition active:scale-[0.98] sm:shrink-0 ${
            listening
              ? "animate-pulse bg-rose-500 text-white ring-4 ring-rose-400/40"
              : "bg-gradient-to-r from-[#D4A853] to-[#E6BE6C] text-[#24140D] hover:brightness-105 disabled:opacity-50"
          }`}
        >
          {listening ? (
            <>
              <MicOff className="h-5 w-5" />
              <span>Слушаю... (нажмите стоп)</span>
            </>
          ) : (
            <>
              <Mic className="h-5 w-5" />
              <span>Сказать голосом</span>
            </>
          )}
        </button>

        <div className="relative flex flex-1 items-center">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Например: сколько было заказов вчера?"
            className="w-full rounded-2xl border border-[#F1C974]/25 bg-white/10 py-3.5 pl-4 pr-12 text-sm text-white placeholder:text-[#DFC9AE]/60 focus:border-[#E6BE6C] focus:bg-white/15 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="absolute right-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4A853]/25 text-[#F6D58E] transition hover:bg-[#D4A853]/40 disabled:opacity-40"
            aria-label="Отправить вопрос"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
      </form>

      {/* Швидкі підказки */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => {
              setQuery(prompt);
              void runQuery(prompt);
            }}
            className="rounded-full border border-[#F1C974]/20 bg-white/5 px-3 py-1.5 text-xs text-[#EFE0C9] transition hover:border-[#E6BE6C]/60 hover:bg-white/10"
          >
            {prompt}
          </button>
        ))}
      </div>

      {micError && (
        <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-500/15 px-3.5 py-2 text-xs text-amber-200">
          {micError}
        </p>
      )}

      {/* Відповідь ІІ */}
      {response && (
        <div className="mt-4 rounded-2xl border border-[#F1C974]/30 bg-[#1B0F0A]/75 p-4">
          <div className="whitespace-pre-line text-sm leading-relaxed text-[#FFF7EC]">
            {response.answer}
          </div>

          {response.proposedAction && (
            <div className="mt-3">
              <button
                type="button"
                disabled={executingAction}
                onClick={() => void handleActionClick(response.proposedAction!)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow transition hover:bg-emerald-400 disabled:opacity-60"
              >
                {executingAction ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>{response.proposedAction.label}</span>
              </button>
            </div>
          )}

          {response.matchedOrders && response.matchedOrders.length > 0 && (
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {response.matchedOrders.slice(0, 6).map((o) => (
                <button
                  key={`${o.rowNumber}-${o.orderNumber}`}
                  type="button"
                  onClick={() => onSelectOrder(o)}
                  className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-white/5 p-2.5 text-left transition hover:border-[#E6BE6C]/50 hover:bg-white/10"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#F6D58E]">
                      <span>{o.orderNumber}</span>
                      <span className="truncate text-white">{o.name || "Без имени"}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#DFC9AE]/80">
                      {o.deliveryDateDisplay ? `📅 ${o.deliveryDateDisplay} · ` : ""}
                      {o.city || o.channel}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xs font-bold text-white">
                      {Math.round(o.total).toLocaleString("ru-RU")} ₴
                    </div>
                    <div className="text-[10px] text-[#DFC9AE]/80">{o.status}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
