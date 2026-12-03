import { useCallback } from 'react';
import { toast } from '@/shared/store/toastStore';
import { useWatchlistStore } from '../store/watchlistStore';

/** Видаляє запис і показує toast з кнопкою "Повернути" замість блокуючого confirm(). */
export function useRemoveWithUndo() {
  const remove = useWatchlistStore((s) => s.remove);
  const restore = useWatchlistStore((s) => s.restore);
  return useCallback(
    (movieId: number) => {
      const removed = remove(movieId);
      if (removed) {
        toast.info(`«${removed.movie.title}» прибрано з watchlist`, {
          label: 'Повернути',
          onClick: () => restore(removed),
        });
      }
    },
    [remove, restore],
  );
}
