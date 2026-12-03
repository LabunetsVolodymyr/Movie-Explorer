import { cn } from '@/shared/lib/cn';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** Called when the user hovers a page link — used to prefetch it. */
  onIntent?: (page: number) => void;
  disabled?: boolean;
}

function pageWindow(page: number, total: number): (number | '…')[] {
  const pages = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | '…')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) result.push('…');
    result.push(p);
  });
  return result;
}

/**
 * Повторно використовувана пагінація: поточна сторінка, сусідні, перша/остання і "…".
 * onIntent викликається при наведенні — каталог використовує його для prefetch сторінки.
 */
export function Pagination({ page, totalPages, onChange, onIntent, disabled }: PaginationProps) {
  if (totalPages <= 1) return null;

  const item = 'min-w-9 h-9 px-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-500';
  const go = (p: number) => () => onChange(p);
  const intent = (p: number) => () => onIntent?.(p);

  return (
    <nav aria-label="Сторінки" className="flex flex-wrap items-center justify-center gap-1">
      <button
        type="button"
        className={cn(item, 'hover:bg-zinc-200 disabled:opacity-40 dark:hover:bg-zinc-800')}
        onClick={go(page - 1)}
        onMouseEnter={intent(page - 1)}
        disabled={disabled || page <= 1}
        aria-label="Попередня сторінка"
      >
        ←
      </button>
      {pageWindow(page, totalPages).map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className="px-1 text-zinc-400" aria-hidden="true">…</span>
        ) : (
          <button
            key={p}
            type="button"
            className={cn(
              item,
              p === page ? 'bg-brand-600 text-white' : 'hover:bg-zinc-200 dark:hover:bg-zinc-800',
            )}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`Сторінка ${p}`}
            disabled={disabled}
            onClick={go(p)}
            onMouseEnter={intent(p)}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        className={cn(item, 'hover:bg-zinc-200 disabled:opacity-40 dark:hover:bg-zinc-800')}
        onClick={go(page + 1)}
        onMouseEnter={intent(page + 1)}
        disabled={disabled || page >= totalPages}
        aria-label="Наступна сторінка"
      >
        →
      </button>
    </nav>
  );
}
