import { createBrowserRouter } from 'react-router';
import { HomePage } from '@/features/movies/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RootLayout } from './layout/RootLayout';
import { RouteError } from './layout/RouteError';

/**
 * Маршрути застосунку (React Router).
 *
 * - RootLayout — спільна "рамка" (шапка, футер, toasts); сторінки рендеряться в <Outlet />.
 * - LAZY ROUTES / code splitting: головна сторінка йде в основний бандл (щоб швидко
 *   показатися), а решта сторінок — окремими файлами, які завантажуються лише
 *   при першому переході на них (`lazy: () => import(...)`).
 * - ErrorBoundary ловить помилки рендеру і невдале завантаження lazy-чанка.
 *
 * Маршрути з параметрами:
 * - DYNAMIC ROUTE: `movies/:movieId`, `people/:personId` — id береться з URL (useIdParam);
 * - QUERY PARAMS: `/movies?q=&genre=&year=&sort=&page=` (useCatalogParams),
 *   `/watchlist?status=&sort=`, `/ratings?page=`.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    ErrorBoundary: RouteError,
    children: [
      {
        // Помилка на сторінці не ламає шапку — вона показується всередині layout.
        ErrorBoundary: RouteError,
        children: [
          { index: true, Component: HomePage },
          {
            // Каталог: пошук, фільтри, сортування, пагінація — у query params.
            path: 'movies',
            lazy: async () => ({ Component: (await import('@/features/movies/pages/CatalogPage')).CatalogPage }),
          },
          {
            path: 'movies/:movieId',
            lazy: async () => ({ Component: (await import('@/features/movies/pages/MovieDetailsPage')).MovieDetailsPage }),
          },
          {
            path: 'people/:personId',
            lazy: async () => ({ Component: (await import('@/features/people/pages/PersonPage')).PersonPage }),
          },
          {
            path: 'watchlist',
            lazy: async () => ({ Component: (await import('@/features/watchlist/pages/WatchlistPage')).WatchlistPage }),
          },
          {
            path: 'ratings',
            lazy: async () => ({ Component: (await import('@/features/rating/pages/MyRatingsPage')).MyRatingsPage }),
          },
          // Будь-яка невідома адреса → сторінка 404.
          { path: '*', Component: NotFoundPage },
        ],
      },
    ],
  },
]);
