/**
 * HTTP-клієнт — найнижчий рівень data-access шару.
 *
 * Це ЄДИНЕ місце в застосунку, де викликається `fetch`. Repository-шар працює
 * лише з інтерфейсом `HttpClient`, а UI-компоненти взагалі не знають про HTTP.
 * Завдяки цьому всю мережеву логіку (URL, заголовки, JSON, помилки) можна
 * змінити в одному файлі.
 */
import { ConfigError, HttpError, NetworkError } from './httpError';

/** Допустимі значення query-параметрів; порожні (null/undefined/'') відкидаються. */
type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Query-параметри, які додаються до URL (`?page=1&language=uk-UA`). */
  query?: Record<string, QueryValue>;
  /** Тіло запиту — серіалізується в JSON. */
  body?: unknown;
  /** Сигнал скасування: TanStack Query передає його, щоб обірвати застарілий запит. */
  signal?: AbortSignal;
}

/** Контракт HTTP-клієнта, від якого залежать репозиторії (а не від fetch напряму). */
export interface HttpClient {
  request<T>(path: string, options?: RequestOptions): Promise<T>;
}

interface HttpClientConfig {
  baseUrl: string;
  /** Додає авторизацію до кожного запиту (заголовок або query-параметр). */
  authorize?: (headers: Headers, url: URL) => void;
  /** Дістає текст помилки з тіла відповіді конкретного API. */
  parseErrorMessage?: (body: unknown) => string | undefined;
}

/**
 * Фабрика HTTP-клієнта. Повертає об'єкт з одним методом `request`, який:
 * 1) будує URL з query-параметрами;
 * 2) додає заголовки та авторизацію;
 * 3) виконує fetch і перетворює мережеві/HTTP-помилки на власні класи помилок;
 * 4) розбирає JSON-відповідь.
 */
export function createHttpClient(config: HttpClientConfig): HttpClient {
  return {
    async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
      // 1. URL + query-параметри (порожні значення не відправляємо).
      const url = new URL(config.baseUrl + path);
      for (const [key, value] of Object.entries(options.query ?? {})) {
        if (value !== undefined && value !== null && value !== '') {
          url.searchParams.set(key, String(value));
        }
      }

      // 2. Заголовки. Content-Type потрібен лише коли є тіло (POST/PUT...).
      const headers = new Headers({ Accept: 'application/json' });
      if (options.body !== undefined) headers.set('Content-Type', 'application/json;charset=utf-8');
      config.authorize?.(headers, url);

      // 3. Сам запит. Якщо fetch впав — це мережева проблема (немає інтернету).
      let response: Response;
      try {
        response = await fetch(url, {
          method: options.method ?? 'GET',
          headers,
          body: options.body === undefined ? undefined : JSON.stringify(options.body),
          signal: options.signal,
        });
      } catch (error) {
        // Скасування запиту (AbortError) — не помилка для користувача, прокидаємо як є.
        if (error instanceof DOMException && error.name === 'AbortError') throw error;
        throw new NetworkError();
      }

      // 4. Розбір відповіді. Деякі відповіді можуть бути порожніми.
      const text = await response.text();
      const data: unknown = text ? JSON.parse(text) : null;

      // Статус 4xx/5xx перетворюємо на HttpError, щоб UI і QueryClient
      // могли вирішити, що показати і чи варто повторювати запит.
      if (!response.ok) {
        const message =
          config.parseErrorMessage?.(data) ?? `Помилка запиту: ${response.status} ${response.statusText}`;
        throw new HttpError(response.status, message);
      }
      return data as T;
    },
  };
}

/** Кидає ConfigError, якщо застосунок не налаштований (наприклад, немає API-токена). */
export function assertConfigured(condition: boolean, message: string): asserts condition {
  if (!condition) throw new ConfigError(message);
}
