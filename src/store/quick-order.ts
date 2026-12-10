"use client";

import { create } from "zustand";
import type { Locale } from "@/lib/i18n";

export type QuickOrderChannel = "viber" | "telegram";

interface QuickOrderState {
  open: boolean;
  productName: string;
  price: number;
  channel: QuickOrderChannel;
  locale: Locale;
  openQuickOrder: (params: {
    productName: string;
    price: number;
    channel: QuickOrderChannel;
    locale: Locale;
  }) => void;
  closeQuickOrder: () => void;
}

export const useQuickOrder = create<QuickOrderState>((set) => ({
  open: false,
  productName: "",
  price: 0,
  channel: "viber",
  locale: "uk",
  openQuickOrder: ({ productName, price, channel, locale }) =>
    set({ open: true, productName, price, channel, locale }),
  closeQuickOrder: () => set({ open: false }),
}));
