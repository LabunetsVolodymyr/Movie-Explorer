import { NavLink } from 'react-router';
import { useWatchlistStore } from '@/features/watchlist/store/watchlistStore';
import { LANGUAGES, type Language } from '@/shared/config/language';
import { cn } from '@/shared/lib/cn';
import { useUiStore } from '@/shared/store/uiStore';

const links = [
  { to: '/', label: 'Головна', end: true },
  { to: '/movies', label: 'Каталог' },
  { to: '/watchlist', label: 'Watchlist' },
  { to: '/ratings', label: 'Мої оцінки' },
];

/**
 * Шапка: навігація (NavLink підсвічує активний маршрут), лічильник watchlist,
 * перемикачі мови даних і теми. Усе це читається з Zustand-сторів.
 */
export function Header() {
  const theme = useUiStore((s) => s.theme);
  const toggleTheme = useUiStore((s) => s.toggleTheme);
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);
  const watchlistCount = useWatchlistStore((s) => Object.keys(s.entries).length);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/85 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/85">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <NavLink to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 text-white" aria-hidden="true">▶</span>
          Movie Explorer
        </NavLink>

        <nav aria-label="Основна навігація" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                  isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-700/20 dark:text-brand-50' : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800',
                )
              }
            >
              {link.label}
              {link.to === '/watchlist' && watchlistCount > 0 && (
                <span className="rounded-full bg-brand-600 px-1.5 text-xs text-white" aria-label={`${watchlistCount} фільмів`}>
                  {watchlistCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div role="group" aria-label="Мова даних TMDB" className="flex rounded-lg ring-1 ring-zinc-300 dark:ring-zinc-700">
            {(Object.keys(LANGUAGES) as Language[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                aria-pressed={language === lang}
                className={cn('px-2 py-1 text-xs font-semibold first:rounded-l-lg last:rounded-r-lg', language === lang ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900' : 'text-zinc-500')}
              >
                {LANGUAGES[lang]}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-lg p-2 text-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label={theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
            title="Змінити тему"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </div>
    </header>
  );
}
