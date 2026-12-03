import { useEffect, useId, useState } from 'react';
import { useDebouncedValue } from '@/shared/lib/useDebouncedValue';
import { Button } from '@/shared/ui/Button';
import { inputClasses } from '@/shared/ui/FormField';
import { cn } from '@/shared/lib/cn';
import { MOVIE_SORTS, type Genre, type MovieCatalogQuery, type MovieSort } from '../model/types';

interface CatalogFiltersProps {
  query: MovieCatalogQuery;
  genres: Genre[];
  onChange: (patch: Partial<MovieCatalogQuery>) => void;
  onReset: () => void;
}

const currentYear = new Date().getFullYear();
const years = Array.from({ length: currentYear - 1949 }, (_, i) => currentYear + 1 - i);

/**
 * Панель фільтрів каталогу: пошук, жанр, рік, сортування.
 * Компонент не зберігає фільтри сам — отримує їх з URL (props `query`)
 * і повідомляє про зміни через onChange. Локальний state лише для тексту пошуку,
 * щоб застосовувати його з затримкою (debounce) і не слати запит на кожну літеру.
 */
export function CatalogFilters({ query, genres, onChange, onReset }: CatalogFiltersProps) {
  const id = useId();
  const [search, setSearch] = useState(query.search);
  const debounced = useDebouncedValue(search.trim(), 450);

  // URL → input (e.g. back/forward navigation or reset).
  const [syncedSearch, setSyncedSearch] = useState(query.search);
  if (syncedSearch !== query.search) {
    setSyncedSearch(query.search);
    setSearch(query.search);
  }

  // input → URL (debounced).
  useEffect(() => {
    if (debounced !== query.search) onChange({ search: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to typing
  }, [debounced]);

  const hasFilters = Boolean(query.search || query.genreId || query.year || query.sort !== 'popularity.desc');

  return (
    <form
      role="search"
      aria-label="Фільтри каталогу"
      className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] dark:bg-zinc-900 dark:ring-zinc-800"
      onSubmit={(e) => {
        e.preventDefault();
        onChange({ search: search.trim() });
      }}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-q`} className="text-xs font-medium text-zinc-500">Пошук</label>
        <input
          id={`${id}-q`}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Назва фільму…"
          maxLength={100}
          className={inputClasses}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-genre`} className="text-xs font-medium text-zinc-500">Жанр</label>
        <select
          id={`${id}-genre`}
          value={query.genreId ?? ''}
          onChange={(e) => onChange({ genreId: e.target.value ? Number(e.target.value) : null })}
          className={inputClasses}
        >
          <option value="">Усі жанри</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-year`} className="text-xs font-medium text-zinc-500">Рік</label>
        <select
          id={`${id}-year`}
          value={query.year ?? ''}
          onChange={(e) => onChange({ year: e.target.value ? Number(e.target.value) : null })}
          className={inputClasses}
        >
          <option value="">Будь-який</option>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-sort`} className="text-xs font-medium text-zinc-500">Сортування</label>
        <select
          id={`${id}-sort`}
          value={query.sort}
          onChange={(e) => onChange({ sort: e.target.value as MovieSort })}
          className={inputClasses}
        >
          {Object.entries(MOVIE_SORTS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      <div className={cn('flex items-end', !hasFilters && 'hidden')}>
        <Button variant="ghost" onClick={onReset} className="w-full">Скинути</Button>
      </div>
    </form>
  );
}
