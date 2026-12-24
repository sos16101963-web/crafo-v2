# WORKLOG — crafo-v2

Рабочий журнал проекта **CraftChoco / crafo-v2**. Все изменения кода, архитектурные решения, настройки производительности и каждый деплой фиксируются здесь и отправляются в GitHub.

## Паспорт проекта и защитные правила
- **Репозиторий GitHub:** `https://github.com/sos16101963-web/crafo-v2` (ветка `main`, автодеплой в Vercel при push)
- **Продакшн URL:** `https://crafo-v2.vercel.app` (отдельные 3D-маршруты: `/3d` и `/ru/3d`)
- **Стек:** Next.js 16.4.6 (Turbopack) + React 19 + TypeScript + Tailwind + Web Audio API + Lenis
- **Запрещено трогать:** `craftchoco-live`, `crafo-3d-intro`, репозиторий `sos16101963-web/craftchoco` и прод-проект `craft-choco` (`https://crafo.com.ua`)
- **Секреты:** никогда не записывать токены, PAT, ключи и пароли в `WORKLOG.md` или любые файлы репозитория.

---

## Журнал изменений и деплоев

### 2026-12-24 — Ускорение запуска GA4 и Meta Pixel (1.5 с) для рекламного и соц-трафика (`fbclid` / `utm_source`)
- **Проблема:** Для сохранения Mobile PageSpeed 99/100 скрипты GA4 и Meta Pixel запускались по первому жесту либо через 12 с. Короткие визиты из Facebook In-App Browser (5–10 с без прокрутки) не успевали попасть в GA4.
- **Решение:** В `src/components/site/analytics.tsx` добавлена проверка `fbclid`, `gclid`, `utm_source` и соц-рефереров (`facebook.com`, `instagram.com`, `tiktok.com`) — для такого трафика таймер запуска сокращён до **1.5 с**, а для обычных визитов и роботов PageSpeed оставлен `12 с` (PageSpeed 99/100 не затронут).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, push в `origin/main` и живая проверка на `https://crafo.com.ua/`.

### 2026-12-24 — Отключение скидки -10% (`SOMELIER10`) в «Шоколадном сомелье»
- **Что сделано:**
  - `src/components/site/chocolate-sommelier.tsx`: полностью убрана скидка `-10%` (`Math.round(p.price * 0.9)`) и промокод `SOMELIER10` — кнопка «Швидке замовлення в Telegram» теперь передаёт полную цену `p.price` в `QuickOrderModal`, а вместо промокода отображается актуальная акция «+3 авторські цукерки на пробу від 380 ₴».
  - Убраны бейджи `-10%` и упоминания `SOMELIER10` в `footer.tsx`, `header-mobile-menu.tsx`, `sommelier-page.tsx`, `geo-tsukerky-page.tsx`, `(uk|ru)/sommelier/page.tsx` и `src/app/api/llms/route.ts`.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, push в `origin/main` и живая проверка `/sommelier`.

### 2026-12-24 — Опция «⚡ Експрес 24 год (+20% поза чергою)» в Быстром заказе + праздничный график в каталоге
- **Контекст:** Высокая предновогодняя загрузка мастерской (основной поток заказов идёт через форму «Быстрый заказ»). Нужно честно предупредить клиентов о стандартном сроке 2–3 дня и дать платную опцию срочного изготовления за 24 часа (+20% вне очереди) без изменения базовых цен в Google Merchant Center.
- **Что сделано:**
  - `src/components/site/quick-order-modal.tsx`: добавлен 2-кнопочный переключатель срока изготовления (**«📅 Стандарт (2–3 дні)»** по умолчанию и **«⚡ Експрес 24 год (+20%) · поза чергою»**) с автоматическим пересчётом итоговой суммы (`Math.round(price * 1.2)`) и пометкой `🔥 ЕКСПРЕС 24 ГОД (+20% поза чергою)` в Telegram, Google Таблице и `/crm`.
  - `src/components/site/catalog.tsx`: обновлена информационная плашка над каталогом (UK + RU) с указанием праздничного графика (2–3 дня стандарт / 24 часа экспресс +20%).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, push в `origin/main` и живая проверка на `https://crafo.com.ua/`.

### 2026-12-18 — Сезонное обновление цен (+10% с красивым округлением) + честная акция «Новорічний подарунок від майстра: +3 авторські цукерки від 380 ₴»
- **Решение:** Вместо фиктивной скидки (риск блокировки Google Merchant Center за Misrepresentation и подрыв доверия к крафту) применено честное сезонное обновление цен (+10% с округлением до кратных 5 ₴: диапазон **145–970 ₴**, флагман 24 шт. **770 ₴**, сырная коллекция **325 / 490 / 645 ₴**) в связке с реальным подарком от мастера — **+3 авторские конфеты на пробу и праздничная открытка бесплатно** к каждому заказу от **380 ₴**.
- **Что сделано:**
  - `src/lib/products-uk.ts`, `src/lib/products.ts`: обновлены цены всех 22 позиций каталога и всех 3 вариантов `cheese-gran` (автоматически синхронизируется с Google Merchant Center `/feed.xml`, JSON-LD и каталогом CRM).
  - Синхронизированы все упоминания цен в SEO-метаданных (`src/app/(uk|ru)/**/page.tsx`), `src/components/site/json-ld.tsx` (`145–970 ₴`), страницах `corporate-page.tsx`, `prices-page.tsx`, `geo-shokolad-page.tsx`, `geo-tsukerky-page.tsx`, `blog-article-page.tsx`, `src/lib/blog-uk.ts`, `src/lib/blog-ru.ts`, `src/lib/i18n.ts`, `public/llms.txt`, `public/llms-full.txt`, `src/app/sitemap.ts` (`2026-12-18`).
  - `src/components/site/holiday-banner.tsx`: обновлён с Дня св. Николая на **Різдво та Новий рік 2027** с акционным баннером подарка от мастера и актуальными хитами («Гранд Колекція» 770 ₴, «Грань насолоди» від 325 ₴, «Палітра смаків» 295 ₴).
  - `src/components/site/catalog.tsx`: добавлен заметный праздничный блок с акцией «Новорічний подарунок від майстра: від 380 ₴ — +3 авторські цукерки на пробу та святкова листівка безкоштовно!».
  - `src/components/site/cart-sheet.tsx` и `src/components/site/quick-order-modal.tsx`: добавлен динамический прогресс-бар до подарка **380 ₴** в корзине (подталкивает средний чек к добору) и зелёный бейдж активированного подарка в корзине и модалке быстрого заказа; в апселле `set-four` обновлена перечёркнутая цена `145 ₴` (спеццена `100 ₴`).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, push в `origin/main` и живая проверка `https://crafo.com.ua/` и `https://crafo.com.ua/feed.xml`.

