/**
 * Repository оцінок — тут живе MUTATION на сервері (POST / DELETE).
 *
 * TMDB дозволяє ставити оцінки без реєстрації через "гостьову сесію":
 * спочатку отримуємо guest_session_id, а потім передаємо його в кожен запит.
 * Id сесії зберігається на клієнті (guestSessionStore, Zustand + persist).
 */
import { tmdbClient } from '@/shared/api/tmdbClient';
import type { HttpClient } from '@/shared/api/httpClient';
import { mapMovie, mapPage } from '@/features/movies/api/movie.mappers';
import type { TmdbMovieDto, TmdbPage } from '@/features/movies/api/tmdb.dto';
import type { Paginated } from '@/features/movies/model/types';
import type { Language } from '@/shared/config/language';
import type { RatedMovie } from '../model/types';

/** Стан фільму для поточної сесії: rated — або { value }, або false (не оцінено). */
interface AccountStateDto {
  id: number;
  rated: { value: number } | false;
}

interface StatusDto {
  success: boolean;
  status_message: string;
}

export interface RatingRepository {
  /** Створює гостьову сесію TMDB і повертає її id. */
  createGuestSession(): Promise<string>;
  /** Моя оцінка фільму або null, якщо фільм ще не оцінено. */
  getMyRating(movieId: number, sessionId: string, signal?: AbortSignal): Promise<number | null>;
  /** Поставити/змінити оцінку (POST) — mutation. */
  rate(movieId: number, value: number, sessionId: string): Promise<void>;
  /** Видалити оцінку (DELETE) — mutation. */
  removeRating(movieId: number, sessionId: string): Promise<void>;
  /** Сторінка "Мої оцінки": усі фільми, оцінені в цій сесії. */
  getRatedMovies(sessionId: string, page: number, language: Language, signal?: AbortSignal): Promise<Paginated<RatedMovie>>;
}

export function createTmdbRatingRepository(http: HttpClient): RatingRepository {
  return {
    async createGuestSession() {
      const dto = await http.request<{ success: boolean; guest_session_id: string }>(
        '/authentication/guest_session/new',
      );
      return dto.guest_session_id;
    },

    async getMyRating(movieId, sessionId, signal) {
      const dto = await http.request<AccountStateDto>(`/movie/${movieId}/account_states`, {
        query: { guest_session_id: sessionId },
        signal,
      });
      return dto.rated ? dto.rated.value : null;
    },

    async rate(movieId, value, sessionId) {
      await http.request<StatusDto>(`/movie/${movieId}/rating`, {
        method: 'POST',
        query: { guest_session_id: sessionId },
        body: { value },
      });
    },

    async removeRating(movieId, sessionId) {
      await http.request<StatusDto>(`/movie/${movieId}/rating`, {
        method: 'DELETE',
        query: { guest_session_id: sessionId },
      });
    },

    async getRatedMovies(sessionId, page, language, signal) {
      const dto = await http.request<TmdbPage<TmdbMovieDto & { rating: number }>>(
        `/guest_session/${sessionId}/rated/movies`,
        { query: { page, language, sort_by: 'created_at.desc' }, signal },
      );
      // Перевикористовуємо маппер фільмів і додаємо поле з моєю оцінкою.
      return mapPage(dto, (item) => ({ ...mapMovie(item), myRating: item.rating }));
    },
  };
}

export const ratingRepository = createTmdbRatingRepository(tmdbClient);
