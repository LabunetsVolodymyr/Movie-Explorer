import { Link } from 'react-router';
import { buttonClasses } from '@/shared/ui/buttonClasses';
import { EmptyState } from '@/shared/ui/EmptyState';

/** Сторінка 404: невідомий маршрут, невалідний id або фільм, якого немає в TMDB. */
export function NotFoundPage() {
  return (
    <EmptyState
      icon="🧭"
      title="Сторінку не знайдено"
      description="Можливо, посилання застаріло або фільм було видалено з TMDB."
      action={<Link to="/movies" className={buttonClasses('primary')}>До каталогу</Link>}
    />
  );
}
