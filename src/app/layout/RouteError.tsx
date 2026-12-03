import { isRouteErrorResponse, useRouteError } from 'react-router';
import { ErrorState } from '@/shared/ui/ErrorState';
import { NotFoundPage } from '@/pages/NotFoundPage';

/** ErrorBoundary маршрутів: ловить помилки рендеру та невдале завантаження lazy-чанка (напр. після нового деплою). */
export function RouteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  return (
    <div className="p-6">
      <ErrorState title="Щось пішло не так" error={error} onRetry={() => window.location.reload()} />
    </div>
  );
}
