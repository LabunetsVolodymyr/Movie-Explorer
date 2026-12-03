import type { ReactNode } from 'react';
import { Skeleton } from '@/shared/ui/Skeleton';
import { cn } from '@/shared/lib/cn';

interface MovieGridProps {
  children: ReactNode;
  layout?: 'grid' | 'list';
  className?: string;
  busy?: boolean;
}

/** Повторно використовувана сітка/список карток фільмів (каталог, головна, актор, watchlist). */
export function MovieGrid({ children, layout = 'grid', className, busy }: MovieGridProps) {
  return (
    <div
      aria-busy={busy || undefined}
      className={cn(
        layout === 'grid'
          ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
          : 'grid gap-3 md:grid-cols-2',
        busy && 'opacity-60 transition-opacity',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function MovieGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div role="status" aria-label="Завантаження фільмів">
      <MovieGrid>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="aspect-[2/3] w-full rounded-xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </MovieGrid>
    </div>
  );
}
