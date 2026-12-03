/**
 * Доменні моделі, з якими працює UI. Вони НЕ повторюють формат відповіді TMDB
 * (той описаний у api/tmdb.dto.ts) — перетворення робить api/movie.mappers.ts.
 */

export type { Language } from '@/shared/config/language';

export interface Genre {
  id: number;
  name: string;
}

export interface Movie {
  id: number;
  title: string;
  originalTitle: string;
  overview: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  releaseDate: string | null;
  year: number | null;
  score: number;
  voteCount: number;
  popularity: number;
  genreIds: number[];
}

export interface MovieDetails extends Movie {
  genres: Genre[];
  tagline: string;
  runtime: number | null;
  status: string;
  budget: number | null;
  revenue: number | null;
  homepage: string | null;
  countries: string[];
  imdbId: string | null;
}

export interface CastMember {
  personId: number;
  name: string;
  character: string;
  photoUrl: string | null;
}

export interface CrewMember {
  personId: number;
  name: string;
  job: string;
}

export interface MovieCredits {
  cast: CastMember[];
  directors: CrewMember[];
}

export interface Paginated<T> {
  items: T[];
  page: number;
  totalPages: number;
  totalResults: number;
}

export const MOVIE_SORTS = {
  'popularity.desc': 'Популярність',
  'vote_average.desc': 'Рейтинг',
  'primary_release_date.desc': 'Спочатку нові',
  'primary_release_date.asc': 'Спочатку старі',
  'title.asc': 'Назва (А–Я)',
} as const;

export type MovieSort = keyof typeof MOVIE_SORTS;

export interface MovieCatalogQuery {
  search: string;
  genreId: number | null;
  year: number | null;
  sort: MovieSort;
  page: number;
}
