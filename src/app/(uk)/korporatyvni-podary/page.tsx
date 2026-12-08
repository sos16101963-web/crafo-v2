import type { Metadata } from "next";
import { CorporatePage } from "@/components/site/pages/corporate-page";
import { innerMeta } from "@/lib/inner-meta";

export const metadata: Metadata = innerMeta("uk", {
  path: "/korporatyvni-podary",
  altPath: "/ru/korporativnye-podary",
  title: "Їстівні корпоративні подарунки на Різдво та Новий рік 2027 — Набори від 130 ₴ | CraftChoco",
  description:
    "Їстівні корпоративні подарунки для компаній на Різдво та Новий рік 2027: крафтовий шоколад Callebaut з логотипом від 130 ₴ до VIP-наборів 24 шт. (700 ₴). Знижки до -10%, бонус 15+1, IBAN ФОП/ТОВ, доставка по Україні.",
});

export default function Page() {
  return <CorporatePage locale="uk" path="/korporatyvni-podary" />;
}
