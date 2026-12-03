/**
 * HTTP-клієнт, налаштований саме для TMDB API:
 * базовий URL, авторизація та формат повідомлень про помилки.
 * Репозиторії фіч (movies, people, rating) отримують його як залежність.
 */
import { env, isTmdbConfigured } from '@/shared/config/env';
import { assertConfigured, createHttpClient, type HttpClient, type RequestOptions } from './httpClient';

const baseClient = createHttpClient({
  baseUrl: env.tmdbApiUrl,
  authorize(headers, url) {
    // TMDB має два види ключів:
    // - v4 "API Read Access Token" (JWT, починається з "eyJ") → заголовок Authorization: Bearer;
    // - старий v3 API key (32 символи) → query-параметр api_key.
    if (env.tmdbToken.startsWith('eyJ')) {
      headers.set('Authorization', `Bearer ${env.tmdbToken}`);
    } else {
      url.searchParams.set('api_key', env.tmdbToken);
    }
  },
  // TMDB повертає помилки у форматі { status_code, status_message }.
  parseErrorMessage(body) {
    if (body && typeof body === 'object' && 'status_message' in body) {
      return String(body.status_message);
    }
    return undefined;
  },
});

/**
 * Клієнт TMDB. Перед кожним запитом перевіряє, що токен заданий,
 * інакше кидає ConfigError (UI покаже зрозуміле повідомлення без кнопки retry).
 */
export const tmdbClient: HttpClient = {
  request<T>(path: string, options?: RequestOptions) {
    assertConfigured(
      isTmdbConfigured,
      'VITE_TMDB_TOKEN не задано або має неправильний формат (потрібен токен eyJ… або 32-символьний API key).',
    );
    return baseClient.request<T>(path, options);
  },
};

/**
 * Будує повний URL зображення. TMDB віддає лише шлях (`/abc.jpg`),
 * а розмір обирається префіксом (w185 — маленьке, w1280 — велике).
 */
export function tmdbImage(path: string | null | undefined, size: 'w185' | 'w342' | 'w500' | 'w780' | 'w1280') {
  return path ? `${env.tmdbImageUrl}/${size}${path}` : null;
}
