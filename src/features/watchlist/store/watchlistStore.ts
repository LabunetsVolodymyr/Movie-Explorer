/**
 * Watchlist — CLIENT-OWNED сутність з повним CRUD у Zustand.
 *
 * Чому не TMDB: для гостьових сесій TMDB не має watchlist, тож список
 * належить браузеру користувача. Це client state (а не server state),
 * тому він живе в Zustand, а не в TanStack Query.
 *
 * PERSISTENCE: middleware `persist` автоматично зберігає стан у localStorage
 * (ключ "movie-explorer:watchlist") і відновлює його після перезавантаження.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Movie } from '@/features/movies/model/types';
import { today, type WatchlistEntry, type WatchlistEntryInput } from '../model/watchlist';

interface WatchlistState {
  /** Записи за id фільму — швидкий пошук "чи є фільм у списку" без перебору масиву. */
  entries: Record<number, WatchlistEntry>;
  /** Create — додати фільм */
  add: (movie: Movie, input?: Partial<WatchlistEntryInput>) => void;
  /** Update — змінити статус, пріоритет, нотатку, дату */
  update: (movieId: number, input: WatchlistEntryInput) => void;
  /** Delete; повертає видалений запис, щоб можна було зробити "Повернути" (undo). */
  remove: (movieId: number) => WatchlistEntry | undefined;
  /** Відновлює видалений запис (undo). */
  restore: (entry: WatchlistEntry) => void;
  /** Позначити переглянутим (викликається після оцінки фільму). */
  markWatched: (movie: Movie) => void;
}

/**
 * Зберігаємо лише невеликий "знімок" фільму (назва, постер, рік...).
 * Так watchlist відображається миттєво й офлайн, без окремого запиту на кожен фільм.
 */
const toSnapshot = (m: Movie): WatchlistEntry['movie'] => ({
  id: m.id,
  title: m.title,
  posterUrl: m.posterUrl,
  year: m.year,
  score: m.score,
  genreIds: m.genreIds,
});

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set, get) => ({
      entries: {},

      add: (movie, input = {}) => {
        const now = new Date().toISOString();
        // Стан у Zustand незмінний (immutable): створюємо новий об'єкт, а не мутуємо старий.
        set((s) => ({
          entries: {
            ...s.entries,
            [movie.id]: {
              movie: toSnapshot(movie),
              status: input.status ?? 'planned',
              priority: input.priority ?? 'medium',
              note: input.note ?? '',
              watchedAt: input.watchedAt || null,
              addedAt: now,
              updatedAt: now,
            },
          },
        }));
      },

      update: (movieId, input) => {
        const entry = get().entries[movieId];
        if (!entry) return;
        set((s) => ({
          entries: {
            ...s.entries,
            [movieId]: {
              ...entry,
              ...input,
              // Дата перегляду має сенс лише для статусу "Переглянуто".
              watchedAt: input.status === 'watched' ? input.watchedAt : null,
              updatedAt: new Date().toISOString(),
            },
          },
        }));
      },

      remove: (movieId) => {
        const entry = get().entries[movieId];
        set((s) => {
          const entries = { ...s.entries };
          delete entries[movieId];
          return { entries };
        });
        return entry;
      },

      restore: (entry) => set((s) => ({ entries: { ...s.entries, [entry.movie.id]: entry } })),

      markWatched: (movie) => {
        const existing = get().entries[movie.id];
        if (existing) {
          // Фільм уже в списку — змінюємо лише статус, нотатку й пріоритет зберігаємо.
          get().update(movie.id, {
            status: 'watched',
            priority: existing.priority,
            note: existing.note,
            watchedAt: existing.watchedAt ?? today(),
          });
        } else {
          get().add(movie, { status: 'watched', watchedAt: today() });
        }
      },
    }),
    {
      name: 'movie-explorer:watchlist', // ключ у localStorage
      version: 1, // для майбутніх міграцій формату даних
      storage: createJSONStorage(() => localStorage),
      // Зберігаємо лише дані, а не функції-екшени.
      partialize: (s) => ({ entries: s.entries }),
    },
  ),
);

/**
 * Селектор одного запису. Компонент підписується лише на свій фільм
 * і не перерендерюється, коли змінюються інші записи.
 */
export const useWatchlistEntry = (movieId: number) => useWatchlistStore((s) => s.entries[movieId]);
