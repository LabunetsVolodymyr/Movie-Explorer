import { Outlet, ScrollRestoration, useNavigation } from 'react-router';
import { isTmdbConfigured } from '@/shared/config/env';
import { Toaster } from '@/shared/ui/Toaster';
import { Header } from './Header';
import { ThemeSync } from './ThemeSync';

/**
 * Спільний каркас усіх сторінок: шапка, основний вміст (<Outlet />), футер,
 * toast-повідомлення. Показує тонку смужку завантаження, поки вантажиться
 * lazy-сторінка (useNavigation().state === 'loading').
 */
export function RootLayout() {
  const navigation = useNavigation();
  const isNavigating = navigation.state === 'loading';

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white">
        Перейти до вмісту
      </a>
      <ThemeSync />
      {isNavigating && (
        <div className="fixed inset-x-0 top-0 z-50 h-0.5 animate-pulse bg-brand-600" role="progressbar" aria-label="Завантаження сторінки" />
      )}
      <Header />
      {!isTmdbConfigured && (
        <div role="alert" className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
          TMDB не налаштовано: у <code>.env</code> має бути <code>VITE_TMDB_TOKEN</code> — API Read Access Token (eyJ…) або 32-символьний API key, а не посилання (див. README).
        </div>
      )}
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-zinc-200 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800">
        Дані надає <a href="https://www.themoviedb.org/" target="_blank" rel="noreferrer" className="underline">TMDB</a>. Цей продукт використовує TMDB API, але не схвалений і не сертифікований TMDB.
      </footer>
      <Toaster />
      <ScrollRestoration />
    </div>
  );
}
