import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { MovieCard } from '@/features/movies/components/MovieCard';
import { MovieGrid, MovieGridSkeleton } from '@/features/movies/components/MovieGrid';
import { sortMovies } from '@/features/movies/lib/catalogFilters';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { HttpError } from '@/shared/api/httpError';
import { formatDate } from '@/shared/lib/format';
import { useIdParam } from '@/shared/lib/useIdParam';
import { cn } from '@/shared/lib/cn';
import { useLanguage } from '@/shared/store/uiStore';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { Poster } from '@/shared/ui/Poster';
import { Skeleton } from '@/shared/ui/Skeleton';
import { personQueries } from '../api/personQueries';

type RoleSort = 'popularity' | 'newest';

/**
 * Сторінка актора/режисера — DYNAMIC ROUTE /people/:personId.
 * Два паралельні запити: інформація про персону та її фільмографія.
 * Сортування фільмографії — локальний UI state (useState), бо потрібне лише тут.
 */
export function PersonPage() {
  const personId = useIdParam('personId');
  if (personId === null) return <NotFoundPage />;
  return <Person personId={personId} />;
}

function Person({ personId }: { personId: number }) {
  const language = useLanguage();
  const [sort, setSort] = useState<RoleSort>('popularity');
  const [expanded, setExpanded] = useState(false);
  const person = useQuery(personQueries.detail(personId, language));
  const roles = useQuery(personQueries.movies(personId, language));

  const sortedRoles = useMemo(() => {
    if (!roles.data) return [];
    if (sort === 'popularity') return roles.data;
    const order = sortMovies(roles.data.map((r) => r.movie), 'primary_release_date.desc').map((m) => m.id);
    return [...roles.data].sort((a, b) => order.indexOf(a.movie.id) - order.indexOf(b.movie.id));
  }, [roles.data, sort]);

  if (person.isPending) return <Skeleton className="h-80 w-full" />;
  if (person.isError) {
    if (person.error instanceof HttpError && person.error.status === 404) return <NotFoundPage />;
    return <ErrorState error={person.error} onRetry={() => person.refetch()} isRetrying={person.isFetching} />;
  }

  const p = person.data;
  const bio = p.biography || 'Біографія відсутня для обраної мови.';

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-6 sm:flex-row">
        <Poster src={p.photoUrl} alt={p.name} className="w-48 shrink-0" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">{p.name}</h1>
          <p className="text-sm text-zinc-500">
            {p.department}
            {p.birthday && <> · народ. {formatDate(p.birthday)}</>}
            {p.deathday && <> · пом. {formatDate(p.deathday)}</>}
            {p.placeOfBirth && <> · {p.placeOfBirth}</>}
          </p>
          <p className={cn('max-w-3xl whitespace-pre-line leading-relaxed', !expanded && 'line-clamp-6')}>{bio}</p>
          {bio.length > 500 && (
            <button type="button" onClick={() => setExpanded((v) => !v)} className="self-start text-sm font-medium text-brand-600 hover:underline" aria-expanded={expanded}>
              {expanded ? 'Згорнути' : 'Читати далі'}
            </button>
          )}
        </div>
      </section>

      <section aria-labelledby="filmography">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="filmography" className="text-lg font-semibold">
            Фільмографія {roles.data && <span className="text-zinc-500">({roles.data.length})</span>}
          </h2>
          <label className="flex items-center gap-2 text-sm">
            Сортувати:
            <select value={sort} onChange={(e) => setSort(e.target.value as RoleSort)} className="rounded-lg border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-900">
              <option value="popularity">за популярністю</option>
              <option value="newest">спочатку нові</option>
            </select>
          </label>
        </div>
        {roles.isPending ? (
          <MovieGridSkeleton count={5} />
        ) : roles.isError ? (
          <ErrorState error={roles.error} onRetry={() => roles.refetch()} isRetrying={roles.isFetching} />
        ) : sortedRoles.length === 0 ? (
          <EmptyState title="Фільмів не знайдено" />
        ) : (
          <MovieGrid>
            {sortedRoles.slice(0, 40).map(({ movie, role }) => (
              <MovieCard key={movie.id} movie={movie} subtitle={role} />
            ))}
          </MovieGrid>
        )}
      </section>
    </div>
  );
}