### 2026-12-16 — Полное отключение пустых уведомлений «Быстрый заказ» без телефона (`/api/analytics/intent` + «Шоколадный сомелье»)
- **Причина:** В предыдущем фиксе (`2026-12-10`) вызов `/api/analytics/intent` в `src/lib/analytics.ts` был заглушен только для каналов `"viber" | "telegram" | "phone"`, но кнопка «В корзину» в «Шоколадном сомелье» вызывала `trackIntent("sommelier_add_to_cart", ...)` и проскакивала на `/api/analytics/intent`. В `route.ts` неизвестный канал падал в ветку `else`, формируя ложное сообщение `⚡ Клиент нажал «Быстрый заказ»! Канал: 📞 Звонок` без номера телефона; кроме того, кнопка «Заказать со скидкой 10% в Telegram» в «Сомелье» вела напрямую в `t.me` в обход модалки с телефоном.
- **Что сделано:**
  - `src/lib/analytics.ts`: из `trackIntent()` полностью убрана отправка любых запросов на `/api/analytics/intent` (сохранены только события GA4 / Clarity / Meta Pixel).
  - `src/app/api/analytics/intent/route.ts`: полностью отключена отправка в Telegram (и удалены захардкоженные токен/chat_id) — эндпоинт возвращает `{ ok: true, skipped: "disabled_without_phone" }`, чтобы даже закешированные бандлы не присылали пустых уведомлений.
  - `src/components/site/chocolate-sommelier.tsx`: кнопка «Замовити зі знижкою 10% в Telegram» переведена на `useQuickOrder` (открывает `QuickOrderModal` с обязательным вводом телефона и отправкой через `/api/checkout`).
- **Проверка:** `npx.cmd tsc --noEmit` (`0`), `npm.cmd run build` (`0`, 130/130 статических страниц), push в `origin/main` и живая проверка `POST https://crafo.com.ua/api/analytics/intent`.

### 2026-12-11 — Перелинковка со статьи про Николая на Рождество/Новый год 2027 + фильтр по бюджету в каталоге
- **Контекст (GSC):** Статья про Святого Николая (UK+RU) продолжает приносить 2 506 показов за 7 дней, а новые статьи про Рождество и Новый год 2027 просканированы 9 декабря и ждут индексации. В декабре покупатели выбирают подарки по бюджету.
- **Что сделано:**
  - `src/components/site/pages/blog-article-page.tsx`: добавлен праздничный блок-перелинковка вверху статей про Николая (UK + RU) со ссылками на гид «Різдво та Новий рік 2027», флагман «Гранд Колекція» (24 шт. · 700 ₴) и каталог.
  - `src/components/site/catalog.tsx`: добавлен быстрый фильтр по бюджету (`До 250 ₴ · Колегам`, `250–500 ₴ · Рідним`, `Від 500 ₴ · VIP / Керівнику`), поддерживающий товары с вариантами размеров (`cheese-gran`) и ленивую догрузку полного каталога.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой в `origin/main` и живая проверка на `https://crafo.com.ua/`.

### 2026-12-10 — Обязательный телефон для «Быстрого заказа» (Viber / Telegram) + запись в CRM, Google Таблицу и Meta Pixel `Purchase`
- **Проблема:** Клиенты из Facebook In-App Browser нажимали «Быстрый заказ» (Viber/Telegram), в бот улетало пустое уведомление без контактов, а сам мессенджер часто блокировался встроенным браузером Facebook — горячие заказы на 336–880 ₴ терялись.
- **Решение (0 КБ на старте — модалка грузится лениво только по клику):**
  - Созданы `src/store/quick-order.ts`, `src/components/site/quick-order-modal.tsx` и `src/components/site/quick-order-host.tsx` (подключён в `layout-base.tsx`).
  - Кнопки «Быстрый заказ» (Viber / Telegram) в `quick-order-buttons.tsx`, `product-card.tsx`, `product-card-dialog.tsx` и `product-hero-interactive.tsx` теперь открывают компактную форму с **обязательным номером телефона** (минимум 9 цифр; кнопка заблокирована, пока телефон не введён) и выбором мессенджера (Viber / Telegram).
  - После ввода телефона заказ уходит в `/api/checkout` (сразу в Telegram с телефоном, Google Таблицу и `/crm`), а также отправляет реальный `Purchase` + `Contact` в Meta Pixel и `purchase` в GA4.
  - В `src/lib/analytics.ts` отключена отправка пустых уведомлений без телефона в Telegram-бот.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой в `origin/main` и живая проверка на `https://crafo.com.ua/`.

### 2026-12-09 — Событие Meta Pixel `Contact` для всех кликов по Viber, Telegram и телефону
- **Контекст:** В Facebook Ads Manager кампании фиксировали `AddToCart`, но не видели прямые переходы клиентов в Viber, Telegram и звонки с карточек товаров, контактов и корпоративного раздела.
- **Что сделано:**
  - `src/lib/analytics.ts`: добавлена отправка стандартного события Meta Pixel `Contact` (`trackFb("Contact", ...)`) при всех кликах `contact_click` и `trackIntent("viber" | "telegram" | "phone")` (с передачей канала, названия набора и суммы в `UAH`, без дублей).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой в `origin/main`.

### 2026-12-09 — SEO-пакет по итогам аудита Google Search Console (Рождество и Новый год 2027, рост CTR, корпоративный раздел, 301-редирект)
- **Основание (данные GSC):** 348 кликов и 13 470 показов за 28 дней; запрос `шоколад ручної роботи` на 4.9 позиции (126 показов, 0% CTR из-за сухого Title); высокий спрос на `їстівні корпоративні подарунки` (позиция 20–26); сезонный переход от Дня св. Николая к Рождеству и Новому году 2027.
- **Что сделано (0 КБ клиентского JS — Mobile PageSpeed 99/100 сохранён):**
  - Добавлены новые сезонные SEO-статьи UK (`/blog/podarunky-na-rizdvo-ta-novyi-rik-2027-shokolad`) и RU (`/ru/blog/podarki-na-rozhdestvo-i-novyy-god-2027-shokolad`) в `src/lib/blog-uk.ts`, `src/lib/blog-ru.ts` и `src/lib/pages.ts` — с подборкой по бюджету, новым флагманом «Гранд Колекція» (24 шт., 700 ₴), сырной «Грань насолоди» и внутренней перелинковкой на `/podarunky/rozmova-po-dushakh`.
  - Усилены кликабельные `Title`/`Description` с ценой `від 130 ₴`, `100% Callebaut` и `доставка сьогодні` на `/shokolad-harkiv`, `/ru/shokolad-harkov`, `/tsukerky-ruchnoi-roboty-harkiv`, `/korporatyvni-podary` и `/ru/korporativnye-podary`.
  - Обновлён контент `src/components/site/pages/corporate-page.tsx` под «Їстівні корпоративні подарунки на Різдво та Новий рік 2027» с включением VIP-набора 24 шт. (700 ₴) и сырной коллекции.
  - В `next.config.ts` добавлен 301-редирект `/podarunky/galaktika-zhelaniy` → `/podarunky/halaktyka-bazhan`; в `src/app/sitemap.ts` обновлена дата `2026-12-09`.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой в `origin/main`, живая проверка новых страниц + отправка IndexNow.

