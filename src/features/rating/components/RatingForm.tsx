import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { Movie } from '@/features/movies/model/types';
import { useWatchlistStore } from '@/features/watchlist/store/watchlistStore';
import { toast } from '@/shared/store/toastStore';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Skeleton } from '@/shared/ui/Skeleton';
import { StarRatingInput } from '@/shared/ui/StarRatingInput';
import { useMyRating, useRateMovie } from '../api/ratingQueries';
import { ratingFormSchema, type RatingFormValues } from '../model/ratingSchema';

/**
 * Форма оцінки фільму — форма, що виконує РЕАЛЬНУ ПРЕДМЕТНУ ОПЕРАЦІЮ:
 * відправляє оцінку на сервер TMDB (mutation) і, за бажанням, позначає
 * фільм переглянутим у локальному watchlist (Zustand).
 *
 * React Hook Form керує станом полів, Zod (через zodResolver) — валідацією.
 */
export function RatingForm({ movie }: { movie: Movie }) {
  const id = useId();
  const myRating = useMyRating(movie.id); // server state: поточна оцінка
  const rate = useRateMovie(); // mutation: POST/DELETE оцінки
  const markWatched = useWatchlistStore((s) => s.markWatched); // client state

  const current = myRating.data ?? null;

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<RatingFormValues>({
    resolver: zodResolver(ratingFormSchema), // валідація Zod-схемою перед onSubmit
    // `values` синхронізує форму з даними з сервера (коли useMyRating завантажиться),
    // а keepDirtyValues не перезаписує те, що користувач уже змінив.
    values: { rating: current, markWatched: true },
    resetOptions: { keepDirtyValues: true },
  });

  // Викликається лише якщо дані пройшли Zod-валідацію.
  const submit = (values: RatingFormValues) => {
    const vars = { movieId: movie.id, value: values.rating! };
    // Помилка показується під формою з кнопкою "Спробувати ще раз" (див. нижче).
    rate.mutate(vars, {
      onSuccess: () => {
        if (values.markWatched) markWatched(movie);
        toast.success(`Оцінку ${vars.value}/10 збережено на TMDB`);
        reset({ rating: vars.value, markWatched: values.markWatched });
      },
    });
  };

  const removeRating = () =>
    rate.mutate(
      { movieId: movie.id, value: null },
      {
        onSuccess: () => {
          toast.info('Оцінку видалено');
          reset({ rating: null, markWatched: true });
        },
      },
    );

  if (myRating.isLoading) {
    return <Skeleton className="h-40 w-full rounded-2xl" />;
  }

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <h2 id={`${id}-title`} className="font-semibold">Моя оцінка</h2>
      <p className="mb-3 text-xs text-zinc-500">
        {current ? `Ви оцінили фільм на ${current}/10.` : 'Оцінка зберігається на TMDB через гостьову сесію.'}
      </p>

      {myRating.isError && (
        <div className="mb-3">
          <ErrorState compact error={myRating.error} title="Не вдалося отримати вашу оцінку" onRetry={() => myRating.refetch()} isRetrying={myRating.isFetching} />
        </div>
      )}

      <form onSubmit={handleSubmit(submit)} noValidate className="flex flex-col gap-3">
        <Controller
          control={control}
          name="rating"
          render={({ field }) => (
            <StarRatingInput
              label="Оцінка фільму від 1 до 10"
              value={field.value}
              onChange={field.onChange}
              invalid={Boolean(errors.rating)}
              disabled={rate.isPending}
            />
          )}
        />
        {errors.rating && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{errors.rating.message}</p>}

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('markWatched')} className="size-4 accent-brand-600" />
          Позначити як переглянутий у watchlist
        </label>

        {/* RETRY: якщо mutation впала — показуємо помилку і даємо повторити ту саму дію. */}
        {rate.isError && !rate.isPending && (
          <ErrorState
            compact
            error={rate.error}
            title={rate.variables?.value === null ? 'Оцінку не видалено' : 'Оцінку не збережено'}
            onRetry={() => (rate.variables?.value === null ? removeRating() : handleSubmit(submit)())}
          />
        )}

        <div className="flex flex-wrap gap-2">
          {/* PENDING STATE: під час mutation кнопка показує спінер і "Зберігаю…", поля заблоковані. */}
          <Button type="submit" size="sm" isLoading={rate.isPending && rate.variables?.value !== null} disabled={rate.isPending || (!isDirty && current !== null)}>
            {rate.isPending ? 'Зберігаю…' : current ? 'Оновити оцінку' : 'Оцінити'}
          </Button>
          {current !== null && (
            <Button size="sm" variant="ghost" onClick={removeRating} isLoading={rate.isPending && rate.variables?.value === null} disabled={rate.isPending}>
              Видалити оцінку
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
