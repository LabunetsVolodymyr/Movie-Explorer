import type { Movie, MovieCatalogQuery, MovieSort, Paginated } from '../model/types';

/**
 * Клієнтська фільтрація/сортування/пагінація для режиму "пошук + жанр/сортування".
 */

/** Розмір сторінки TMDB; клієнтські сторінки такого ж розміру. */
export const PAGE_SIZE = 20;
/** Скільки сторінок пошуку TMDB об'єднуємо (5 × 20 = до 100 результатів). */
export const SEARCH_SCAN_PAGES = 5;

const comparators: Record<MovieSort, (a: Movie, b: Movie) => number> = {
  'popularity.desc': (a, b) => b.popularity - a.popularity,
  'vote_average.desc': (a, b) => b.score - a.score,
  'primary_release_date.desc': (a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''),
  'primary_release_date.asc': (a, b) => (a.releaseDate ?? '9999').localeCompare(b.releaseDate ?? '9999'),
  'title.asc': (a, b) => a.title.localeCompare(b.title, 'uk'),
};

export function sortMovies(movies: Movie[], sort: MovieSort) {
  return [...movies].sort(comparators[sort]);
}

/**
 * TMDB /search не підтримує жанр і сортування. Якщо користувач поєднує їх з пошуком,
 * фільтруємо й сортуємо на клієнті по об'єднаному набору результатів.
 */
export function needsClientSideSearch(query: MovieCatalogQuery) {
  return Boolean(query.search) && (query.genreId !== null || query.sort !== 'popularity.desc');
}

/** Фільтр за жанром + сортування; за замовчуванням зберігаємо порядок релевантності TMDB. */
export function filterAndSortSearchResults(movies: Movie[], query: MovieCatalogQuery) {
  const unique = [...new Map(movies.map((m) => [m.id, m])).values()];
  const filtered = query.genreId ? unique.filter((m) => m.genreIds.includes(query.genreId!)) : unique;
  return query.sort === 'popularity.desc' ? filtered : sortMovies(filtered, query.sort);
}

export function paginate<T>(items: T[], page: number, pageSize = PAGE_SIZE): Paginated<T> {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, totalPages);
  return {
    items: items.slice((current - 1) * pageSize, current * pageSize),
    page: current,
    totalPages,
    totalResults: items.length,
  };
}
