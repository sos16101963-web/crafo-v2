import type { Metadata } from "next";
import { GeoShokoladPage } from "@/components/site/pages/geo-shokolad-page";
import { innerMeta } from "@/lib/inner-meta";

export const metadata: Metadata = innerMeta("uk", {
  path: "/shokolad-harkiv",
  altPath: "/ru/shokolad-harkov",
  title: "Шоколад ручної роботи від 130 ₴ — 100% Callebaut, доставка сьогодні | Харків і Україна",
  description:
    "Купити шоколад ручної роботи в Харкові та з доставкою по Україні: 22 авторські набори цукерок (до 24 шт.), сирний шоколад, плитки та букети з 100% Callebaut. Свіжа партія, листівка безкоштовно!",
});

export default function Page() {
  return <GeoShokoladPage locale="uk" path="/shokolad-harkiv" />;
}
