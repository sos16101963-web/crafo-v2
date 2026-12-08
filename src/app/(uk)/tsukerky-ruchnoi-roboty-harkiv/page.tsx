import type { Metadata } from "next";
import { GeoTsukerkyPage } from "@/components/site/pages/geo-tsukerky-page";
import { innerMeta } from "@/lib/inner-meta";

export const metadata: Metadata = innerMeta("uk", {
  path: "/tsukerky-ruchnoi-roboty-harkiv",
  altPath: "/ru/konfety-ruchnoy-raboty-harkov",
  title: "Цукерки ручної роботи від 130 ₴ — 100% Callebaut, 22 набори (до 24 шт.) | CraftChoco",
  description:
    "Купити шоколадні цукерки ручної роботи в Харкові та Україні від 130 ₴: свіжі фруктові ганаші, сирна колекція гурме та набір 24 шт. «Гранд Колекція». Доставка день у день, листівка безкоштовно!",
});

export default function Page() {
  return <GeoTsukerkyPage locale="uk" path="/tsukerky-ruchnoi-roboty-harkiv" />;
}
