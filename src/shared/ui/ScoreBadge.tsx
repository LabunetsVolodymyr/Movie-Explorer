import { cn } from '@/shared/lib/cn';
import { formatScore } from '@/shared/lib/format';

export function ScoreBadge({ score, label = 'Рейтинг TMDB', className }: { score: number; label?: string; className?: string }) {
  const tone = !score ? 'bg-zinc-500' : score >= 7 ? 'bg-emerald-600' : score >= 5 ? 'bg-amber-500' : 'bg-red-600';
  return (
    <span
      className={cn('inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-bold text-white tabular-nums', tone, className)}
      title={label}
      aria-label={`${label}: ${formatScore(score)}`}
    >
      ★ {formatScore(score)}
    </span>
  );
}
