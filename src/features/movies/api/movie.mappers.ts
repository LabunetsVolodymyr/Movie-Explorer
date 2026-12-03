/**
 * Маппери: перетворюють відповіді TMDB (DTO) на доменні моделі для UI.
 *
 * Формат API не збігається з тим, що зручно UI: snake_case, відносні шляхи
 * картинок, дата рядком, порожні рядки замість null тощо. Ця різниця
 * ізольована тут, на data-access рівні, — компоненти отримують вже готові дані.
 */
import { tmdbImage } from '@/shared/api/tmdbClient';
import type { Genre, Movie, MovieCredits, MovieDetails, Paginated } from '../model/types';
import type { TmdbCreditsDto, TmdbGenreDto, TmdbMovieDetailsDto, TmdbMovieDto, TmdbPage } from './tmdb.dto';

/** TMDB не віддає більше ніж 500 сторінок у списках — обмежуємо пагінацію. */
export const TMDB_MAX_PAGE = 500;

/** Універсальний маппер сторінки списку: TmdbPage<DTO> → Paginated<Model>. */
export function mapPage<D, M>(dto: TmdbPage<D>, mapItem: (item: D) => M): Paginated<M> {
  return {
    items: dto.results.map(mapItem),
    page: dto.page,
    totalPages: Math.min(dto.total_pages, TMDB_MAX_PAGE),
    totalResults: dto.total_results,
  };
}

/** Жанр: робимо першу літеру великою (TMDB українською віддає "бойовик"). */
export function mapGenre(dto: TmdbGenreDto): Genre {
  return { id: dto.id, name: dto.name.charAt(0).toUpperCase() + dto.name.slice(1) };
}

/** Фільм у списку (картка каталогу). */
export function mapMovie(dto: TmdbMovieDto): Movie {
  // TMDB повертає "" для невідомої дати — у моделі це null.
  const releaseDate = dto.release_date || null;
  return {
    id: dto.id,
    title: dto.title,
    originalTitle: dto.original_title,
    overview: dto.overview,
    // Відносний шлях → повний URL потрібного розміру.
    posterUrl: tmdbImage(dto.poster_path, 'w342'),
    backdropUrl: tmdbImage(dto.backdrop_path, 'w1280'),
    releaseDate,
    // Рік обчислюємо один раз тут, а не в кожному компоненті.
    year: releaseDate ? Number(releaseDate.slice(0, 4)) : null,
    score: dto.vote_average,
    voteCount: dto.vote_count,
    popularity: dto.popularity,
    genreIds: dto.genre_ids ?? [],
  };
}

/** Детальна інформація про фільм: розширює базову модель Movie. */
export function mapMovieDetails(dto: TmdbMovieDetailsDto): MovieDetails {
  return {
    // Перевикористовуємо mapMovie; у деталях жанри приходять об'єктами, а не id.
    ...mapMovie({ ...dto, genre_ids: dto.genres.map((g) => g.id) }),
    posterUrl: tmdbImage(dto.poster_path, 'w500'), // на сторінці фільму постер більший
    genres: dto.genres.map(mapGenre),
    tagline: dto.tagline ?? '',
    // 0 від TMDB означає "невідомо" → null, щоб UI показав "—".
    runtime: dto.runtime || null,
    status: dto.status,
    budget: dto.budget || null,
    revenue: dto.revenue || null,
    homepage: dto.homepage || null,
    countries: dto.production_countries.map((c) => c.name),
    imdbId: dto.imdb_id,
  };
}

/** Знімальна група: головні актори (у порядку титрів) та режисери. */
export function mapCredits(dto: TmdbCreditsDto): MovieCredits {
  return {
    cast: [...dto.cast]
      .sort((a, b) => a.order - b.order)
      .slice(0, 18)
      .map((c) => ({
        personId: c.id,
        name: c.name,
        character: c.character,
        photoUrl: tmdbImage(c.profile_path, 'w185'),
      })),
    directors: dto.crew
      .filter((c) => c.job === 'Director')
      .map((c) => ({ personId: c.id, name: c.name, job: c.job })),
  };
}
