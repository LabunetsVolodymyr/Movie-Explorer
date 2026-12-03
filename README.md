# 🎬 Movie Explorer

Підсумковий проєкт (лабораторна робота №12) з курсу React.

**Movie Explorer** — SPA-застосунок для пошуку фільмів: каталог із пошуком, фільтрами за жанром і роком, сортуванням та пагінацією, сторінки фільмів і акторів, власний **watchlist** зі статусами й нотатками та **власні оцінки**, які зберігаються на TMDB.

- **Предметна область:** №2 — Movie Explorer (каталог фільмів, жанри, пошук, деталі, watchlist та власні оцінки).
- **API:** [TMDB](https://developer.themoviedb.org/) (The Movie Database).
- **Deployed version:** [посилання на Vercel <!-- TODO: https://movie-explorer-xxxx.vercel.app -->](https://movie-explorer-eight-lake.vercel.app)

## Стек

React 19 · TypeScript · Vite · React Router · TanStack Query · Zustand · React Hook Form + Zod · Tailwind CSS 4 · ESLint

## Запуск

Потрібен Node.js **22.22+**.

1. Отримайте безкоштовний ключ TMDB: зареєструйтесь на themoviedb.org → *Settings → API* → скопіюйте **API Read Access Token** (довгий рядок `eyJ...`). Короткий v3 API key також підходить.
2. Встановіть залежності та створіть `.env`:

   ```bash
   npm install
   cp .env.example .env   # і вставте токен у VITE_TMDB_TOKEN
   ```

3. Запустіть:

   ```bash
   npm run dev        # http://localhost:5173
   npm run lint       # ESLint
   npm run typecheck  # TypeScript
   npm run build      # production-збірка в dist/
   ```

### Деплой на Vercel

1. Імпортуйте GitHub-репозиторій у Vercel (Framework preset: **Vite**).
2. У *Settings → Environment Variables* додайте `VITE_TMDB_TOKEN`.
3. `vercel.json` уже містить rewrite усіх шляхів на `index.html`, тож прямі посилання на кшталт `/movies/550` працюють.

> Токен TMDB вбудовується у клієнтський бандл (як у будь-якому SPA без власного backend). Для навчального проєкту це прийнятно; у production його варто сховати за проксі-функцією.

## Маршрути

| Маршрут | Опис |
| --- | --- |
| `/` | Головна: пошук, жанри, тренди тижня |
| `/movies?q=&genre=&year=&sort=&page=` | Каталог. Усі фільтри — у **query params** (можна ділитися посиланням, працює «Назад») |
| `/movies/:movieId` | **Dynamic route**: деталі фільму, актори, схожі фільми, моя оцінка, watchlist |
| `/people/:personId` | Актор/режисер і його фільмографія |
| `/watchlist?status=&sort=` | Мій watchlist: фільтр за статусом, сортування, редагування, видалення |
| `/ratings?page=` | Фільми, які я оцінив (з TMDB) |
| `*` | 404 |

## Архітектура

Обрано **feature-first**: код згруповано за предметними можливостями, а не за технічним типом. Так усе, що стосується, наприклад, watchlist (модель, схема, стор, компоненти, сторінка), лежить поруч, і фічу легко знайти, змінити або видалити.

```
src/
├── app/                 # композиція: QueryClient, router (lazy routes), layout, провайдери
├── pages/               # загальні сторінки (404)
├── shared/              # не залежить від фіч
│   ├── api/             # httpClient (fetch), tmdbClient, класи помилок
│   ├── config/          # env, мови
│   ├── lib/             # утиліти й хуки (debounce, format, useIdParam)
│   ├── store/           # uiStore (тема, мова, вигляд), toastStore
│   └── ui/              # перевикористовувані компоненти
└── features/
    ├── movies/          # каталог, деталі, жанри
    │   ├── api/         # tmdb.dto.ts → movie.mappers.ts → movieRepository.ts → movieQueries.ts
    │   ├── model/       # доменні типи (Movie, MovieDetails, Genre…)
    │   ├── lib/         # useCatalogParams (URL ↔ фільтри), prefetch, клієнтське сортування
    │   ├── components/  # MovieCard, MovieGrid, CatalogFilters, CastList
    │   └── pages/
    ├── people/          # сторінка актора (repository + queries + page)
    ├── rating/          # оцінки на TMDB: repository, mutation, guest-session store, форма
    └── watchlist/       # client-owned CRUD: Zod-схема, Zustand store, форма, сторінка
```

**Напрямок залежностей:** `app → features → shared`. `shared` не імпортує фічі. Фічі можуть використовувати публічні частини інших фіч (наприклад, `MovieCard` використовується у watchlist), а для дій над карткою `MovieCard` має slot `actions`, тому `movies` не залежить від `watchlist`.

### Межа UI ↔ data-access

```
UI (pages/components)
   │  useQuery(movieQueries.catalog(...)) / useRateMovie()
   ▼
Query layer (*Queries.ts)        — ключі кешу, staleTime, optimistic update, інвалідація
   ▼
Repository (*Repository.ts)      — інтерфейс доменних операцій: getCatalog, getById, rate…
   ▼
Mappers + DTO                    — TMDB snake_case → доменні моделі (posterUrl, year, score…)
   ▼
tmdbClient / httpClient          — єдине місце з fetch, авторизацією та обробкою HTTP-помилок
```

- **HTTP-логіка** живе лише в `shared/api/httpClient.ts` (+ авторизація TMDB у `tmdbClient.ts`).
- **Repository** приховує ендпоїнти TMDB: наприклад, `getCatalog` сам вирішує, використати `/search/movie` чи `/discover/movie`, а `searchTop` паралельно завантажує й об'єднує перші 5 сторінок пошуку.
- **Пошук + жанр/сортування.** TMDB `/search` не підтримує жанр і сортування. Тому в такому режимі об'єднані результати пошуку (до 100) кешуються окремим запитом `searchPool`, а каталог фільтрує, сортує й пагінує їх на клієнті. Зміна жанру, сортування чи сторінки не робить нових HTTP-запитів, а лічильник і сторінки коректні. Repository створюється фабрикою з `HttpClient`, тому його легко підмінити (наприклад, у тестах).
- **Формат API ≠ модель UI**: DTO (`tmdb.dto.ts`) знає тільки data-access шар; мапери будують повні URL зображень, обчислюють `year`, обрізають `totalPages` до ліміту TMDB (500), об'єднують ролі актора тощо.

## Server state vs client state

| Тип | Де | Що |
| --- | --- | --- |
| **Server state** | TanStack Query | жанри, тренди, каталог, деталі фільму, актори, схожі фільми, персона, **моя оцінка** та **список оцінених фільмів** (зберігаються на TMDB) |
| **Client-owned state** (persist у localStorage) | Zustand | `watchlist` (статус, пріоритет, нотатка, дата перегляду), `guestSession` (id гостьової сесії TMDB), `ui` (тема, мова даних, вигляд каталогу) |
| **Ephemeral UI state** | Zustand / `useState` | toast-повідомлення, відкритий діалог, hover зірочок |
| **URL state** | React Router | фільтри, сортування, сторінка каталогу; фільтри watchlist |

Чому так: дані TMDB належать серверу — їх треба кешувати, інвалідувати, повторно запитувати, тому це TanStack Query. Watchlist у TMDB для гостей недоступний, тож це **власна client-owned сутність** з CRUD у Zustand. Фільтри каталогу — у URL, а не в сторі, щоб не дублювати state і щоб посиланням можна було поділитися.

У watchlist зберігається невеликий «знімок» фільму (назва, постер, рік) — це свідоме рішення, щоб список відображався миттєво і офлайн без N запитів до API.

### Query та mutation

- Ключі кешу будуються фабриками `movieKeys`, `personKeys`, `ratingKeys`; `queryOptions` перевикористовуються і для `useQuery`, і для `prefetchQuery`.
- Мова даних (`uk-UA`/`en-US`) — частина query key, тому зміна мови автоматично перезапитує дані.
- `useRateMovie` — `useMutation` для `POST/DELETE /movie/{id}/rating`:
  - `onMutate` — **optimistic update** кешу «моя оцінка» + збереження попереднього значення;
  - `onError` — rollback; у формі показується помилка з кнопкою **«Спробувати ще раз»**;
  - `onSuccess` — фіксуємо значення в кеші (TMDB `account_states` оновлюється з затримкою, тому одразу не рефетчимо);
  - `onSettled` — **інвалідація** списку оцінених фільмів.
- Гостьова сесія створюється ліниво при першій оцінці; якщо TMDB відповідає 401 (сесія протухла) — створюється нова й запит повторюється один раз.
- `QueryClient` не повторює 4xx-помилки та помилки конфігурації, але повторює мережеві/5xx/429.

## Обов'язковий функціонал — де шукати

| Вимога | Реалізація |
| --- | --- |
| ≥2 пов'язані server-side сутності | Movie ↔ Genre ↔ Person (credits) ↔ Rating |
| Список + деталі | `/movies`, `/movies/:movieId` |
| ≥4 маршрути, dynamic route, query params | див. таблицю маршрутів |
| Пошук / фільтрація / сортування | `CatalogFilters` + `useCatalogParams`; сортування також у watchlist і фільмографії |
| Pagination | `Pagination` + `keepPreviousData` |
| Mutation | оцінка фільму на TMDB (`useRateMovie`) + CRUD watchlist |
| ≥2 форми, Zod | `RatingForm` (предметна операція на сервері), `WatchlistEntryForm`; Zod також валідує URL-параметри |
| Zustand + persistence | `watchlistStore`, `guestSessionStore`, `uiStore` (`persist`) |
| Repository | `movieRepository`, `personRepository`, `ratingRepository` |
| Перевикористовувані компоненти | `Button`, `Pagination`, `ErrorState`, `EmptyState`, `Dialog`, `Poster`, `ScoreBadge`, `StarRatingInput`, `FormField`, `MovieCard`, `MovieGrid` |
| loading / error / empty / success | скелетони, `ErrorState`, `EmptyState`, toast-и (без `alert` — заборонено правилом ESLint) |
| pending під час mutation | кнопка «Зберігаю…», disabled поля |
| retry | кнопка «Спробувати ще раз» для запитів і мутацій |

### Розширення

1. **Optimistic update** — оцінка фільму.
2. **Lazy routes / code splitting** — усі сторінки, крім головної, завантажуються через `route.lazy`.
3. **Prefetch** — деталі фільму при hover/focus на картці; наступна сторінка каталогу та сторінка під курсором у пагінації.
4. **Dependent queries** — «моя оцінка» та «мої оцінки» запитуються лише коли існує гостьова сесія (`enabled`).
5. **Темна тема з persistence** — без «спалаху» при завантаженні (inline-скрипт в `index.html`).
6. **Keyboard accessibility / ARIA** — skip-link, нативний `<dialog>`, рейтинг на radio-кнопках, `aria-current`, `aria-pressed`, `aria-live`, `role="alert"`.
7. **Undo** замість confirm при видаленні з watchlist.
