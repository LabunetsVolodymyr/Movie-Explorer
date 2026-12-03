/**
 * Стан фільтрів каталогу зберігається в URL (query params), а не в useState/Zustand.
 *
 * Переваги:
 * - посиланням можна поділитися — відкриється той самий пошук/сторінка;
 * - кнопки "Назад"/"Вперед" у браузері працюють з фільтрами;
 * - немає дублювання state: URL — єдине джерело правди для фільтрів.
 */
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { z } from 'zod';
import { MOVIE_SORTS, type MovieCatalogQuery, type MovieSort } from '../model/types';
import { TMDB_MAX_PAGE } from '../api/movie.mappers';

const currentYear = new Date().getFullYear();

/**
 * Zod-схема для query params. URL — це ненадійний ввід (його можна вписати вручну),
 * тому кожне поле має `.catch(...)`: невалідне значення (`?page=abc`) замінюється
 * на безпечне за замовчуванням, і сторінка не ламається.
 */
const catalogParamsSchema = z.object({
  q: z.string().trim().max(100).catch(''),
  genre: z.coerce.number().int().positive().nullable().catch(null),
  year: z.coerce.number().int().min(1900).max(currentYear + 5).nullable().catch(null),
  sort: z.enum(Object.keys(MOVIE_SORTS) as [MovieSort, ...MovieSort[]]).catch('popularity.desc'),
  page: z.coerce.number().int().min(1).max(TMDB_MAX_PAGE).catch(1),
});

type Patch = Partial<Omit<MovieCatalogQuery, 'page'>> & { page?: number };

export function useCatalogParams() {
  const [params, setParams] = useSearchParams();

  // URL → типізований об'єкт фільтрів (перераховується лише при зміні URL).
  const query = useMemo<MovieCatalogQuery>(() => {
    const parsed = catalogParamsSchema.parse({
      q: params.get('q') ?? '',
      genre: params.get('genre'),
      year: params.get('year'),
      sort: params.get('sort') ?? undefined,
      page: params.get('page') ?? 1,
    });
    return { search: parsed.q, genreId: parsed.genre, year: parsed.year, sort: parsed.sort, page: parsed.page };
  }, [params]);

  // Зміна фільтрів → запис у URL. Порожні та значення за замовчуванням не пишемо,
  // щоб URL залишався коротким.
  const update = useCallback(
    (patch: Patch) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const set = (key: string, value: string | number | null | undefined) => {
            if (value === null || value === undefined || value === '') next.delete(key);
            else next.set(key, String(value));
          };
          if ('search' in patch) set('q', patch.search);
          if ('genreId' in patch) set('genre', patch.genreId);
          if ('year' in patch) set('year', patch.year);
          if ('sort' in patch) set('sort', patch.sort === 'popularity.desc' ? null : patch.sort);
          // Будь-яка зміна фільтра повертає на першу сторінку.
          set('page', patch.page && patch.page > 1 ? patch.page : null);
          return next;
        },
        // Зміна сторінки — новий запис в історії (працює "Назад");
        // зміна фільтрів (набір тексту) — заміна запису, щоб не засмічувати історію.
        { replace: !('page' in patch) },
      );
    },
    [setParams],
  );

  const reset = useCallback(() => setParams({}), [setParams]);

  return { query, update, reset };
}
