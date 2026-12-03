import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}

/** Повторно використовуваний порожній стан (async UX): "нічого не знайдено", порожній список тощо. */
export function EmptyState({ icon = '🎬', title, description, action }: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
      <span className="text-4xl" aria-hidden="true">{icon}</span>
      <p className="text-lg font-semibold">{title}</p>
      {description && <p className="text-sm text-zinc-500 dark:text-zinc-400">{description}</p>}
      {action}
    </div>
  );
}
