import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useLanguage } from '@/shared/store/uiStore';
import { movieQueries } from '../api/movieQueries';

/**
 * PREFETCH: коли користувач наводить курсор або фокус на картку, заздалегідь
 * завантажуємо деталі фільму в кеш. Поки він клікне — дані вже готові.
 */
export function usePrefetchMovie() {
  const queryClient = useQueryClient();
  const language = useLanguage();
  return useCallback(
    (movieId: number) => {
      void queryClient.prefetchQuery(movieQueries.detail(movieId, language));
      void queryClient.prefetchQuery(movieQueries.credits(movieId, language));
    },
    [queryClient, language],
  );
}