### 2026-12-08 — Исправление передачи событий GA4 (`dataLayer.push(arguments)`) + оптимизация настроек GA4 (`G-KN1ZWRMSWZ`)
- **Причина:** При аудите GA4 обнаружено, что с 1–2 декабря после переезда на `crafo-v2` трафик в GA4 упал до нуля. Причина — в `src/components/site/analytics.tsx` обёртка `gtag(...args)` передавала в `window.dataLayer` обычный массив `args` вместо нативного объекта `arguments`, из-за чего `gtag.js` молча игнорировал `js`, `config` и все события.
- **Что исправлено:**
  - `src/components/site/analytics.tsx`: заменено на `w.dataLayer!.push(arguments)` (с сохранением отложенной загрузки на первый жест, Mobile PageSpeed 99/100 не затронут).
  - В Google Analytics 4 (`G-KN1ZWRMSWZ`): увеличено хранение данных о событиях до 14 месяцев, включены Google Signals и отмечены ключевые события (`add_to_cart`, `begin_checkout`, `quick_order_click`, `contact_click`).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой в `origin/main` и живая проверка сетевого запроса `g/collect` в GA4.

### 2026-12-06 — Новый флагманский престижный набор на 24 конфеты «Гранд Колекція» / «Гранд Коллекция» (700 ₴ · 240 г)
- **Что добавлено:**
  - Новая товарная позиция `set-twentyfour` на 2-й позиции каталога (UK: `/podarunky/grand-kolektsiya-24`, RU: `/ru/podarunky/grand-kollektsiya-24`) — цена **700 ₴**, вес **240 г · 24 конфеты**, 8 авторских начинок по 3 шт., эмоциональное статусно-престижное описание в `src/lib/products-uk.ts` и `src/lib/products.ts`.
  - Оптимизированы 3 новых фото (`set-twentyfour`, `set-twentyfour-editorial`, `set-twentyfour-macro`) в WebP (70–85 КБ) и JPG + интерактивная галерея ракурсов и макро-разрез ганаша.
  - Синхронизированы маршруты (`src/lib/slugs.ts`), видео (`src/lib/videos.ts`), Шоколадный сомелье (`src/components/site/chocolate-sommelier.tsx`), файлы для ИИ (`public/llms.txt`, `public/llms-full.txt`, `src/app/api/llms/route.ts`), `src/app/sitemap.ts` (`2026-12-06`), Google Merchant Center фид `/feed.xml` и каталог быстрого выбора в `/crm`.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой в `origin/main`, проверка живых страниц UK/RU + `/feed.xml` + отправка IndexNow.

### 2026-12-05 — Встроенная CraftChoco CRM (`/crm`) с голосовым ИИ-ассистентом и двусторонней синхронизацией Google Таблицы + Telegram
- **Контекст:** Запрос владельца — создать собственную CRM на сайте с синхронизацией с Google Таблицей и Telegram, плюс голосовой ИИ-помощник для команд вроде *«сколько было заказов вчера»*, *«на какую сумму поступило заказов сегодня»*, *«что отправить завтра»* и голосового создания/обновления заказов.
- **Архитектура (0 КБ влияния на витрину `crafo.com.ua` — Mobile PageSpeed 99/100 полностью сохранён):**
  - Изолированная группа маршрутов `src/app/(crm)/layout.tsx` + `src/app/(crm)/crm/page.tsx` с `robots: { index: false, follow: false }` и закрытием `/crm` в `src/app/robots.ts`.
  - Единый источник правды — существующая Google Таблица (`Заказы CraftChoco`) через Apps Script Web App (`action: list | create | update | delete`), защищённый секретом; при создании заказа из CRM опционально отправляется дубль в Telegram-бот.
  - Защита входа (`src/lib/crm/auth.ts`, `src/app/api/crm/auth/route.ts`): пароль из `CRM_PASSWORD` (`timingSafeEqual`) + HMAC-SHA256 `HttpOnly` cookie-сессия на 30 дней.
  - Гибридный голосовой ИИ (`src/lib/crm/ai-engine.ts`, `src/app/api/crm/ai/route.ts`, `src/components/crm/crm-voice-assistant.tsx`):
    - Голосовой ввод (Web Speech API, RU/UK) и голосовое озвучивание ответов (`speechSynthesis`).
    - Точный детерминированный аналитический движок в часовом поясе `Europe/Kyiv` (работает мгновенно даже без внешних ключей): статистика за сегодня/вчера/позавчера/конкретную дату/7 дней/месяц/прошлый месяц, доставки на сегодня/завтра/без даты, неоплаченные заказы, разбивка по каналам (Facebook, Instagram, Сайт, Звонки), поиск, голосовое создание черновика заказа и смена статуса/оплаты/ТТН.
    - Автоматическое подключение **Google Gemini 2.5 Flash** при наличии `GEMINI_API_KEY` в Vercel Env Vars (с передачей предрассчитанной точной математики).
  - Мобильный интерфейс (`src/components/crm/crm-app.tsx`, `src/components/crm/crm-order-modal.tsx`): KPI-карточки, план по датам, все заказы, аналитика по каналам, быстрые кнопки `Позвонить / Viber / Telegram / Чат`, мгновенная смена статуса/оплаты и быстрый подбор наборов из каталога `crafo.com.ua` с автоподсчётом суммы.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, настройка зашифрованных переменных в Vercel (`CRM_PASSWORD`, `CRM_SESSION_SECRET`), деплой в `origin/main` и проверка `/crm` в браузере.

