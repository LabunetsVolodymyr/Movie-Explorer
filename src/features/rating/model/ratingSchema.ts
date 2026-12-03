/**
 * Zod-схема форми оцінки фільму (RatingForm).
 * TMDB приймає значення від 0.5 до 10 з кроком 0.5; в UI — цілі зірки 1–10.
 */
import { z } from 'zod';

export const ratingFormSchema = z.object({
  rating: z
    .number({ error: 'Оберіть оцінку' })
    .min(1, 'Мінімум 1')
    .max(10, 'Максимум 10')
    .multipleOf(0.5)
    // На старті форми оцінка ще не обрана (null) — це дозволено в полі,
    // але refine не пропустить відправку без вибору.
    .nullable()
    .refine((v) => v !== null, 'Оберіть оцінку від 1 до 10'),
  /** Чи позначити фільм як переглянутий у watchlist після успішної оцінки. */
  markWatched: z.boolean(),
});

// z.input — тип ДО валідації (rating може бути null, поки користувач не обрав зірку).
export type RatingFormValues = z.input<typeof ratingFormSchema>;
