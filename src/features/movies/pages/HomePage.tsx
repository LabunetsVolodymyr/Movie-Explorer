import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { WatchlistToggleButton } from '@/features/watchlist/components/WatchlistToggleButton';
import { useWatchlistStore } from '@/features/watchlist/store/watchlistStore';
import { useLanguage } from '@/shared/store/uiStore';
import { buttonClasses } from '@/shared/ui/buttonClasses';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { inputClasses } from '@/shared/ui/FormField';
import { movieQueries } from '../api/movieQueries';
import { MovieCard } from '../components/MovieCard';
import { MovieGrid, MovieGridSkeleton } from '../components/MovieGrid';
import { useGenres } from '../lib/useGenres';

/**
 * Головна сторінка (/): форма пошуку (переходить у каталог з ?q=...), жанри
 * (посилання на /movies?genre=...) та тренди тижня (TanStack Query).
 */
export function HomePage() {
  const language = useLanguage();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const trending = useQuery(movieQueries.trending(language));
  const { genres, byId } = useGenres();
  const watchlistCount = useWatchlistStore((s) => Object.keys(s.entries).length);

  return (
    <div className="flex flex-col gap-10">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-800 to-brand-700 px-6 py-12 text-white sm:px-10">
        <h1 className="max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">Знаходьте фільми, ведіть watchlist і ставте власні оцінки</h1>
        <p className="mt-3 max-w-xl text-zinc-300">Каталог TMDB з пошуком, жанрами та сортуванням. Ваш список і налаштування зберігаються в браузері.</p>
        <form
          role="search"
          className="mt-6 flex max-w-xl gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const q = search.trim();
            navigate(q ? `/movies?q=${encodeURIComponent(q)}` : '/movies');
          }}
        >
          <label htmlFor="hero-search" className="sr-only">Пошук фільму</label>
          <input
            id="hero-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Наприклад, «Дюна»"
            className={`${inputClasses} h-11 text-zinc-900 dark:text-zinc-100`}
          />
          <button type="submit" className={buttonClasses('primary', 'md', 'h-11')}>Шукати</button>
        </form>
        {watchlistCount > 0 && (
          <Link to="/watchlist" className="mt-4 inline-block text-sm text-zinc-200 underline underline-offset-4 hover:text-white">
            У вашому watchlist {watchlistCount} фільм(ів) →
          </Link>
        )}
      </section>

      {genres.length > 0 && (
        <section aria-labelledby="genres-title">
          <h2 id="genres-title" className="mb-3 text-lg font-semibold">Жанри</h2>
          <ul className="flex flex-wrap gap-2">
            {genres.map((g) => (
              <li key={g.id}>
                <Link
                  to={`/movies?genre=${g.id}`}
                  className="inline-block rounded-full bg-white px-3 py-1.5 text-sm ring-1 ring-zinc-200 transition hover:bg-brand-600 hover:text-white hover:ring-brand-600 dark:bg-zinc-900 dark:ring-zinc-800"
                >
                  {g.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="trending-title">
        <div className="mb-3 flex items-end justify-between">
          <h2 id="trending-title" className="text-lg font-semibold">У тренді цього тижня</h2>
          <Link to="/movies" className="text-sm font-medium text-brand-600 hover:underline">Увесь каталог →</Link>
        </div>
        {trending.isPending ? (
          <MovieGridSkeleton />
        ) : trending.isError ? (
          <ErrorState error={trending.error} onRetry={() => trending.refetch()} isRetrying={trending.isFetching} />
        ) : trending.data.length === 0 ? (
          <EmptyState title="Поки що порожньо" />
        ) : (
          <MovieGrid>
            {trending.data.slice(0, 15).map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                subtitle={movie.genreIds.slice(0, 2).map((id) => byId.get(id)).filter(Boolean).join(', ')}
                actions={<WatchlistToggleButton movie={movie} />}
              />
            ))}
          </MovieGrid>
        )}
      </section>
    </div>
  );
}
