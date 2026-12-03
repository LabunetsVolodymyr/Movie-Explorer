/**
 * Queries і MUTATION для оцінок фільмів (TanStack Query).
 *
 * - useMyRating     — моя оцінка конкретного фільму (dependent query);
 * - useRatedMovies  — список оцінених фільмів (сторінка "Мої оцінки");
 * - useRateMovie    — mutation: поставити/видалити оцінку з optimistic update.
 */
import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { HttpError } from '@/shared/api/httpError';
import { useLanguage } from '@/shared/store/uiStore';
import type { Language } from '@/shared/config/language';
import { useGuestSessionStore } from '../store/guestSessionStore';
import { ratingRepository } from './ratingRepository';

/** Ключі кешу оцінок. `ratedLists()` — префікс для інвалідації всіх сторінок списку разом. */
export const ratingKeys = {
  all: ['rating'] as const,
  mine: (movieId: number) => [...ratingKeys.all, 'mine', movieId] as const,
  ratedLists: () => [...ratingKeys.all, 'rated'] as const,
  rated: (sessionId: string, page: number, language: Language) =>
    [...ratingKeys.ratedLists(), sessionId, page, language] as const,
};

const ratedMoviesQuery = (sessionId: string, page: number, language: Language) =>
  queryOptions({
    queryKey: ratingKeys.rated(sessionId, page, language),
    queryFn: ({ signal }) => ratingRepository.getRatedMovies(sessionId, page, language, signal),
    placeholderData: keepPreviousData,
  });

/**
 * DEPENDENT QUERY: запит виконується лише тоді, коли вже є гостьова сесія
 * (`enabled: Boolean(sessionId)`). Без сесії оцінок ще не може бути, тому
 * немає сенсу звертатися до сервера.
 */
export function useMyRating(movieId: number) {
  const sessionId = useGuestSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: ratingKeys.mine(movieId),
    queryFn: ({ signal }) => ratingRepository.getMyRating(movieId, sessionId!, signal),
    enabled: Boolean(sessionId),
    staleTime: 5 * 60_000,
  });
}

/** Список оцінених фільмів (теж залежить від наявності сесії). */
export function useRatedMovies(page: number) {
  const sessionId = useGuestSessionStore((s) => s.sessionId);
  const language = useLanguage();
  return useQuery({
    ...ratedMoviesQuery(sessionId ?? '', page, language),
    enabled: Boolean(sessionId),
  });
}

/** Створює гостьову сесію "ліниво" — лише при першій оцінці — і зберігає її id у Zustand. */
async function ensureSession(forceNew = false) {
  const store = useGuestSessionStore.getState();
  if (store.sessionId && !forceNew) return store.sessionId;
  const id = await ratingRepository.createGuestSession();
  store.setSession(id);
  return id;
}

/**
 * Виконує запит у межах сесії. Якщо TMDB відповів 401 (сесія протухла),
 * створює нову сесію і повторює запит один раз.
 */
async function withSession<T>(fn: (sessionId: string) => Promise<T>) {
  try {
    return await fn(await ensureSession());
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) {
      return fn(await ensureSession(true));
    }
    throw error;
  }
}

/** value — нова оцінка (1–10) або null, щоб видалити оцінку. */
type RatingVars = { movieId: number; value: number | null };

/**
 * MUTATION: ставить (value) або видаляє (null) оцінку на TMDB.
 *
 * Життєвий цикл:
 * 1. onMutate  — OPTIMISTIC UPDATE: одразу записуємо нову оцінку в кеш, щоб UI
 *                оновився миттєво, і запам'ятовуємо попереднє значення;
 * 2. mutationFn — сам запит POST/DELETE до сервера (через репозиторій);
 * 3. onError   — ROLLBACK: якщо запит впав, повертаємо попереднє значення;
 * 4. onSuccess — фіксуємо значення в кеші;
 * 5. onSettled — ІНВАЛІДАЦІЯ: список "Мої оцінки" став застарілим → перезавантажити.
 */
export function useRateMovie() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['rate-movie'],
    mutationFn: ({ movieId, value }: RatingVars) =>
      withSession((sessionId) =>
        value === null
          ? ratingRepository.removeRating(movieId, sessionId)
          : ratingRepository.rate(movieId, value, sessionId),
      ),
    onMutate: async ({ movieId, value }) => {
      const key = ratingKeys.mine(movieId);
      // Скасовуємо запити, що вже летять, щоб вони не перезаписали optimistic-значення.
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<number | null>(key);
      queryClient.setQueryData(key, value);
      // Повернуте значення стає `context` в onError — звідти беремо дані для відкату.
      return { previous };
    },
    onError: (_error, { movieId }, context) => {
      queryClient.setQueryData(ratingKeys.mine(movieId), context?.previous ?? null);
    },
    onSuccess: (_data, { movieId, value }) => {
      // TMDB оновлює account_states із затримкою, тож одразу не рефетчимо
      // (отримали б старе значення), а довіряємо тому, що щойно відправили.
      queryClient.setQueryData(ratingKeys.mine(movieId), value);
    },
    // Префікс-ключ інвалідує всі сторінки списку "Мої оцінки" одразу.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ratingKeys.ratedLists() }),
  });
}