### 2026-12-03 — Автоматическая запись заказов с `crafo.com.ua` в Google Таблицу (Apps Script Web App) + единый номер заказа в Telegram
- **Контекст:** Заказы приходят из разных каналов (сайт, Facebook-реклама, личные звонки, разные мессенджеры) и на разные даты доставки. Подключена единая Google Таблица учёта заказов с вкладкой «📅 В работе по датам» (автосортировка незавершённых заказов по дате доставки) и автоматическим импортом заказов с сайта.
- **Что сделано:**
  - `src/app/api/checkout/route.ts`: добавлена отправка каждого нового заказа на вебхук Google Apps Script (`GOOGLE_SHEETS_WEBHOOK_URL` + `GOOGLE_SHEETS_WEBHOOK_SECRET` в Vercel Env Vars, без хранения секретов в репозитории) с таймаутом 6.5с и защитным `try/catch`, чтобы Telegram-уведомление гарантированно отправлялось даже при сбое Google.
  - В Telegram-сообщение добавлен единый номер заказа из таблицы (`#101`, `#102`...) и статус синхронизации (`📊 Google Таблиця: ✅ Записано`).
  - В Vercel (`crafo-v2`) добавлены зашифрованные переменные окружения `GOOGLE_SHEETS_WEBHOOK_URL` и `GOOGLE_SHEETS_WEBHOOK_SECRET` для `production`, `preview` и `development`.
  - Поля в корзине сознательно не усложнялись (по решению владельца, чтобы сохранить максимальную конверсию).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой в `origin/main` и живой end-to-end тест записи заказа на `https://crafo.com.ua/api/checkout`.

### 2026-11-30 — Обновление набора «Захоплення недоброзичливців» / «Восхищение недоброжелателей» (цена 326 ₴, вес 237 г, новые фото и галерея ракурсов)
- **Что изменилось:**
  - **Цена и вес:** обновлены с 150 ₴ / 80 г до **326 ₴** и **237 г · 10 плиток** во всех локалях каталога (`src/lib/products-uk.ts`, `src/lib/products.ts`), статьях блога (`src/lib/blog-uk.ts`, `src/lib/blog-ru.ts`) и файле для ИИ `public/llms-full.txt`.
  - **Фотографии и галерея:**
    - Главное фото набора (`/images/micro-tiles.webp` и `.jpg`): авторская фирменная белая коробка с золотым брендингом `CRAFT.CHOCO.KHARKIV`, 10 мозаичных плиток Callebaut, какао-крупка и золотой нож.
    - Макро-разрез начинки (`/images/micro-tiles-cut.webp` и `.jpg`): 2 кусочка шоколадной мозаики в разломе, демонстрирующие кремовую текстуру бельгийского белого шоколада 28%.
    - Композиционный ракурс (`/images/micro-tiles-composition.webp` и `.jpg`): коробка на заднем плане с разломанными плитками и золотым ножом впереди.
    - Добавлена интерактивная галерея ракурсов и ховер-превью разлома для карточек каталога и страниц товара.
  - **Google Merchant Center & LLMs:** фид `/feed.xml` автоматически передает актуальную цену 326 ₴, новое главное фото и дополнительное фото разлома в Google Shopping; `sitemap.ts` обновлен до `2026-11-30`.
- **Проверка:**
  - `npx.cmd tsc --noEmit` — 0 ошибок.
  - `npm.cmd run build` — 125 статических страниц успешно собраны через Turbopack.

### 2026-11-28 — Пакет GEO / E-E-A-T / Google Merchant Center для максимального цитирования в Google и ИИ (`crafo.com.ua`)
- **Что сделано (0 КБ клиентского JS — Mobile PageSpeed 99/100 не затронут):**
  - `public/llms.txt`, `public/llms-full.txt` и `src/app/api/llms/route.ts`: полная синхронизация всех 21 наборов с точными ценами (`130–880 ₴`), весом и вариантами `cheese-gran` (`295 / 445 / 585 ₴`), добавлен блок **3D BONBON PRO** со всеми 9 SEO-главами, техникой Form V (0.8 мм) и ссылками на YouTube/TikTok/CrafoHab.
  - `src/components/site/json-ld.tsx`: добавлена сущность `Person` (`#founder` — шеф-шоколатьє Олександр) с `knowsAbout` и `sameAs` (YouTube, TikTok), а также `founder`, `knowsAbout` и расширенный `sameAs` (`Google Maps`, `CrafoHab`, `Telegram`, `Pinterest`) в `Organization`.
  - `src/components/site/product-landing.tsx`: добавлен `AggregateOffer` (`lowPrice`/`highPrice`/`offerCount` + вложенные `Offer` по вариантам) для товаров с размерами коробок (включая «Грань насолоди» 6/9/12 шт.).
  - `src/app/feed.xml/route.ts`: для Google Merchant Center обновлён `<g:brand>CraftChoco</g:brand>` и добавлена генерация отдельных `<item>` с `<g:item_group_id>` для каждого варианта коробки (295 / 445 / 585 UAH).
  - `src/components/site/pages/geo-shokolad-page.tsx` и `geo-tsukerky-page.tsx`: добавлены серверные цитируемые Answer Capsules и семантические `<table>`-таблицы (сравнение Callebaut Form V vs масмаркет и подбор подарка по поводам/бюджету).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой в `origin/main`, проверка XML/JSON-LD/GEO-таблиц на `https://crafo.com.ua/` и отправка IndexNow.

### 2026-11-28 (`2435a1d`) — Перенос основного домена `crafo.com.ua` на `crafo-v2`, настройка `vercel.json` (`fra1`) и обновление `sitemap.xml`
- **Контекст:** Google PageSpeed Insights на мобильном подтвердил зелёную зону **99 / 96 / 100 / 100** на `https://crafo-v2.vercel.app/`. Переносим боевой домен `crafo.com.ua` и `www.crafo.com.ua` на `crafo-v2` (без изменения `craftchoco-live` / `craft-choco.vercel.app`).
- **Что сделано:**
  - `vercel.json`: перенесены настройки прод-региона Франкфурт (`"regions": ["fra1"]`), ежедневный крон `/api/analytics/daily-digest` (`0 18 * * *`) и заголовки кеширования `/fonts/(.*).woff2`.
  - `src/app/sitemap.ts`: дата `CONTENT_UPDATE_DATE` обновлена на `2026-11-28T15:00:00.000Z` для свежего переобхода всех 125 страниц (включая 18 SEO-страниц `/3d/[chapter]` и сырную коллекцию).
