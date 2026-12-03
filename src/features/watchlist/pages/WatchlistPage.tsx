import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { z } from 'zod';
import { MovieCard } from '@/features/movies/components/MovieCard';
import { MovieGrid } from '@/features/movies/components/MovieGrid';
import { formatDate } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { toast } from '@/shared/store/toastStore';
import { Button } from '@/shared/ui/Button';
import { buttonClasses } from '@/shared/ui/buttonClasses';
import { Dialog } from '@/shared/ui/Dialog';
import { EmptyState } from '@/shared/ui/EmptyState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { WatchlistEntryForm } from '../components/WatchlistEntryForm';
import { useRemoveWithUndo } from '../lib/useRemoveWithUndo';
import { PRIORITIES, WATCH_STATUSES, type WatchlistEntry, type WatchlistEntryInput } from '../model/watchlist';
import { useWatchlistStore } from '../store/watchlistStore';

const SORTS = { added: 'Нещодавно додані', priority: 'Пріоритет', title: 'Назва', score: 'Рейтинг TMDB' } as const;
type Sort = keyof typeof SORTS;

const paramsSchema = z.object({
  status: z.enum(['all', 'planned', 'watching', 'watched']).catch('all'),
  sort: z.enum(['added', 'priority', 'title', 'score']).catch('added'),
});

const priorityWeight = { high: 0, medium: 1, low: 2 };
const comparators: Record<Sort, (a: WatchlistEntry, b: WatchlistEntry) => number> = {
  added: (a, b) => b.addedAt.localeCompare(a.addedAt),
  priority: (a, b) => priorityWeight[a.priority] - priorityWeight[b.priority] || b.addedAt.localeCompare(a.addedAt),
  title: (a, b) => a.movie.title.localeCompare(b.movie.title, 'uk'),
  score: (a, b) => b.movie.score - a.movie.score,
};

const priorityTone = {
  high: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  low: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
};

/**
 * Сторінка watchlist (/watchlist?status=&sort=).
 * Дані — з Zustand (client-owned), фільтр за статусом і сортування — у query params.
 * Лічильники та відфільтрований список обчислюються з даних стору (useMemo),
 * а не зберігаються окремо — так state не дублюється.
 */
export function WatchlistPage() {
  const [params, setParams] = useSearchParams();
  const { status, sort } = paramsSchema.parse({ status: params.get('status') ?? undefined, sort: params.get('sort') ?? undefined });
  const entries = useWatchlistStore((s) => s.entries);
  const update = useWatchlistStore((s) => s.update);
  const removeWithUndo = useRemoveWithUndo();
  const [editing, setEditing] = useState<WatchlistEntry | null>(null);

  const all = useMemo(() => Object.values(entries), [entries]);
  const counts = useMemo(
    () => ({
      all: all.length,
      planned: all.filter((e) => e.status === 'planned').length,
      watching: all.filter((e) => e.status === 'watching').length,
      watched: all.filter((e) => e.status === 'watched').length,
    }),
    [all],
  );
  const visible = useMemo(
    () => all.filter((e) => status === 'all' || e.status === status).sort(comparators[sort]),
    [all, status, sort],
  );

  const setParam = (key: string, value: string, fallback: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === fallback) next.delete(key);
      else next.set(key, value);
      return next;
    });

  const onSave = (values: WatchlistEntryInput) => {
    if (!editing) return;
    update(editing.movie.id, values);
    toast.success('Запис оновлено');
    setEditing(null);
  };

  if (all.length === 0) {
    return (
      <>
        <PageHeader title="Мій watchlist" />
        <EmptyState
          icon="📝"
          title="Ваш watchlist порожній"
          description="Додавайте фільми з каталогу, щоб не загубити їх."
          action={<Link to="/movies" className={buttonClasses('primary')}>Перейти до каталогу</Link>}
        />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Мій watchlist"
        description={`${counts.watched} з ${counts.all} переглянуто · зберігається у вашому браузері`}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Статус" className="flex flex-wrap gap-1 rounded-xl bg-zinc-200/70 p-1 dark:bg-zinc-800">
          {(['all', ...Object.keys(WATCH_STATUSES)] as const).map((s) => (
            <button
              key={s}
              role="tab"
              type="button"
              aria-selected={status === s}
              onClick={() => setParam('status', s, 'all')}
              className={cn('rounded-lg px-3 py-1.5 text-sm', status === s && 'bg-white font-medium shadow-sm dark:bg-zinc-950')}
            >
              {s === 'all' ? 'Усі' : WATCH_STATUSES[s as keyof typeof WATCH_STATUSES]}{' '}
              <span className="text-zinc-500">{counts[s as keyof typeof counts]}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          Сортувати:
          <select
            value={sort}
            onChange={(e) => setParam('sort', e.target.value, 'added')}
            className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 dark:border-zinc-700 dark:bg-zinc-900"
          >
            {Object.entries(SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon="🗂️" title="У цій категорії порожньо" />
      ) : (
        <MovieGrid layout="list">
          {visible.map((entry) => (
            <MovieCard
              key={entry.movie.id}
              movie={entry.movie}
              layout="list"
              subtitle={WATCH_STATUSES[entry.status]}
              actions={
                <>
                  <Button size="sm" variant="secondary" onClick={() => setEditing(entry)}>Редагувати</Button>
                  <Button size="sm" variant="ghost" onClick={() => removeWithUndo(entry.movie.id)}>Видалити</Button>
                </>
              }
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={cn('rounded px-1.5 py-0.5 font-medium', priorityTone[entry.priority])}>
                  {PRIORITIES[entry.priority]} пріоритет
                </span>
                {entry.watchedAt && <span className="text-zinc-500">переглянуто {formatDate(entry.watchedAt)}</span>}
              </div>
              {entry.note && <p className="line-clamp-2 text-xs italic text-zinc-600 dark:text-zinc-400">{entry.note}</p>}
            </MovieCard>
          ))}
        </MovieGrid>
      )}

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={editing ? `«${editing.movie.title}»` : ''}>
        {editing && (
          <WatchlistEntryForm
            key={editing.movie.id}
            defaultValues={{
              status: editing.status,
              priority: editing.priority,
              note: editing.note,
              watchedAt: editing.watchedAt ?? '',
            }}
            submitLabel="Зберегти"
            onSubmit={onSave}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>
    </div>
  );
}
