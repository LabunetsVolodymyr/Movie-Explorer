import { useState } from 'react';
import { cn } from '@/shared/lib/cn';

interface PosterProps {
  src: string | null;
  alt: string;
  className?: string;
  rounded?: string;
}

/** Постер із заглушкою, якщо картинки немає або вона не завантажилась. Ширину задає батьківський компонент. */
export function Poster({ src, alt, className, rounded = 'rounded-xl' }: PosterProps) {
  const [failed, setFailed] = useState(false);
  const base = cn('aspect-[2/3] overflow-hidden bg-zinc-200 dark:bg-zinc-800', rounded, className);

  if (!src || failed) {
    return (
      <div className={cn(base, 'flex items-center justify-center p-3 text-center text-xs text-zinc-500')} role="img" aria-label={alt}>
        <span>🎞️<br />{alt}</span>
      </div>
    );
  }
  return (
    <div className={base}>
      <img src={src} alt={alt} loading="lazy" decoding="async" className="size-full object-cover" onError={() => setFailed(true)} />
    </div>
  );
}
