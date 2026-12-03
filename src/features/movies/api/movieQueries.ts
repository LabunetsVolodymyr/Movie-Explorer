/**
 * Шар запитів TanStack Query для фільмів (server state).
 *
 * Тут описано, ЯК кешувати дані: ключі кешу, час "свіжості" (staleTime),
 * поведінку під час пагінації. Самі дані беруться з movieRepository.
 * Компоненти просто викликають `useQuery(movieQueries.catalog(...))`.
 *
 * `queryOptions` дозволяє використати ті самі налаштування і в `useQuery`,
 * і в `queryClient.prefetchQuery` (prefetch при наведенні на картку).
 */
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { Language, MovieCatalogQuery } from '../model/types';
import { filterAndSortSearchResults, needsClientSideSearch, paginate } from '../lib/catalogFilters';
import { movieRepository } from './movieRepository';

/**
 * Фабрика ключів кешу. Ключі будуються в одному місці, щоб не помилитися
 * при інвалідації. Мова входить у ключ, тож при перемиканні UA/EN
 * TanStack Query автоматично завантажить дані іншою мовою.
 */
export const movieKeys = {
  all: ['movies'] as const,
  genres: (language: Language) => [...movieKeys.all, 'genres', language] as const,
  trending: (language: Language) => [...movieKeys.all, 'trending', language] as const,
  // Увесь об'єкт фільтрів у ключі: кожна комбінація фільтрів/сторінки кешується окремо.
  catalog: (query: MovieCatalogQuery, language: Language) => [...movieKeys.all, 'catalog', language, query] as const,
  searchPool: (search: string, year: number | null, language: Language) =>
    [...movieKeys.all, 'search-pool', language, search, year] as const,
  detail: (id: number, language: Language) => [...movieKeys.all, 'detail', id, language] as const,
  credits: (id: number, language: Language) => [...movieKeys.all, 'credits', id, language] as const,
  similar: (id: number, language: Language) => [...movieKeys.all, 'similar', id, language] as const,
};

export const movieQueries = {
  genres: (language: Language) =>
    queryOptions({
      queryKey: movieKeys.genres(language),
      queryFn: ({ signal }) => movieRepository.getGenres({ language, signal }),
      staleTime: Infinity, // жанри практично не змінюються — завантажуємо один раз
    }),

  trending: (language: Language) =>
    queryOptions({
      queryKey: movieKeys.trending(language),
      queryFn: ({ signal }) => movieRepository.getTrending({ language, signal }),
      staleTime: 10 * 60_000, // 10 хв дані вважаються свіжими, повторного запиту немає
    }),

  /**
   * Об'єднані результати пошуку (до 100 фільмів). Спільні для всіх комбінацій
   * жанру/сортування/сторінки одного пошуку — тому їх зміна не робить нових HTTP-запитів.
   */
  searchPool: (search: string, year: number | null, language: Language) =>
    queryOptions({
      queryKey: movieKeys.searchPool(search, year, language),
      queryFn: ({ signal }) => movieRepository.searchTop(search, year, { language, signal }),
      staleTime: 5 * 60_000,
    }),

  /** Каталог: основний список з пошуком, фільтрами, сортуванням і пагінацією. */
  catalog: (query: MovieCatalogQuery, language: Language) =>
    queryOptions({
      queryKey: movieKeys.catalog(query, language),
      queryFn: async ({ signal, client }) => {
        // Звичайний випадок: фільтри/сортування/пагінацію робить сервер TMDB.
        if (!needsClientSideSearch(query)) {
          return movieRepository.getCatalog(query, { language, signal });
        }
        // Пошук + жанр/сортування: TMDB так не вміє, тому беремо закешований
        // пул результатів пошуку і фільтруємо/сортуємо/ділимо на сторінки на клієнті.
        const pool = await client.fetchQuery(movieQueries.searchPool(query.search, query.year, language));
        return paginate(filterAndSortSearchResults(pool, query), query.page);
      },
      // Під час переходу на іншу сторінку показуємо попередню, поки вантажиться нова
      // (немає "стрибка" до скелетона).
      placeholderData: keepPreviousData,
    }),

  /** Деталі фільму — dynamic route /movies/:movieId. */
  detail: (id: number, language: Language) =>
    queryOptions({
      queryKey: movieKeys.detail(id, language),
      queryFn: ({ signal }) => movieRepository.getById(id, { language, signal }),
      staleTime: 30 * 60_000,
    }),

  credits: (id: number, language: Language) =>
    queryOptions({
      queryKey: movieKeys.credits(id, language),
      queryFn: ({ signal }) => movieRepository.getCredits(id, { language, signal }),
      staleTime: 30 * 60_000,
    }),

  similar: (id: number, language: Language) =>
    queryOptions({
      queryKey: movieKeys.similar(id, language),
      queryFn: ({ signal }) => movieRepository.getSimilar(id, { language, signal }),
      staleTime: 30 * 60_000,
    }),
};
