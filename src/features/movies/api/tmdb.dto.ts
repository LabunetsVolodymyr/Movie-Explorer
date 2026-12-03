/**
 * DTO (Data Transfer Object) — "сирі" типи відповідей TMDB як вони є (snake_case).
 * Про них знає лише data-access шар (репозиторії та маппери).
 * UI їх не імпортує — він працює з доменними моделями з ../model/types.ts.
 */

/** Стандартна сторінка списку TMDB (каталог, пошук, тренди...). */
export interface TmdbPage<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TmdbGenreDto {
  id: number;
  name: string;
}

export interface TmdbMovieDto {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  genre_ids?: number[];
}

export interface TmdbMovieDetailsDto extends Omit<TmdbMovieDto, 'genre_ids'> {
  genres: TmdbGenreDto[];
  tagline: string | null;
  runtime: number | null;
  status: string;
  budget: number;
  revenue: number;
  homepage: string | null;
  imdb_id: string | null;
  production_countries: { iso_3166_1: string; name: string }[];
}

export interface TmdbCreditsDto {
  id: number;
  cast: { id: number; name: string; character: string; profile_path: string | null; order: number }[];
  crew: { id: number; name: string; job: string; department: string }[];
}
