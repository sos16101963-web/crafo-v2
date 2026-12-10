"use client";

import dynamic from "next/dynamic";
import { useQuickOrder } from "@/store/quick-order";

const QuickOrderModal = dynamic(
  () => import("./quick-order-modal").then((m) => m.QuickOrderModal),
  { ssr: false }
);

/** Монтує модалку швидкого замовлення лише після кліку — 0 КБ на старті сторінки */
export function QuickOrderHost() {
  const open = useQuickOrder((s) => s.open);
  if (!open) return null;
  return <QuickOrderModal />;
}
