/**
 * Власні класи помилок data-access шару.
 * Різні типи помилок дозволяють по-різному реагувати на них:
 * - QueryClient не повторює 4xx і ConfigError (повтор нічого не змінить);
 * - сторінки показують 404 як "не знайдено", а не як збій;
 * - ErrorState ховає кнопку "Спробувати ще раз" для помилок конфігурації.
 */

/** Сервер відповів статусом 4xx/5xx. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }

  /** 4xx — помилка запиту (неправильні дані, немає доступу, не знайдено). */
  get isClientError() {
    return this.status >= 400 && this.status < 500;
  }
}

/** Застосунок неправильно налаштований (наприклад, немає VITE_TMDB_TOKEN). */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

/** Запит взагалі не дійшов до сервера (офлайн, DNS, CORS). */
export class NetworkError extends Error {
  constructor() {
    super('Немає з’єднання з сервером. Перевірте інтернет і спробуйте ще раз.');
    this.name = 'NetworkError';
  }
}

/** Перетворює будь-яку помилку на зрозумілий користувачу текст українською. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof HttpError) {
    if (error.status === 401) return 'Сервер відхилив ключ доступу TMDB (401).';
    if (error.status === 404) return 'Нічого не знайдено (404).';
    if (error.status === 429) return 'Забагато запитів. Зачекайте кілька секунд.';
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return 'Невідома помилка';
}
