import { Link, useSearchParams } from 'react-router';
import { z } from 'zod';
import { MovieCard } from '@/features/movies/components/MovieCard';
import { MovieGrid, MovieGridSkeleton } from '@/features/movies/components/MovieGrid';
import { buttonClasses } from '@/shared/ui/buttonClasses';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Pagination } from '@/shared/ui/Pagination';
import { useRatedMovies } from '../api/ratingQueries';
import { useGuestSessionStore } from '../store/guestSessionStore';

const pageSchema = z.coerce.number().int().min(1).catch(1);

/**
 * "Мої оцінки" (/ratings?page=): фільми, оцінені в гостьовій сесії TMDB.
 * Server state (TanStack Query); список оновлюється через інвалідацію після mutation.
 */
export function MyRatingsPage() {
  const [params, setParams] = useSearchParams();
  const page = pageSchema.parse(params.get('page') ?? 1);
  const sessionId = useGuestSessionStore((s) => s.sessionId);
  const rated = useRatedMovies(page);

  const header = (
    <PageHeader
      title="Мої оцінки"
      description="Фільми, які ви оцінили. Дані зберігаються на TMDB у вашій гостьовій сесії (оновлення може з’явитись із затримкою)."
    />
  );

  const empty = (
    <EmptyState
      icon="⭐"
      title="Ви ще нічого не оцінили"
      description="Відкрийте сторінку фільму та поставте йому оцінку."
      action={<Link to="/movies" className={buttonClasses('primary')}>До каталогу</Link>}
    />
  );

  if (!sessionId) return <>{header}{empty}</>;

  return (
    <div className="flex flex-col gap-6">
      {header}
      {rated.isPending ? (
        <MovieGridSkeleton count={5} />
      ) : rated.isError ? (
        <ErrorState error={rated.error} onRetry={() => rated.refetch()} isRetrying={rated.isFetching} />
      ) : rated.data.items.length === 0 ? (
        empty
      ) : (
        <>
          <MovieGrid busy={rated.isPlaceholderData}>
            {rated.data.items.map((movie) => (
              <MovieCard key={movie.id} movie={movie}>
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400">Моя оцінка: {movie.myRating}/10</p>
              </MovieCard>
            ))}
          </MovieGrid>
          <Pagination
            page={page}
            totalPages={rated.data.totalPages}
            onChange={(p) => setParams(p > 1 ? { page: String(p) } : {})}
            disabled={rated.isPlaceholderData}
          />
        </>
      )}
    </div>
  );
}