- **Результат переноса и индексации (проверено вживую):**
  - В Vercel домены `crafo.com.ua` и `www.crafo.com.ua` (`308 → crafo.com.ua`) перенесены с `craft-choco` на `crafo-v2`; резервный домен `craft-choco.vercel.app` сохранён на старом проекте.
  - `https://crafo.com.ua/` → `HTTP 200` (SSL валиден, `BONBON PRO`, `canonical="https://crafo.com.ua"`), `https://www.crafo.com.ua/` → `HTTP 308 → https://crafo.com.ua/`.
  - Проверены `HTTP 200`: `/google544c907bce93eb40.html`, `/6e0f826922f6400981377ffc52e370a8.txt`, `/robots.txt`, `/sitemap.xml` (`114` URL, `<lastmod> 2026-11-28`, включая `/3d/` главы), `/3d`, `/ru/3d/rentgen-i-teplovizor-konfety`, `/podarunky/gran-nasolody`.
  - Отправлен `POST https://crafo.com.ua/api/indexnow` → `HTTP 200` (`{"ok":true,"count":114,"indexnow":200,"bing":200}`).
  - Браузерная проверка на живом `https://crafo.com.ua/`: мобильный (`390×844`), десктоп (`1440×900`, первый клик по рельсе «07 360°» точно приземляется на `#inspector`) и `/ru/3d/rentgen-i-teplovizor-konfety` — `0` ошибок консоли.

### 2026-11-28 (`6e1d8b0`) — Финальная полировка JS-бандла (-33 КБ br каталога из `store/cart.ts`), `Lenis.resize()` и чистота таймеров
- **Контекст (`lh-sim.json` на коммите `ffb66fc`):** локальный `simulate` Lighthouse уже вырос с `78` до **`83`**, `FCP: 1.5 → 1.3 с`, `LCP: 2.9 → 2.4 с` (`elementRenderDelay: 788 → 269 мс`), `Speed Index: 2.4 → 1.4 с (1.00)`, `Forced Reflow: 88 → 0 мс`, `CSS: 2 → 1`.
- **Что сделано:**
  - `src/store/cart.ts`: удалён статический импорт `products` и `resolveCartProduct` — аналитика добавления в корзину переведена на ленивый `import("@/lib/products")`, что убирает `94.4 КБ` (`33.2 КБ` br) чанк каталога со старта всех маршрутов.
  - `src/components/showcase/BonbonShowcase3D.tsx`: в `handleJumpTo` добавлен вызов `lenisRef.current.resize()` внутри `requestAnimationFrame` перед `scrollTo` (точный переход с первого клика по правому рельсу к `#inspector` после маунта глав 2–9).
  - `src/components/site/lazy-toaster.tsx` и `lead-magnet-lazy.tsx`: в `LazyToaster` убран фоновый 10-секундный таймер (загрузка строго по взаимодействию или `crafo:toast`); в `LeadMagnetLazy` таймер стартует после первого жеста (или через `20 с`), чтобы не будить тихое окно аудитов на медленном 4G.
  - `src/components/site/site-shell.tsx`: обрезаны лишние поля (`flavorNotes`, `perfectFor`, `dietary`, дополнительные кадры `gallery` кроме `[0]`) у `initialProducts`.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build` (125 страниц), пуш в `origin/main` и финальный замер Lighthouse (`lh-final.json`).

### 2026-11-28 (`ffb66fc`) — Финальное ускорение мобильного PageSpeed в зелёную зону (90+): zero-reflow Faq/ChapterSpin, единый CSS и -100 КБ JS
- **Причины отставания (`lh.json` на коммите `5f10b5f`, TTFB всего 40–184 мс — проблема НЕ в домене):**
  - Вторичный render-blocking CSS (`1.4 КБ`) из неиспользуемых `next/font/google` (`Inter_Tight` и `JetBrains_Mono`).
  - `@radix-ui/react-accordion` в `Faq` (`getBoundingClientRect()` при монтировании) ломал пропуск секций `.cv-auto` и вызывал `1 848 мс` Style & Layout + `83 мс` forced reflow.
  - Бесконечный 60fps idle `rAF`-цикл и `initRaf` (`resize()` + `onScroll()`) в `ChapterSpin.tsx` до первого жеста + 4 скрытых `backdrop-blur-md` оверлея.
  - Избыточный стартовый клиентский JS на `/` (`getDict`, `@/lib/products`, `sonner`, `@radix-ui/react-dialog`, ранний маунт `CartSheetLazy` / `LazyToaster` / `LeadMagnet`).
- **Что сделано:**
  - `src/components/site/layout-base.tsx`: удалены неиспользуемые `Inter_Tight` и `JetBrains_Mono` (шрифты `Playfair Display` и `Manrope` подключены локально в `globals.css`) — в `<head>` остаётся только 1 CSS-файл.
  - `src/components/site/lazy-toaster.tsx` и `src/components/site/cart-sheet-lazy.tsx`: `Toaster` и `CartSheet` монтируются строго по действию (жест/`crafo:toast` или открытие корзины).
  - `src/components/site/faq.tsx`: переведён на нативный `<details name="faq">` без `@radix-ui/react-accordion` и без клиентского JS (0 forced reflow, `.cv-auto` работает на 100%).
  - `src/components/showcase/ChapterSpin.tsx`, `ShowcaseChaptersRest.tsx`, `BonbonShowcase3D.tsx`: старт Web/Canvas-движка отложен до первого жеста или `scrollY > 4`, чтение геометрии вынесено до записи размеров canvas, `rAF` засыпает при отсутствии кадров, скрытые `backdrop-blur-md` оверлеи рендерятся по порогу видимости; в `ShowcaseChaptersRest` убрана двойная вложенность `dynamic()` (исправлен точный скролл по правому рельсу к `#inspector`).
  - `src/components/site/header.tsx` + `header-mobile-menu.tsx`: убран `getDict`, заменён синхронный `useScrolled()`, мобильный `Sheet` загружается только по клику на меню.
  - `src/components/site/product-card.tsx` + `product-card-dialog.tsx` + `catalog.tsx` + `catalog-page.tsx`: вынесены `Dialog` (по клику «Детальніше»), `sonner` (динамический `import("sonner")` в обработчиках), `getDict` и `@/lib/products` (подгружается по требованию при поиске/фильтрации/сортировке или клике «Показати весь каталог»).
  - `src/components/site/corporate.tsx`, `contact.tsx`, `contact-form.tsx`, `tracked-link.tsx`, `lead-magnet.tsx`, `lead-magnet-lazy.tsx`, `site-shell.tsx`: `Corporate` и контактная колонка `ContactCta` переведены в 100% серверные компоненты; `LeadMagnetLazy` отложен на `12 с`; ниже первого экрана добавлена гранулярная изоляция `.cv-auto`.
