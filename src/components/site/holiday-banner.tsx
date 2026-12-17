import Image from "next/image";
import Link from "next/link";
import { Sparkles, Gift, Building2, BookOpen } from "lucide-react";
import type { Locale } from "@/lib/i18n";

export function HolidayBanner({ locale }: { locale: Locale }) {
  const uk = locale === "uk";

  const t = uk
    ? {
        kicker: "❄ Різдво та Новий рік 2027 · Свіжі святкові партії Callebaut",
        h2: "Солодкі подарунки на Різдво та Новий рік",
        sub: "Справжній бельгійський шоколад Callebaut ручної роботи для рідних, друзів, колег та керівників. Без пальмової олії та консервантів — свіжа партія під ваше замовлення.",
        giftOffer:
          "Новорічний подарунок від майстра: до кожного замовлення від 380 ₴ додаємо +3 авторські цукерки на пробу та святкову листівку безкоштовно!",
        hits: [
          {
            badge: "Флагман · Престиж",
            name: "«Гранд Колекція» (24 шт.)",
            price: "770 ₴",
            desc: "24 ювелірні цукерки ручного розпису, 8 авторських ганашів у білій панорамній коробці. Подарунок, який запам'ятають.",
            image: "/images/set-twentyfour.webp",
            alt: "Престижний набір 24 цукерок Гранд Колекція на Новий рік",
            href: "/podarunky/grand-kolektsiya-24",
          },
          {
            badge: "Гурме-хіт до вина",
            name: "«Грань насолоди» (6–12 шт.)",
            price: "від 325 ₴",
            desc: "Сирні цукерки-піраміди з шоколаду Callebaut: манго-адигейський, малина з блакитною пліснявою, ананас із сиром «101 ніч».",
            image: "/images/cheese-gran-hero.webp",
            alt: "Сирна колекція цукерок Грань насолоди на Новий рік",
            href: "/podarunky/hran-nasolody",
          },
          {
            badge: "Вибір для рідних",
            name: "«Палітра смаків» (9 шт.)",
            price: "295 ₴",
            desc: "3 гастрономічні дуети: сир-журавлина, м'ята-смородина та кава-малина у білій подарунковій коробці з віконцем.",
            image: "/images/shokolad-ruchnoy-raboty-harkov-master-aleksandr-nabor-9-konfet.webp",
            alt: "Шоколадний набір Палітра смаків 9 цукерок подарунок на свята",
            href: "/podarunky/palitra-smakiv",
          },
        ],
        btnCatalog: "Обрати подарунок у каталозі",
        btnCorp: "Для компаній та офісів (-10%)",
        guideLink: "Читати гід: подарунки на Різдво та Новий рік 2027 →",
        guideHref: "/blog/podarunky-na-rizdvo-ta-novyi-rik-2027-shokolad",
        corpHref: "/korporatyvni-podary",
        deliveryBadge: "🚀 Харків — кур'єром сьогодні · Україна — Нова Пошта (1–2 дні) у захисній упаковці",
      }
    : {
        kicker: "❄ Рождество и Новый год 2027 · Свежие праздничные партии Callebaut",
        h2: "Сладкие подарки на Рождество и Новый год",
        sub: "Настоящий бельгийский шоколад Callebaut ручной работы для близких, друзей, коллег и руководителей. Без пальмового масла и консервантов — свежая партия под ваш заказ.",
        giftOffer:
          "Новогодний подарок от мастера: к каждому заказу от 380 ₴ добавляем +3 авторские конфеты на пробу и праздничную открытку бесплатно!",
        hits: [
          {
            badge: "Флагман · Престиж",
            name: "«Гранд Коллекция» (24 шт.)",
            price: "770 ₴",
            desc: "24 ювелирные конфеты ручной росписи, 8 авторских ганашей в белой панорамной коробке. Подарок, который запомнят.",
            image: "/images/set-twentyfour.webp",
            alt: "Престижный набор 24 конфет Гранд Коллекция на Новый год",
            href: "/ru/podarunky/grand-kollektsiya-24",
          },
          {
            badge: "Гурмэ-хит к вину",
            name: "«Грань наслаждения» (6–12 шт.)",
            price: "от 325 ₴",
            desc: "Сырные конфеты-пирамиды из шоколада Callebaut: манго-адыгейский, малина с голубой плесенью, ананас с сыром «101 ночь».",
            image: "/images/cheese-gran-hero.webp",
            alt: "Сырная коллекция конфет Грань наслаждения на Новый год",
            href: "/ru/podarunky/gran-naslazhdeniya",
          },
          {
            badge: "Выбор для близких",
            name: "«Палитра вкусов» (9 шт.)",
            price: "295 ₴",
            desc: "3 гастрономических дуэта: сыр-клюква, мята-смородина и кофе-малина в белой подарочной коробке с окном.",
            image: "/images/shokolad-ruchnoy-raboty-harkov-master-aleksandr-nabor-9-konfet.webp",
            alt: "Шоколадный набор Палитра вкусов 9 конфет в подарок на праздники",
            href: "/ru/podarunky/palitra-vkusov",
          },
        ],
        btnCatalog: "Выбрать подарок в каталоге",
        btnCorp: "Для компаний и офисов (-10%)",
        guideLink: "Читать гид: подарки на Рождество и Новый год 2027 →",
        guideHref: "/ru/blog/podarki-na-rozhdestvo-i-novyy-god-2027-shokolad",
        corpHref: "/ru/korporativnye-podary",
        deliveryBadge: "🚀 Харьков — курьером сегодня · Украина — Новая Почта (1–2 дня) в защитной упаковке",
      };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-choco-950 via-[#1f1208] to-choco-950 py-16 text-cream sm:py-20">
      {/* Световые праздничные софиты */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[700px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(214,177,105,0.22)_0%,transparent_70%)] blur-2xl" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-500/15 px-4 py-1.5 text-xs font-bold tracking-wider text-gold-300 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.25)]">
            <Sparkles className="h-3.5 w-3.5 text-gold-400" />
            {t.kicker}
          </p>
          <h2 className="mt-4 font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
            {t.h2}
          </h2>
          <p className="mt-3.5 text-base leading-relaxed text-cream/80 sm:text-lg">
            {t.sub}
          </p>
          <div className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl border border-gold-400/60 bg-gold-500/20 px-5 py-3 text-sm font-bold leading-snug text-gold-200 shadow-lg backdrop-blur-sm sm:text-base">
            <Gift className="h-5 w-5 shrink-0 text-gold-300" aria-hidden="true" />
            <span>{t.giftOffer}</span>
          </div>
        </div>

        {/* 3 карточки сезонных хитов */}
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {t.hits.map((hit) => (
            <div
              key={hit.name}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-gold-500/35 bg-white/[0.04] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.18),0_12px_32px_rgba(0,0,0,0.5)] backdrop-blur-md transition-all duration-300 hover:-translate-y-1.5 hover:border-gold-400/70 hover:bg-white/[0.07]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-choco-900/60">
                <Image
                  src={hit.image}
                  alt={hit.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-choco-950/85 px-3 py-1 text-[11px] font-bold text-gold-300 shadow-sm backdrop-blur">
                  {hit.badge}
                </span>
              </div>

              <div className="mt-4 flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-cream">
                      {hit.name}
                    </h3>
                    <span className="font-display text-lg font-bold text-gold-300">
                      {hit.price}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-cream/70">
                    {hit.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-white/10">
                  <Link
                    href={hit.href}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-gold-400/40 bg-gold-500/15 py-2 text-xs font-bold text-gold-200 transition-colors hover:bg-gold-500 hover:text-choco-950"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    {uk ? "Замовити цей набір" : "Заказать этот набор"}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Главные кнопки и переход к корпоративным подаркам */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <a
            href="#catalog"
            className="btn-gold-luxe inline-flex h-12 items-center justify-center gap-2 rounded-full px-8 text-sm font-bold shadow-lg"
          >
            <Gift className="h-4 w-4" />
            {t.btnCatalog}
          </a>
          <Link
            href={t.corpHref}
            className="btn-choco-luxe inline-flex h-12 items-center justify-center gap-2 rounded-full px-8 text-sm font-bold shadow-lg"
          >
            <Building2 className="h-4 w-4 text-gold-400" />
            {t.btnCorp}
          </Link>
        </div>

        {/* Ссылка на статью блога и бейдж доставки */}
        <div className="mt-6 flex flex-col items-center justify-center gap-2.5 text-center">
          <Link
            href={t.guideHref}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-300 underline underline-offset-4 transition-colors hover:text-gold-200"
          >
            <BookOpen className="h-4 w-4" />
            {t.guideLink}
          </Link>
          <p className="text-xs text-cream/60">
            {t.deliveryBadge}
          </p>
        </div>
      </div>
    </section>
  );
}
