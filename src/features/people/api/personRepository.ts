/**
 * Repository персон (акторів, режисерів) — друга server-side сутність,
 * пов'язана з фільмами через credits (хто знімався / хто режисер).
 * Як і movieRepository, приховує ендпоїнти TMDB і формат відповіді.
 */
import { tmdbClient } from '@/shared/api/tmdbClient';
import type { HttpClient } from '@/shared/api/httpClient';
import { tmdbImage } from '@/shared/api/tmdbClient';
import { mapMovie } from '@/features/movies/api/movie.mappers';
import type { TmdbMovieDto } from '@/features/movies/api/tmdb.dto';
import type { Language } from '@/shared/config/language';
import type { Person, PersonMovieRole } from '../model/types';

// DTO відповідей TMDB — використовуються лише всередині цього файлу.
interface TmdbPersonDto {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  known_for_department: string;
  profile_path: string | null;
}

interface TmdbPersonCreditsDto {
  cast: (TmdbMovieDto & { character: string })[];
  crew: (TmdbMovieDto & { job: string })[];
}

interface Ctx {
  language: Language;
  signal?: AbortSignal;
}

/** Контракт репозиторію персон для решти застосунку. */
export interface PersonRepository {
  /** Біографія, дати, фото (dynamic route /people/:personId). */
  getById(id: number, ctx: Ctx): Promise<Person>;
  /** Фільмографія: фільми, у яких людина брала участь, разом з її роллю. */
  getMovieRoles(id: number, ctx: Ctx): Promise<PersonMovieRole[]>;
}

export function createTmdbPersonRepository(http: HttpClient): PersonRepository {
  return {
    async getById(id, { language, signal }) {
      const dto = await http.request<TmdbPersonDto>(`/person/${id}`, { query: { language }, signal });
      // DTO → доменна модель Person (camelCase + повний URL фото).
      return {
        id: dto.id,
        name: dto.name,
        biography: dto.biography,
        birthday: dto.birthday,
        deathday: dto.deathday,
        placeOfBirth: dto.place_of_birth,
        department: dto.known_for_department,
        photoUrl: tmdbImage(dto.profile_path, 'w342'),
      };
    },

    async getMovieRoles(id, { language, signal }) {
      const dto = await http.request<TmdbPersonCreditsDto>(`/person/${id}/movie_credits`, {
        query: { language },
        signal,
      });
      // Одна людина може бути у фільмі кілька разів (актор + продюсер + режисер).
      // Об'єднуємо ролі в один запис на фільм, щоб у фільмографії не було дублікатів.
      const byMovie = new Map<number, PersonMovieRole>();
      for (const credit of [...dto.cast.map((c) => ({ ...c, role: c.character })), ...dto.crew.map((c) => ({ ...c, role: c.job }))]) {
        const existing = byMovie.get(credit.id);
        if (existing) {
          if (credit.role && !existing.role.includes(credit.role)) existing.role += `, ${credit.role}`;
        } else {
          byMovie.set(credit.id, { movie: mapMovie(credit), role: credit.role || '—' });
        }
      }
      // За замовчуванням — найвідоміші фільми спочатку.
      return [...byMovie.values()].sort((a, b) => b.movie.popularity - a.movie.popularity);
    },
  };
}

export const personRepository = createTmdbPersonRepository(tmdbClient);
