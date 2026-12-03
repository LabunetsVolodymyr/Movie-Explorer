import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useLanguage } from '@/shared/store/uiStore';
import { movieQueries } from '../api/movieQueries';

/** Жанри з TanStack Query + Map id → назва для швидкого підпису жанрів на картках. */
export function useGenres() {
  const language = useLanguage();
  const query = useQuery(movieQueries.genres(language));
  const byId = useMemo(() => new Map((query.data ?? []).map((g) => [g.id, g.name])), [query.data]);
  return { ...query, genres: query.data ?? [], byId };
}
