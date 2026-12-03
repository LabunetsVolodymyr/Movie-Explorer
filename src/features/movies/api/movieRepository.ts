/**
 * Repository фільмів — межа між UI та джерелом даних.
 *
 * Шар запитів (movieQueries) і через нього UI викликають доменні операції
 * (`getCatalog`, `getById`...), не знаючи, які ендпоїнти TMDB для цього потрібні
 * і в якому форматі вони відповідають. Відповіді TMDB (DTO) тут же перетворюються
 * мапперами на доменні моделі (Movie, MovieDetails...).
 *
 * Потік даних: UI → movieQueries → movieRepository → tmdbClient → httpClient → fetch.
 */
import { tmdbClient } from '@/shared/api/tmdbClient';
import type { HttpClient } from '@/shared/api/httpClient';
import type {
  Genre,
  Language,
  Movie,
  MovieCatalogQuery,
  MovieCredits,
  MovieDetails,
  Paginated,
} from '../model/types';
import { mapCredits, mapGenre, mapMovie, mapMovieDetails, mapPage } from './movie.mappers';
import { SEARCH_SCAN_PAGES } from '../lib/catalogFilters';
import type { TmdbCreditsDto, TmdbGenreDto, TmdbMovieDetailsDto, TmdbMovieDto, TmdbPage } from './tmdb.dto';

/** Контекст запиту: мова даних і сигнал скасування від TanStack Query. */
interface Ctx {
  language: Language;
  signal?: AbortSignal;
}

/**
 * Контракт, від якого залежить решта застосунку.
 * У ньому немає жодної згадки про HTTP чи TMDB — лише доменні операції й моделі.
 * Тому джерело даних можна замінити (інше API, моки для тестів), не чіпаючи UI.
 */
export interface MovieRepository {
  /** Список жанрів для фільтра. */
  getGenres(ctx: Ctx): Promise<Genre[]>;
  /** Популярні фільми тижня (головна сторінка). */
  getTrending(ctx: Ctx): Promise<Movie[]>;
  /** Каталог з пагінацією на сервері: /discover (жанр + рік + сортування) або простий /search. */
  getCatalog(query: MovieCatalogQuery, ctx: Ctx): Promise<Paginated<Movie>>;
  /** Найрелевантніші результати пошуку (до SEARCH_SCAN_PAGES сторінок, без дублікатів). */
  searchTop(search: string, year: number | null, ctx: Ctx): Promise<Movie[]>;
  /** Детальна інформація про фільм (dynamic route /movies/:movieId). */
  getById(id: number, ctx: Ctx): Promise<MovieDetails>;
  /** Актори та режисери фільму — пов'язана сутність Person. */
  getCredits(id: number, ctx: Ctx): Promise<MovieCredits>;
  /** Рекомендовані (схожі) фільми. */
  getSimilar(id: number, ctx: Ctx): Promise<Movie[]>;
}

/**
 * Реалізація репозиторію для TMDB. HttpClient передається як залежність
 * (dependency injection), тож репозиторій не створює мережевий клієнт сам.
 */
export function createTmdbMovieRepository(http: HttpClient): MovieRepository {
  return {
    async getGenres({ language, signal }) {
      const dto = await http.request<{ genres: TmdbGenreDto[] }>('/genre/movie/list', {
        query: { language },
        signal,
      });
      return dto.genres.map(mapGenre);
    },

    async getTrending({ language, signal }) {
      const dto = await http.request<TmdbPage<TmdbMovieDto>>('/trending/movie/week', {
        query: { language },
        signal,
      });
      return dto.results.map(mapMovie);
    },

    async searchTop(search, year, { language, signal }) {
      const searchPage = (page: number) =>
        http.request<TmdbPage<TmdbMovieDto>>('/search/movie', {
          query: { query: search, primary_release_year: year, page, include_adult: false, language },
          signal,
        });
      // Перша сторінка підказує, скільки всього сторінок; решту вантажимо паралельно
      // (Promise.all), а не по черзі — так набагато швидше.
      const first = await searchPage(1);
      const lastPage = Math.min(first.total_pages, SEARCH_SCAN_PAGES);
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, lastPage - 1) }, (_, i) => searchPage(i + 2)),
      );
      const movies = [first, ...rest].flatMap((p) => p.results.map(mapMovie));
      // TMDB іноді повторює фільм на сусідніх сторінках — прибираємо дублікати за id.
      return [...new Map(movies.map((m) => [m.id, m])).values()];
    },

    async getCatalog(query, { language, signal }) {
      // Є пошуковий запит → ендпоїнт /search (шукає за назвою, але не вміє жанр і сортування).
      if (query.search) {
        const dto = await http.request<TmdbPage<TmdbMovieDto>>('/search/movie', {
          query: {
            query: query.search,
            primary_release_year: query.year,
            page: query.page,
            include_adult: false,
            language,
          },
          signal,
        });
        return mapPage(dto, mapMovie);
      }

      // Без пошуку → /discover: фільтрація та сортування виконуються на сервері TMDB.
      const dto = await http.request<TmdbPage<TmdbMovieDto>>('/discover/movie', {
        query: {
          with_genres: query.genreId,
          primary_release_year: query.year,
          sort_by: query.sort,
          // При сортуванні за рейтингом відкидаємо фільми з 1–2 голосами "10/10".
          'vote_count.gte': query.sort === 'vote_average.desc' ? 300 : undefined,
          // При сортуванні за датою не показуємо фільми, які ще не вийшли.
          'primary_release_date.lte': query.sort.startsWith('primary_release_date')
            ? new Date().toISOString().slice(0, 10)
            : undefined,
          page: query.page,
          include_adult: false,
          language,
        },
        signal,
      });
      return mapPage(dto, mapMovie);
    },

    async getById(id, { language, signal }) {
      const dto = await http.request<TmdbMovieDetailsDto>(`/movie/${id}`, { query: { language }, signal });
      return mapMovieDetails(dto);
    },

    async getCredits(id, { language, signal }) {
      const dto = await http.request<TmdbCreditsDto>(`/movie/${id}/credits`, { query: { language }, signal });
      return mapCredits(dto);
    },

    async getSimilar(id, { language, signal }) {
      const dto = await http.request<TmdbPage<TmdbMovieDto>>(`/movie/${id}/recommendations`, {
        query: { language },
        signal,
      });
      return dto.results.slice(0, 12).map(mapMovie);
    },
  };
}

/** Готовий екземпляр репозиторію, який використовує шар запитів. */
export const movieRepository = createTmdbMovieRepository(tmdbClient);
