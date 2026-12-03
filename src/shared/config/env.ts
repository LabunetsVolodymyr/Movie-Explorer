/**
 * Змінні оточення читаються в одному місці. Vite підставляє значення з .env
 * під час збірки; у браузер потрапляють лише змінні з префіксом VITE_.
 */
const token = (import.meta.env.VITE_TMDB_TOKEN as string | undefined)?.trim() ?? '';

export const env = {
  tmdbToken: token,
  tmdbApiUrl: 'https://api.themoviedb.org/3',
  tmdbImageUrl: 'https://image.tmdb.org/t/p',
} as const;

/** A real TMDB credential is either a v4 JWT ("eyJ...") or a 32-char hex v3 key — never a URL. */
export const isTmdbConfigured = token.startsWith('eyJ') || /^[a-f0-9]{32}$/i.test(token);
