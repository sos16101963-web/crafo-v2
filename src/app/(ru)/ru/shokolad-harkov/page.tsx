import type { Metadata } from "next";
import { GeoShokoladPage } from "@/components/site/pages/geo-shokolad-page";
import { innerMeta } from "@/lib/inner-meta";

export const metadata: Metadata = innerMeta("ru", {
  path: "/ru/shokolad-harkov",
  altPath: "/shokolad-harkiv",
  title: "Шоколад ручной работы от 130 ₴ — 100% Callebaut, доставка сегодня | Харьков и Украина",
  description:
    "Купить шоколад ручной работы в Харькове и с доставкой по Украине: 22 авторских набора конфет (до 24 шт.), сырный шоколад, плитки и букеты из 100% Callebaut. Свежая партия, открытка бесплатно!",
});

export default function Page() {
  return <GeoShokoladPage locale="ru" path="/ru/shokolad-harkov" />;
}
