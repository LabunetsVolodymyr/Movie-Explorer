import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { WatchlistToggleButton } from '@/features/watchlist/components/WatchlistToggleButton';
import { useLanguage, useUiStore } from '@/shared/store/uiStore';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { ErrorState } from '@/shared/ui/ErrorState';
import { PageHeader } from '@/shared/ui/PageHeader';
import { Pagination } from '@/shared/ui/Pagination';
import { Spinner } from '@/shared/ui/Spinner';
import { cn } from '@/shared/lib/cn';
import { movieQueries } from '../api/movieQueries';
import { CatalogFilters } from '../components/CatalogFilters';
import { MovieCard } from '../components/MovieCard';
import { MovieGrid, MovieGridSkeleton } from '../components/MovieGrid';
import { needsClientSideSearch, PAGE_SIZE, SEARCH_SCAN_PAGES } from '../lib/catalogFilters';
import { useCatalogParams } from '../lib/useCatalogParams';
import { useGenres } from '../lib/useGenres';

/**
 * Сторінка каталогу (/movies) — основний список з search/filter/sort і пагінацією.
 *
 * Звідки береться state:
 * - фільтри та сторінка — з URL (useCatalogParams);
 * - список фільмів — server state з TanStack Query (movieQueries.catalog);
 * - вигляд сітка/список — UI state з Zustand (uiStore, зберігається в localStorage).
 */
export function CatalogPage() {
  const { query, update, reset } = useCatalogParams();
  const language = useLanguage();
  const view = useUiStore((s) => s.catalogView);
  const setView = useUiStore((s) => s.setCatalogView);
  const queryClient = useQueryClient();
  const { genres, byId } = useGenres();

  // Ключ запиту містить усі фільтри: зміна будь-якого фільтра → новий запит (або дані з кешу).
  const catalog = useQuery(movieQueries.catalog(query, language));
  const totalPages = catalog.data?.totalPages ?? 0;

  // PREFETCH: заздалегідь вантажимо наступну сторінку, тому перехід на неї миттєвий.
  useEffect(() => {
    if (!catalog.isPlaceholderData && query.page < totalPages) {
      void queryClient.prefetchQuery(movieQueries.catalog({ ...query, page: query.page + 1 }, language));
    }
  }, [catalog.isPlaceholderData, query, totalPages, language, queryClient]);

  const movies = catalog.data?.items ?? [];

  const goToPage = (page: number) => {
    update({ ...query, page });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const viewToggle = (
    <div role="group" aria-label="Вигляд" className="flex rounded-lg bg-zinc-200/70 p-1 dark:bg-zinc-800">
      {(['grid', 'list'] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => setView(v)}
          aria-pressed={view === v}
          className={cn('rounded-md px-3 py-1 text-sm', view === v && 'bg-white shadow-sm dark:bg-zinc-950')}
        >
          {v === 'grid' ? '▦ Сітка' : '☰ Список'}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Каталог фільмів"
        description={
          catalog.data
            ? `Знайдено ${catalog.data.totalResults.toLocaleString('uk-UA')} · сторінка ${catalog.data.page} з ${totalPages || 1}`
            : 'Пошук, фільтри за жанром і роком, сортування'
        }
        actions={viewToggle}
      />

      <CatalogFilters query={query} genres={genres} onChange={update} onReset={reset} />

      {needsClientSideSearch(query) && (
        <p className="text-xs text-zinc-500">
          ℹ️ TMDB не поєднує пошук із жанром і сортуванням, тому вони застосовуються до {SEARCH_SCAN_PAGES * PAGE_SIZE} найрелевантніших результатів пошуку.
        </p>
      )}

      <div aria-live="polite" className="sr-only">
        {catalog.isFetching ? 'Завантаження…' : catalog.data ? `Показано ${movies.length} фільмів` : ''}
      </div>

      {/* ASYNC UX — чотири стани списку:
          loading (перше завантаження) → скелетон;
          error (і даних немає) → ErrorState з кнопкою "Спробувати ще раз" (refetch);
          empty → EmptyState з кнопкою скидання фільтрів;
          success → сітка карток + пагінація. */}
      {catalog.isPending ? (
        <MovieGridSkeleton />
      ) : catalog.isError && !catalog.data ? (
        <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} isRetrying={catalog.isFetching} />
      ) : movies.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="Нічого не знайдено"
          description="Спробуйте змінити запит або скинути фільтри."
          action={<Button variant="secondary" onClick={reset}>Скинути фільтри</Button>}
        />
      ) : (
        <>
          {/* Дані вже є, але оновлення не вдалося — показуємо старі дані + компактну помилку. */}
          {catalog.isError && (
            <ErrorState compact error={catalog.error} title="Не вдалося оновити список" onRetry={() => catalog.refetch()} />
          )}
          <div className="relative">
            {catalog.isPlaceholderData && (
              <div className="absolute inset-x-0 top-10 z-10 flex justify-center">
                <span className="rounded-full bg-white px-4 py-2 shadow-lg dark:bg-zinc-900"><Spinner className="size-5" label="Завантаження…" /></span>
              </div>
            )}
            <MovieGrid layout={view} busy={catalog.isPlaceholderData}>
              {movies.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  layout={view}
                  subtitle={movie.genreIds.slice(0, 2).map((id) => byId.get(id)).filter(Boolean).join(', ')}
                  actions={<WatchlistToggleButton movie={movie} />}
                >
                  {view === 'list' && movie.overview && (
                    <p className="line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">{movie.overview}</p>
                  )}
                </MovieCard>
              ))}
            </MovieGrid>
          </div>
          <Pagination
            page={query.page}
            totalPages={totalPages}
            onChange={goToPage}
            onIntent={(p) => void queryClient.prefetchQuery(movieQueries.catalog({ ...query, page: p }, language))}
            disabled={catalog.isPlaceholderData}
          />
        </>
      )}
    </div>
  );
}