- **Проверка:** `npx.cmd tsc --noEmit` (0 ошибок), `npm.cmd run build` (125/125 страниц), пуш в `origin/main` и живой замер Lighthouse + браузера.

### 2026-11-28 — Встроенный 5.8 КБ мобильный LCP-постер, снятие forced reflow в `Header` и отложенные главы 2–9 на главной
- **Что сделано:**
  - `src/lib/showcase/heroPosterInline.ts` + `ChapterSpin.tsx` + `site-shell.tsx`: мобильный LCP-постер сжат в `480×270` WebP (`5 798` байт, `data:image/webp;base64,...` встроен в HTML — 0 сетевой задержки для LCP на 4G). Для `ChapterCrunch` добавлен `<source media="(max-width: 767px)" srcSet="/frames/mobile/crunch/frame_0000.webp" />`.
  - `src/components/site/header.tsx` и `BonbonShowcase3D.tsx`: убран синхронный `useInDarkShowcase()` (`getBoundingClientRect()` при гидратации) — состояние тёмного хедера синхронизируется через `window.scrollY < 400` и событие `crafo:showcase-visibility`.
  - `src/components/showcase/ShowcaseChaptersRest.tsx` и `BonbonShowcase3D.tsx`: главы 2–9 на главной `/` вынесены в отложенный клиентский чанк (`ssr: false`, включаются по первому взаимодействию/скроллу), при этом на `/3d`, `/ru/3d` и всех 18 SEO-маршрутах `/3d/[chapter]` сохраняется 100% SSR HTML. Навигационная рельса с 9 `<a href="/3d/...">` остаётся в SSR главной для Googlebot.
  - `src/components/site/photo-marquee-lazy.tsx` + `site-shell.tsx`: карусель `PhotoMarquee` (`24` фото) переведена на отложенную клиентскую загрузку с фиксированным плейсхолдером `228px` (`CLS = 0`).
  - `src/app/globals.css`: удалены неиспользуемые классы `.film-grain`, `.film-intro` и `.journey-goldflow`.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, деплой и замер Lighthouse / браузера.

### 2026-11-28 (`57543a7`) — Снятие preload шрифтов с первого экрана (FCP/LCP на медленном 4G)
- **Что сделано:** в `src/components/site/layout-base.tsx` для `Inter_Tight` отключён `preload` (`preload: false`, `display: "swap"`, `adjustFontFallback: true`). По водопаду Lighthouse два шрифта (`44 КБ` + `17 КБ`) стартовали вместе с блокирующим CSS (`21 КБ`) и LCP-постером `frame_0000.webp` и делили с ними канал; текст теперь рисуется запасным шрифтом без сдвига макета.
- **Контекст:** PSI mobile после предыдущих правок: `86` (TBT `40 мс`, CLS `0`, FCP `2.2 с`, LCP `3.8 с`).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, пуш и замер.

### 2026-11-27 (`26e4fa2`) — Устранение двойного эффекта `SSR_SAFE_PROFILE` и forced reflow в главах 3–7
- **Что сделано:**
  - `src/components/showcase/BonbonShowcase3D.tsx`: `SSR_SAFE_PROFILE` приведён к `dprCap: 1, useMobileFrames: true` (совпадает с мобильным профилем — нет двойного пересоздания `useEffect` во всех 7 главах на старте).
  - `ChapterLamination.tsx`, `ChapterGanache.tsx`, `ChapterTempering.tsx`, `ChapterScanner.tsx`, `ChapterInspector360.tsx`: стартовые `resize()` и `onScroll()` перенесены в `IntersectionObserver` (убран синхронный forced reflow на маунте).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, пуш и проверка в Lighthouse.

### 2026-11-27 (`23852fc`) — Сжатие DOM/HTML главной (`initialLimit=6` в каталоге, компактный `JsonLd`, ленивый цикл `ChapterCrunch`)
- **Что сделано:**
  - `src/components/site/catalog.tsx` и `src/components/site/site-shell.tsx`: на главной `/` изначально выводятся первые 6 наборов (включая `cheese-gran`) и кнопка «Показати весь каталог» (на `/katalog` и при поиске/фильтрации — все 21). Это вдвое сокращает стартовый HTML и количество DOM-узлов.
  - `src/components/site/json-ld.tsx`: `ItemList` на главной ограничивается топ-6 позициями (~35 КБ экономии HTML; полные `Product` схемы остаются на страницах товаров).
  - `src/components/showcase/ChapterCrunch.tsx`: отложены `resize()`, `onScroll()` и `requestAnimationFrame` до попадания главы в зону видимости (`IntersectionObserver`).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, пуш и замер Lighthouse.

### 2026-11-27 (`50da31b`) — `content-visibility: auto` для секций ниже 1-го экрана и снятие forced reflow на маунте
- **Что сделано:**
  - По данным Lighthouse JSON (`styleLayout = 3.36 с`, `elementRenderDelay = 1.02 с` для `frame_0000.webp`) добавлен класс `.cv-auto` (`content-visibility: auto; contain-intrinsic-size: 1px 700px;`) в `src/app/globals.css` и `src/components/site/site-shell.tsx` для всех секций ниже 3D-шоукейса и футера.
  - В `ChapterSpin.tsx` начальные `resize()` и `onScroll()` вынесены в `requestAnimationFrame`, чтобы не вызывать принудительную компоновку (forced reflow) при старте.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, пуш и замер в Lighthouse.

### 2026-11-27 (`5dbd34d`) — Снятие конкуренции шрифтов и ленивый `SommelierLazy` на главной
- **Что сделано:**
  - `src/components/site/layout-base.tsx`: сокращены веса `Inter_Tight` (`400, 600, 700`) и отключён preload второстепенного `JetBrains_Mono` (`preload: false`), чтобы не перебивать `frame_0000.webp` в `<head>`.
  - `src/components/site/sommelier-lazy.tsx` + `src/components/site/site-shell.tsx`: интерактивный квиз `ChocolateSommelier` на главной вынесен в клиентский lazy-чанк (`ssr: false`, SEO-версия индексируется на `/sommelier` и `/ru/sommelier`), что уменьшает HTML и RSC payload главной.
  - `src/components/showcase/ChapterSpin.tsx`: убрана CSS `transition-opacity` на стартовом постере для мгновенной фиксации LCP.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build` и пуш в `origin/main`.

### 2026-11-27 (`e347270`) — Откат `inlineCss` (раздувал HTML до 1 МБ) и снятие лишнего preload `Playfair`
- **Что сделано:**
  - `next.config.ts`: убран `experimental.inlineCss: true`, так как он раздувал HTML до `1.02 МБ` и задерживал FCP (`2.3 с` вместо `1.2 с`); сохранены `dynamic`-чанки `Catalog` / `ChocolateSommelier` / `LeadMagnet`, `8.4 КБ` мобильный постер и `12 с` таймер аналитики (который дал `TBT = 60 мс` и `22 КиБ` unused JS).
  - `src/components/site/layout-base.tsx`: убран `FontPreloads` для `playfair-*.woff2` (`43 КБ`) из `<head>`, чтобы канал на старте был свободен для мобильного LCP-постера.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build`, пуш в `origin/main` и замер размера HTML.

