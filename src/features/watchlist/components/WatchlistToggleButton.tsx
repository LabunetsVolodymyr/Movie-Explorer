import type { Movie } from '@/features/movies/model/types';
import { toast } from '@/shared/store/toastStore';
import { Button } from '@/shared/ui/Button';
import { useRemoveWithUndo } from '../lib/useRemoveWithUndo';
import { useWatchlistEntry, useWatchlistStore } from '../store/watchlistStore';

/** Швидке додавання/видалення з watchlist (на картках фільмів). Повторно використовуваний компонент. */
export function WatchlistToggleButton({ movie, size = 'sm' }: { movie: Movie; size?: 'sm' | 'md' }) {
  const entry = useWatchlistEntry(movie.id);
  const add = useWatchlistStore((s) => s.add);
  const removeWithUndo = useRemoveWithUndo();

  const onClick = () => {
    if (entry) {
      removeWithUndo(movie.id);
    } else {
      add(movie);
      toast.success(`«${movie.title}» додано до watchlist`);
    }
  };

  return (
    <Button variant={entry ? 'secondary' : 'primary'} size={size} onClick={onClick} aria-pressed={Boolean(entry)} className="flex-1">
      {entry ? '✓ У watchlist' : '+ Watchlist'}
    </Button>
  );
}
