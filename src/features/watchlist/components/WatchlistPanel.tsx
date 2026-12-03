import { useState } from 'react';
import type { Movie } from '@/features/movies/model/types';
import { toast } from '@/shared/store/toastStore';
import { Button } from '@/shared/ui/Button';
import { Dialog } from '@/shared/ui/Dialog';
import { formatDate } from '@/shared/lib/format';
import { PRIORITIES, WATCH_STATUSES, type WatchlistEntryInput } from '../model/watchlist';
import { useRemoveWithUndo } from '../lib/useRemoveWithUndo';
import { useWatchlistEntry, useWatchlistStore } from '../store/watchlistStore';
import { WatchlistEntryForm } from './WatchlistEntryForm';

/** Блок watchlist на сторінці фільму: повний CRUD — створити / переглянути / змінити / видалити. */
export function WatchlistPanel({ movie }: { movie: Movie }) {
  const entry = useWatchlistEntry(movie.id);
  const add = useWatchlistStore((s) => s.add);
  const update = useWatchlistStore((s) => s.update);
  const removeWithUndo = useRemoveWithUndo();
  const [editing, setEditing] = useState(false);

  const defaults: WatchlistEntryInput = entry
    ? { status: entry.status, priority: entry.priority, note: entry.note, watchedAt: entry.watchedAt ?? '' }
    : { status: 'planned', priority: 'medium', note: '', watchedAt: '' };

  const onSubmit = (values: WatchlistEntryInput) => {
    if (entry) {
      update(movie.id, values);
      toast.success('Запис оновлено');
    } else {
      add(movie, values);
      toast.success(`«${movie.title}» додано до watchlist`);
    }
    setEditing(false);
  };

  return (
    <section aria-labelledby="watchlist-panel" className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800">
      <h2 id="watchlist-panel" className="mb-3 font-semibold">Мій watchlist</h2>
      {entry ? (
        <dl className="mb-4 grid grid-cols-2 gap-2 text-sm">
          <dt className="text-zinc-500">Статус</dt>
          <dd className="font-medium">{WATCH_STATUSES[entry.status]}</dd>
          <dt className="text-zinc-500">Пріоритет</dt>
          <dd>{PRIORITIES[entry.priority]}</dd>
          {entry.watchedAt && (
            <>
              <dt className="text-zinc-500">Переглянуто</dt>
              <dd>{formatDate(entry.watchedAt)}</dd>
            </>
          )}
          {entry.note && <dd className="col-span-2 rounded-lg bg-zinc-100 p-2 text-zinc-700 italic dark:bg-zinc-800 dark:text-zinc-300">{entry.note}</dd>}
        </dl>
      ) : (
        <p className="mb-4 text-sm text-zinc-500">Фільму ще немає у вашому списку.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setEditing(true)}>{entry ? 'Редагувати' : '+ Додати з нотаткою'}</Button>
        {entry && (
          <Button size="sm" variant="ghost" onClick={() => removeWithUndo(movie.id)}>Видалити</Button>
        )}
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title={entry ? 'Редагувати запис' : 'Додати до watchlist'}>
        <WatchlistEntryForm
          defaultValues={defaults}
          submitLabel={entry ? 'Зберегти' : 'Додати'}
          onSubmit={onSubmit}
          onCancel={() => setEditing(false)}
        />
      </Dialog>
    </section>
  );
}