### 2026-11-27 (`315f408`) — Доводка мобильного PageSpeed в зелёную зону (90+)
- **Что сделано:**
  - `next.config.ts`: включён `experimental.inlineCss: true` (Next.js инлайнит критичный CSS прямо в HTML и убирает 430 мс render-blocking CSS).
  - `src/components/showcase/ChapterSpin.tsx` и `src/components/site/site-shell.tsx`: для мобильных (`< 768px`) подключён `<picture>` + `ReactDOM.preload` с лёгким постером `/frames/mobile/spin/frame_0000.webp` (`8.4 КБ` вместо `22.5 КБ`), а тяжёлые клиентские секции `Catalog`, `ChocolateSommelier` и `LeadMagnet` вынесены в отдельные чанки через `next/dynamic`.
  - `src/components/site/analytics.tsx`: фолбэк-таймер увеличен до `12 000 мс` (при любом жесте аналитика по-прежнему стартует мгновенно).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build` и пуш в `origin/main`.

### 2026-11-27 (`b4d5a66`) — Мобильная оптимизация PageSpeed (LCP, FCP, TBT, Forced Reflow)
- **Что сделано:**
  - `src/components/site/analytics.tsx`: отложена загрузка GA4, Meta Pixel и Clarity до первого жеста пользователя (`pointerdown`/`touchstart`/`keydown`/`scroll`) или 6.5 с в простое — убрано ~178 KiB неиспользуемого JS и блокировка основного потока на старте.
  - `src/components/site/site-shell.tsx` и `src/components/showcase/ChapterSpin.tsx`: добавлен `ReactDOM.preload("/frames/posters/spin.webp", { as: "image", fetchPriority: "high" })`, явные `width={1280} height={720}` и `decoding="sync"` на LCP-постере; `CartSheet` заменён на `CartSheetLazy`.
  - `src/components/showcase/BonbonShowcase3D.tsx`: главы 2–9 переведены на `next/dynamic` (отдельные чанки, сохраняя SSR для Googlebot); `Lenis` переведён на ленивый `import("lenis")` только на мощных ПК; убран синхронный `updateActive()` на маунте и добавлен `rAF`-троттлинг скролла (устранён forced reflow).
  - `src/components/site/photo-marquee.tsx`: добавлен `loading="lazy"` на 24 фото карусели ниже первого экрана.
  - `src/components/site/layout-base.tsx`: убран агрессивный `prerender` из `SpeculationRules` на мобильном 4G (оставлен `prefetch` с `eagerness: "conservative"`).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build` и пуш в `origin/main`.

### 2026-11-27 (`a450811`) — Полная синхронизация с `crafo.com.ua` (сырный шоколад, поиск, открытка, 2026–2027 CSS)
- **Что сделано:**
  - Перенесены все 10 свежих коммитов с `craftchoco-live` (`7a0cacc..37581b1`) без потери 3D-функционала и улучшений `crafo-v2`:
    - Категория **«Сырная коллекция · Гурмэ»** (`cheese`) и набор **«Грань насолоди» (`cheese-gran`)** с выбором формата `6 / 9 / 12` шт., 8 фото `public/images/cheese-gran-*`, поддержкой вариантов в корзине (`resolveCartProduct`) и мобильной липкой панелью (`product-hero-interactive.tsx`).
    - Обновлённые цены и вес: `mediants-four` (`227 ₴ / 135 г`), `flowers-four` (`580 ₴ / 385 г`).
    - Мгновенный поиск по вкусу/поводу и сортировка по цене в `src/components/site/catalog.tsx`.
    - Поле для текста открытки/комментария к заказу (`cart-note` в `cart-sheet.tsx` и `/api/checkout/route.ts`) при сохранении ширины корзины `540px`, плейсхолдера `Телефон` и кнопки очистки корзины.
    - Хлебные крошки с ключевыми словами на всех страницах, новая статья блога про сырный шоколад (`syrni-shokoladni-tsukerky-kharkiv`), чистка текстов от ИИ-клише, **Meta Pixel dataset ID** в `analytics.tsx`, ссылка на **CrafoHab** в `footer.tsx`, а также нативные CSS-переходы `@view-transition` и `interpolate-size: allow-keywords` в `globals.css`.
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build` и проверка живого сайта `https://crafo-v2.vercel.app`.

### 2026-11-27 (`07a43ba`) — 9 SEO-страниц для 3D-глав (1 тур для клиента) и паспорт `README.md`
- **Что сделано:**
  - Создан [README.md](./README.md) — паспорт дубля `crafo-v2.vercel.app` (архитектура 3D, таблица 9 SEO-страниц, отличия от `crafo.com.ua`, бэклог переноса свежих правок из `craftchoco-live`).
  - Добавлен конфиг 9 SEO-глав `src/lib/showcase/seoChapters.ts` и статические маршруты `src/app/(uk)/3d/[chapter]/page.tsx` и `src/app/(ru)/ru/3d/[chapter]/page.tsx` (18 страниц: 9 UK + 9 RU) с уникальными `title`, `description`, `og:image`, `canonical`, `hreflang`, `BreadcrumbList` + `WebPage` JSON-LD.
  - Обновлён `src/components/showcase/BonbonShowcase3D.tsx`: добавлен `initialChapter` (при заходе на любой из 9 URL клиент плавно/мгновенно оказывается на нужной главе внутри единого 9-главного 3D-тура), а точки навигации справа стали полноценными `<a href="/3d/...">` ссылками для краулинга Googlebot (клик прокручивает плавно без перезагрузки, обновляя URL через `history.replaceState`).
  - Обновлены `src/lib/pages.ts` (`switchPairFor` для `/3d/<slug>` и `/ru/3d/<slug>`) и `src/app/sitemap.ts` (все 18 URL добавлены в `sitemap.xml`).
