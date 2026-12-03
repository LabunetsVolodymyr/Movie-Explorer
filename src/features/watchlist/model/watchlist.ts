/**
 * Модель watchlist: типи, підписи для UI та Zod-схема валідації форми.
 */
import { z } from 'zod';
import type { Movie } from '@/features/movies/model/types';

// Значення → підпис українською. Ключі стають типами (WatchStatus, Priority).
export const WATCH_STATUSES = { planned: 'Хочу переглянути', watching: 'Дивлюсь', watched: 'Переглянуто' } as const;
export const PRIORITIES = { low: 'Низький', medium: 'Середній', high: 'Високий' } as const;

export type WatchStatus = keyof typeof WATCH_STATUSES;
export type Priority = keyof typeof PRIORITIES;

/** "Знімок" фільму на момент додавання — список працює без повторних запитів до API. */
export type WatchlistMovie = Pick<Movie, 'id' | 'title' | 'posterUrl' | 'year' | 'score' | 'genreIds'>;

export interface WatchlistEntry {
  movie: WatchlistMovie;
  status: WatchStatus;
  priority: Priority;
  note: string;
  watchedAt: string | null;
  addedAt: string;
  updatedAt: string;
}

/** Сьогоднішня дата у форматі YYYY-MM-DD (як у <input type="date">). */
const today = () => new Date().toISOString().slice(0, 10);

/**
 * ZOD-валідація форми запису watchlist.
 * Прості правила — у полях (enum, max). Правило, що залежить від КІЛЬКОХ полів
 * (дата обов'язкова лише для статусу "Переглянуто"), — у superRefine.
 * Повідомлення про помилки українською показуються під відповідним полем.
 */
export const watchlistEntrySchema = z
  .object({
    status: z.enum(['planned', 'watching', 'watched']),
    priority: z.enum(['low', 'medium', 'high']),
    note: z.string().trim().max(500, 'Нотатка — до 500 символів'),
    watchedAt: z.string(),
  })
  .superRefine((value, ctx) => {
    // `path` вказує, під яким полем форми показати помилку.
    if (value.status !== 'watched') return;
    if (!value.watchedAt) {
      ctx.addIssue({ code: 'custom', path: ['watchedAt'], message: 'Вкажіть дату перегляду' });
    } else if (value.watchedAt > today()) {
      ctx.addIssue({ code: 'custom', path: ['watchedAt'], message: 'Дата не може бути в майбутньому' });
    }
  });

/** Тип даних форми виводиться зі схеми — тип і валідація не розходяться. */
export type WatchlistEntryInput = z.infer<typeof watchlistEntrySchema>;

export { today };
