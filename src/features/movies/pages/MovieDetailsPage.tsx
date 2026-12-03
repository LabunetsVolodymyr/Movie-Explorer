import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { RatingForm } from '@/features/rating/components/RatingForm';
import { WatchlistPanel } from '@/features/watchlist/components/WatchlistPanel';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { HttpError } from '@/shared/api/httpError';
import { formatDate, formatMoney, formatRuntime } from '@/shared/lib/format';
import { useIdParam } from '@/shared/lib/useIdParam';
import { useLanguage } from '@/shared/store/uiStore';
import { Button } from '@/shared/ui/Button';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Poster } from '@/shared/ui/Poster';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { Skeleton } from '@/shared/ui/Skeleton';
import { movieQueries } from '../api/movieQueries';
import { CastList } from '../components/CastList';
import { MovieCard } from '../components/MovieCard';
import { MovieGrid } from '../components/MovieGrid';

/**
 * Сторінка фільму — DYNAMIC ROUTE /movies/:movieId.
 * Спочатку перевіряємо параметр з URL: невалідний id (/movies/abc) → 404.
 */
export function MovieDetailsPage() {
  const movieId = useIdParam('movieId');
  if (movieId === null) return <NotFoundPage />;
  return <MovieDetails movieId={movieId} />;
}

function MovieDetails({ movieId }: { movieId: number }) {
  const language = useLanguage();
  const navigate = useNavigate();
  // Основний запит: без нього сторінку показати не можна.
  // Якщо курсор уже наводився на картку — дані є в кеші завдяки prefetch.
  const details = useQuery(movieQueries.detail(movieId, language));
  // Другорядні дані вантажаться паралельно; їхня помилка не ламає сторінку —
  // показується лише в своєму блоці з кнопкою повтору.
  const credits = useQuery(movieQueries.credits(movieId, language));
  const similar = useQuery(movieQueries.similar(movieId, language));

  if (details.isPending) return <DetailsSkeleton />;
  if (details.isError) {
    // 404 від TMDB — показуємо сторінку "не знайдено"; інші помилки — з кнопкою повтору.
    if (details.error instanceof HttpError && details.error.status === 404) return <NotFoundPage />;
    return <ErrorState error={details.error} onRetry={() => details.refetch()} isRetrying={details.isFetching} />;
  }

  const movie = details.data;
  const directors = credits.data?.directors ?? [];

  return (
    <article className="flex flex-col gap-8">
      <div className="relative -mx-4 -mt-6 overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-3xl">
        {movie.backdropUrl && (
          <img src={movie.backdropUrl} alt="" className="absolute inset-0 size-full object-cover" aria-hidden="true" />
        )}
        <div className="relative bg-gradient-to-r from-zinc-950/95 via-zinc-950/85 to-zinc-950/60 p-6 text-white sm:p-10">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="mb-4 text-zinc-200 hover:bg-white/10">
            ← Назад
          </Button>
          <div className="flex flex-col gap-6 md:flex-row">
            <Poster src={movie.posterUrl} alt={movie.title} className="w-44 shrink-0 shadow-2xl md:w-56" />
            <div className="flex flex-col gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                {movie.title} {movie.year && <span className="font-normal text-zinc-400">({movie.year})</span>}
              </h1>
              {movie.originalTitle !== movie.title && <p className="text-sm text-zinc-400">{movie.originalTitle}</p>}
              {movie.tagline && <p className="italic text-zinc-300">«{movie.tagline}»</p>}
              <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
                <ScoreBadge score={movie.score} className="text-sm" />
                <span>{movie.voteCount.toLocaleString('uk-UA')} голосів</span>
                {formatRuntime(movie.runtime) && <span>· {formatRuntime(movie.runtime)}</span>}
              </div>
              <ul className="flex flex-wrap gap-2" aria-label="Жанри">
                {movie.genres.map((g) => (
                  <li key={g.id}>
                    <Link to={`/movies?genre=${g.id}`} className="rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/20">
                      {g.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="max-w-3xl leading-relaxed text-zinc-200">{movie.overview || 'Опис відсутній для обраної мови.'}</p>
              {directors.length > 0 && (
                <p className="text-sm text-zinc-300">
                  Режисер:{' '}
                  {directors.map((d, i) => (
                    <span key={d.personId}>
                      {i > 0 && ', '}
                      <Link to={`/people/${d.personId}`} className="font-medium text-white underline-offset-2 hover:underline">{d.name}</Link>
                    </span>
                  ))}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="cast-title">
            <h2 id="cast-title" className="mb-3 text-lg font-semibold">Акторський склад</h2>
            {credits.isPending ? (
              <div className="flex gap-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-52 w-28 shrink-0" />)}</div>
            ) : credits.isError ? (
              <ErrorState compact error={credits.error} onRetry={() => credits.refetch()} isRetrying={credits.isFetching} />
            ) : credits.data.cast.length === 0 ? (
              <p className="text-sm text-zinc-500">Інформація про акторів відсутня.</p>
            ) : (
              <CastList cast={credits.data.cast} />
            )}
          </section>

          <section aria-labelledby="facts-title">
            <h2 id="facts-title" className="mb-3 text-lg font-semibold">Факти</h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl bg-white p-5 text-sm shadow-sm ring-1 ring-zinc-200 sm:grid-cols-3 dark:bg-zinc-900 dark:ring-zinc-800">
              <Fact label="Дата виходу" value={formatDate(movie.releaseDate)} />
              <Fact label="Статус" value={movie.status} />
              <Fact label="Країни" value={movie.countries.join(', ') || '—'} />
              <Fact label="Бюджет" value={formatMoney(movie.budget)} />
              <Fact label="Збори" value={formatMoney(movie.revenue)} />
              <Fact
                label="Посилання"
                value={
                  movie.imdbId ? (
                    <a href={`https://www.imdb.com/title/${movie.imdbId}/`} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">IMDb ↗</a>
                  ) : '—'
                }
              />
            </dl>
          </section>

          <section aria-labelledby="similar-title">
            <h2 id="similar-title" className="mb-3 text-lg font-semibold">Схожі фільми</h2>
            {similar.isPending ? (
              <Skeleton className="h-40 w-full" />
            ) : similar.isError ? (
              <ErrorState compact error={similar.error} onRetry={() => similar.refetch()} isRetrying={similar.isFetching} />
            ) : similar.data.length === 0 ? (
              <p className="text-sm text-zinc-500">Рекомендацій поки немає.</p>
            ) : (
              <MovieGrid className="lg:grid-cols-4">
                {similar.data.slice(0, 8).map((m) => <MovieCard key={m.id} movie={m} />)}
              </MovieGrid>
            )}
          </section>
        </div>

        {/* Права колонка: mutation (оцінка на TMDB) + client-owned CRUD (watchlist). */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <RatingForm movie={movie} />
          <WatchlistPanel movie={movie} />
        </aside>
      </div>
    </article>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div role="status" aria-label="Завантаження фільму" className="flex flex-col gap-6 md:flex-row">
      <Skeleton className="aspect-[2/3] w-56 shrink-0" />
      <div className="flex flex-1 flex-col gap-3">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}
