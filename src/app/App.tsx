import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { RouterProvider } from 'react-router';
import { queryClient } from './queryClient';
import { router } from './router';

/**
 * Кореневий компонент: підключає провайдери.
 * - QueryClientProvider — дає всім компонентам доступ до кешу TanStack Query;
 * - RouterProvider — маршрутизація (див. router.tsx);
 * - ReactQueryDevtools — панель для перегляду кешу запитів (лише в dev-режимі).
 * Zustand провайдера не потребує — стори є звичайними хуками.
 */
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ReactQueryDevtools buttonPosition="bottom-left" />
    </QueryClientProvider>
  );
}
