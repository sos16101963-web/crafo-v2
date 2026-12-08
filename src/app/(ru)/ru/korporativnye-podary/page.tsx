import type { Metadata } from "next";
import { CorporatePage } from "@/components/site/pages/corporate-page";
import { innerMeta } from "@/lib/inner-meta";

export const metadata: Metadata = innerMeta("ru", {
  path: "/ru/korporativnye-podary",
  altPath: "/korporatyvni-podary",
  title: "Съедобные корпоративные подарки на Рождество и Новый год 2027 — Наборы от 130 ₴ | CraftChoco",
  description:
    "Съедобные корпоративные подарки для компаний на Рождество и Новый год 2027: крафтовый шоколад Callebaut с логотипом от 130 ₴ до VIP-наборов 24 шт. (700 ₴). Скидки до -10%, бонус 15+1, безнал ФЛП/ООО, доставка по Украине.",
});

export default function Page() {
  return <CorporatePage locale="ru" path="/ru/korporativnye-podary" />;
}