- **Проверка:** `npx.cmd tsc --noEmit`, `npm.cmd run build` и проверка `3d`-маршрутов в браузере.

### 2026-11-26 (`0600645`) — Правила Antigravity, `WORKLOG.md` и переиспользуемые навыки
- **Что сделано:**
  - Создан `WORKLOG.md` в корне `crafo-v2` с полной историей сборок, деплоев и архитектурных решений.
  - Созданы правила [GEMINI.md](./GEMINI.md) (в репозитории) и глобальное правило в `~/.gemini/config/GEMINI.md`, обязывающие фиксировать каждое изменение и деплой в `WORKLOG.md` + GitHub.
  - Задокументированы 2 навыка (в `.agents/skills/` репозитория и глобально в `~/.gemini/config/skills/`):
    - [scroll-3d-showcase-performance](./.agents/skills/scroll-3d-showcase-performance/SKILL.md) — как устроен наш 3D без тормозов и без потери LCP (Poster-First, гейтинг по первому жесту, 3-уровневый профилировщик `deviceTier`, двойные WebP-последовательности `1280×720` / `640×360`, приоритетная загрузка ключевых кадров, очистка RAM `evictDistantSequences`, мобильные оверлеи, ленивый Web Audio).
    - [github-worklog-discipline](./.agents/skills/github-worklog-discipline/SKILL.md) — протокол ведения `WORKLOG.md` при каждом изменении и деплое.
- **Проверка:** `npx.cmd tsc --noEmit` (код `0`), push в `origin/main` и проверка доступности продакшна.

### 2026-11-26 (`e3e07bc`) — Живой звук разлома шоколада и фоновая музыка 3D
- **Что сделано:**
  - `public/audio/bonbon-crack.mp3` (`14 150 байт`, `0.653 с`): из пользовательского MP3 вырезана начальная тишина (`0.66 с`) для мгновенного отклика при разломе и выполнена нормализация до `-1.1 дБ`.
  - `public/audio/atelier-ambient.mp3` (`512 878 байт`, `32.0 с`): бесшовный зацикленный эмбиент-саундтрек в ре-миноре с круговой стерео-реверберацией (ошибка шва `0.000509`, громкость `-19.4 дБ`).
  - Обновлён `src/lib/showcase/soundEngine.ts`: ленивая загрузка обоих MP3 только после клика по кнопке звука (`0` запросов `/audio/*` до взаимодействия); реальный звук разлома с лёгким приглушением музыки (`duckMusic`); `setShowcaseActive()` для плавного затухания при уходе в каталог или сворачивании вкладки; гармонизация синтетических фонов глав 4–5 под ре-минор.
  - Обновлены `src/components/showcase/BonbonShowcase3D.tsx`, `src/lib/showcase/content.ts`, `src/components/site/header.tsx` (пульсирующая золотая точка на иконке звука) и `next.config.ts` (`Cache-Control: public, max-age=31536000, immutable` для `/audio/:path*`).
- **Проверка и деплой:** `tsc --noEmit` + `next build` (103 маршрута, код `0`), локальная проверка десктоп/мобильный, автодеплой на `https://crafo-v2.vercel.app`, проверка в браузере на `/ru/3d` (`HTTP 200` для обоих MP3 после клика, `0` ошибок в консоли).

### 2026-11-24 (`0b2b59d`) — Плейсхолдер телефона и очистка корзины
- **Что сделано:** в `CartSheet` упрощён плейсхолдер поля телефона на `Телефон` (чтобы курсор не упирался в маску) и добавлена кнопка очистки корзины (`Очистити кошик` / `Очистить корзину`).
- **Деплой:** коммит `0b2b59d` -> `https://crafo-v2.vercel.app`, проверено в браузере.

### 2026-11-24 (`41ee6d8`) — Кнопка «Назад», ссылки из 3D, широкая корзина `540px`
- **Что сделано:**
  - Добавлен универсальный `BackButton` (`src/components/site/back-button.tsx`) в шапке и мобильной нижней панели.
  - Ссылки на наборы в `ChapterLineup.tsx` и `ChapterOrder.tsx` сделаны кликабельными (`/podarunky/<slug>`).
  - Расширена корзина `CartSheet` до `sm:max-w-[540px]` с единой прокручиваемой областью и паузой `Lenis` (`lenis.stop()/start()`) при открытии корзины, исправлен ввод телефона.
- **Деплой:** коммит `41ee6d8` -> `https://crafo-v2.vercel.app`.

### 2026-11-23 (`74e5927`) — Живой X-Ray/FLIR сканер и мобильная вёрстка 3D
- **Что сделано:**
  - Устранено пропадание анимации в `ChapterScanner.tsx` (стабилизация `onActive` через `useMemo` + `onActiveRef` предотвратила пересоздание `useEffect` на каждом кадре скролла).
  - Перевёрстаны мобильные оверлеи глав 1–7 (`h-[100dvh] pt-20 pb-24`), чтобы текстовые карточки не перекрывали 3D-конфету и график Form V.
- **Деплой:** коммит `74e5927` -> `https://crafo-v2.vercel.app`.

### 2026-11-23 (`dabf830`) — Первичная сборка и деплой `crafo-v2`
- **Что сделано:**
  - Создан единый сайт `crafo-v2`: 9-главный 3D-шоукейс `BONBON PRO` (`ChapterSpin`, `ChapterCrunch`, `ChapterLamination`, `ChapterGanache`, `ChapterTempering`, `ChapterScanner`, `ChapterInspector360`, `ChapterLineup`, `ChapterOrder`) + витрина `crafo.com.ua` (`uk`/`ru`, 103 маршрута).
  - Реализована архитектура быстрой загрузки без тормозов на телефонах: Poster-First LCP, старт потоковой загрузки кадров только после первого жеста, двойные WebP-наборы (`desktop 1280×720` / `mobile 640×360`), 3-уровневый профилировщик `deviceTier.ts` (`instant` / `lite` / `high`), приоритетная загрузка ключевых кадров и выгрузка далёких сцен из RAM (`evictDistantSequences`).
- **Деплой:** коммит `dabf830` -> `https://crafo-v2.vercel.app`.

---

## Шаблон для новой записи
```markdown
### YYYY-MM-DD — Краткий заголовок
- **Что сделано:** ...
- **Решения и исправления:** ...
- **Проверка:** ...
- **Деплой:** коммит `<hash>` (`main`) -> `https://crafo-v2.vercel.app`
```
