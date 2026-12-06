// SEO-слаги сторінок товарів: окремі для uk і ru (транслітерація назв наборів).
// uk живе на /podarunky/<uk-slug>, ru — на /ru/podarunky/<ru-slug>.
import type { Locale } from "./i18n";

export const PRODUCT_SLUGS: Record<Locale, Record<string, string>> = {
  uk: {
    "cheese-gran": "gran-nasolody",
    "set-twentyfour": "grand-kolektsiya-24",
    "set-sixteen": "sviato-bez-povodu",
    "set-twelve": "melodiya-kokhannya",
    "set-nine": "palitra-smakiv",
    "set-combo": "podviyna-nasoloda",
    "set-six": "pershe-pobachennya",
    "set-four": "chotyry-nastroi",
    "envelope-gift": "diakuiu-shcho-ty-ie",
    "art-bars": "mystetstvo-u-ploti",
    "wishes-bars": "vse-shcho-tobi-pobazhaiu",
    "mini-tiles": "rozmova-po-dushakh",
    "bars-fruit": "vidpochinok-pislia-roboty",
    "micro-tiles": "zakhoplennia-nedobrozhylyvtsiv",
    "flowers-six": "buket-iakyi-ne-ziviane",
    "flowers-garden": "kvitkova-symfoniia",
    "flowers-four": "kompliment-vid-sertsia",
    "flowers-trio": "nizhne-trio",
    "roses-marble": "obiimy-kokhanoho",
    "spheres-marble": "halaktyka-bazhan",
    "mediants-friends": "malenki-druzi",
    "mediants-four": "malenki-druzi-chetvirka",
  },
  ru: {
    "cheese-gran": "gran-naslazhdeniya",
    "set-twentyfour": "grand-kollektsiya-24",
    "set-sixteen": "prazdnik-bez-povoda",
    "set-twelve": "melodiya-lyubvi",
    "set-nine": "palitra-vkusov",
    "set-combo": "dvoynoe-udovolstvie",
    "set-six": "pervoe-svidanie",
    "set-four": "chetyre-nastroeniya",
    "envelope-gift": "spasibo-chto-ty-est",
    "art-bars": "iskusstvo-vo-ploti",
    "wishes-bars": "vsyo-chto-tebe-pozhelayu",
    "mini-tiles": "razgovor-po-dusham",
    "bars-fruit": "otdyh-posle-raboty",
    "micro-tiles": "voschishchenie-nedobrozhelateley",
    "flowers-six": "buket-kotoryy-ne-zavyanet",
    "flowers-garden": "tsvetochnaya-simfoniya",
    "flowers-four": "kompliment-ot-serdtsa",
    "flowers-trio": "nezhnoe-trio",
    "roses-marble": "obyatiya-lyubimogo",
    "spheres-marble": "galaktika-zhelaniy",
    "mediants-friends": "malenkie-druzya",
    "mediants-four": "malenkie-druzya-chetvyorka",
  },
};

/** Шлях сторінки товару в даній локалі */
export function productPath(productId: string, locale: Locale): string {
  const slug = PRODUCT_SLUGS[locale][productId];
  return locale === "uk" ? `/podarunky/${slug}` : `/ru/podarunky/${slug}`;
}

/** Знайти id товару за слагом */
export function productIdBySlug(slug: string, locale: Locale): string | undefined {
  return Object.entries(PRODUCT_SLUGS[locale]).find(([, s]) => s === slug)?.[0];
}
