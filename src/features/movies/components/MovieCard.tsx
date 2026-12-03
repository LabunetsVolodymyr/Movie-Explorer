import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Poster } from '@/shared/ui/Poster';
import { ScoreBadge } from '@/shared/ui/ScoreBadge';
import { cn } from '@/shared/lib/cn';
import type { Movie } from '../model/types';
import { usePrefetchMovie } from '../lib/usePrefetchMovie';

export type CardMovie = Pick<Movie, 'id' | 'title' | 'posterUrl' | 'year' | 'score'>;

interface MovieCardProps {
  movie: CardMovie;
  /** Додатковий рядок під назвою (жанри, роль актора, статус...). */
  subtitle?: ReactNode;
  /**
   * Слот для дій інших фіч (напр. кнопка watchlist). Завдяки слоту фіча movies
   * не імпортує watchlist — залежність не йде у зворотний бік.
   */
  actions?: ReactNode;
  layout?: 'grid' | 'list';
  children?: ReactNode;
}

/** Повторно використовувана картка фільму з prefetch деталей при наведенні/фокусі. */
export function MovieCard({ movie, subtitle, actions, layout = 'grid', children }: MovieCardProps) {
  const prefetch = usePrefetchMovie();
  const onIntent = () => prefetch(movie.id);

  return (
    <article
      className={cn(
        'group relative rounded-xl bg-white shadow-sm ring-1 ring-zinc-200 transition hover:shadow-md dark:bg-zinc-900 dark:ring-zinc-800',
        layout === 'list' ? 'flex gap-4 p-3' : 'flex flex-col',
      )}
    >
      <Link
        to={`/movies/${movie.id}`}
        onMouseEnter={onIntent}
        onFocus={onIntent}
        className={cn('rounded-xl focus-visible:outline-2 focus-visible:outline-brand-500', layout === 'list' ? 'w-20 shrink-0' : 'block')}
        aria-label={`${movie.title}${movie.year ? `, ${movie.year}` : ''}`}
      >
        <Poster src={movie.posterUrl} alt={movie.title} className="w-full" rounded={layout === 'list' ? 'rounded-lg' : 'rounded-t-xl'} />
      </Link>
      <div className={cn('flex flex-1 flex-col gap-1', layout === 'grid' && 'p-3')}>
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug">
            <Link to={`/movies/${movie.id}`} onMouseEnter={onIntent} className="hover:text-brand-600" tabIndex={-1}>
              {movie.title}
            </Link>
          </h3>
          <ScoreBadge score={movie.score} className="shrink-0" />
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {movie.year ?? 'Без дати'}
          {subtitle && <> · {subtitle}</>}
        </p>
        {children}
        {actions && <div className="mt-auto flex flex-wrap gap-2 pt-2">{actions}</div>}
      </div>
    </article>
  );
}
