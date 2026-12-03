import { ConfigError, getErrorMessage } from '@/shared/api/httpError';
import { Button } from './Button';

interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  compact?: boolean;
}

/**
 * Повторно використовуваний стан помилки (async UX) з кнопкою "Спробувати ще раз".
 * Для помилки конфігурації кнопку не показуємо — повтор нічого не змінить.
 */
export function ErrorState({ error, title = 'Не вдалося завантажити дані', onRetry, isRetrying, compact }: ErrorStateProps) {
  const canRetry = onRetry && !(error instanceof ConfigError);
  return (
    <div
      role="alert"
      className={
        compact
          ? 'flex flex-wrap items-center gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200'
          : 'mx-auto flex max-w-md flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/60 dark:bg-red-950/30'
      }
    >
      {!compact && <span className="text-3xl" aria-hidden="true">⚠️</span>}
      <div>
        <p className="font-semibold text-red-800 dark:text-red-200">{title}</p>
        <p className="mt-1 text-sm text-red-700/90 dark:text-red-300/90">{getErrorMessage(error)}</p>
      </div>
      {canRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} isLoading={isRetrying}>
          Спробувати ще раз
        </Button>
      )}
    </div>
  );
}
