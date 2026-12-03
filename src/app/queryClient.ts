/**
 * QueryClient — центральне сховище кешу TanStack Query (server state).
 *
 * Він зберігає всі завантажені дані за ключами, вирішує, коли дані застаріли,
 * і дає API для prefetch / invalidate / setQueryData. Тут задано поведінку
 * за замовчуванням для всіх запитів застосунку.
 */
import { QueryClient } from '@tanstack/react-query';
import { ConfigError, HttpError } from '@/shared/api/httpError';

/**
 * Повторюємо лише тимчасові збої (мережа, 5xx, 429 "забагато запитів").
 * Помилки 4xx і конфігурації повторювати безглуздо — відповідь буде та сама.
 */
function shouldRetry(failureCount: number, error: unknown) {
  if (error instanceof ConfigError) return false;
  if (error instanceof HttpError && error.isClientError && error.status !== 429) return false;
  return failureCount < 2; // максимум 2 автоматичні повтори
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000, // 1 хв дані "свіжі" — повторний перехід на сторінку не робить запиту
      gcTime: 10 * 60_000, // невикористані дані тримаємо в пам'яті 10 хв
      retry: shouldRetry,
      refetchOnWindowFocus: false, // дані про фільми не змінюються щосекунди
    },
    mutations: {
      // Мутації не повторюємо автоматично — користувач бачить помилку і сам натискає "Спробувати ще раз".
      retry: false,
    },
  },
});
