import { queryOptions } from '@tanstack/react-query';
import type { Language } from '@/shared/config/language';
import { personRepository } from './personRepository';

export const personKeys = {
  all: ['people'] as const,
  detail: (id: number, language: Language) => [...personKeys.all, 'detail', id, language] as const,
  movies: (id: number, language: Language) => [...personKeys.all, 'movies', id, language] as const,
};

export const personQueries = {
  detail: (id: number, language: Language) =>
    queryOptions({
      queryKey: personKeys.detail(id, language),
      queryFn: ({ signal }) => personRepository.getById(id, { language, signal }),
      staleTime: 60 * 60_000,
    }),
  movies: (id: number, language: Language) =>
    queryOptions({
      queryKey: personKeys.movies(id, language),
      queryFn: ({ signal }) => personRepository.getMovieRoles(id, { language, signal }),
      staleTime: 60 * 60_000,
    }),
};
