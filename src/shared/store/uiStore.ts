/**
 * UI-налаштування користувача (client/UI state у Zustand):
 * тема, мова даних TMDB і вигляд каталогу (сітка/список).
 *
 * Зберігаються в localStorage через `persist`, тож після перезавантаження
 * сторінки все залишається як було (темна тема з persistence).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Language } from '@/shared/config/language';

export type Theme = 'light' | 'dark';
export type ViewMode = 'grid' | 'list';

interface UiState {
  theme: Theme;
  /** Мова даних TMDB. Входить у ключі кешу TanStack Query → зміна мови перезавантажує дані. */
  language: Language;
  catalogView: ViewMode;
  toggleTheme: () => void;
  setLanguage: (language: Language) => void;
  setCatalogView: (view: ViewMode) => void;
}

/** Початкова тема — як у системі користувача (якщо він ще нічого не обрав). */
const systemTheme = (): Theme =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: systemTheme(),
      language: 'uk-UA',
      catalogView: 'grid',
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setLanguage: (language) => set({ language }),
      setCatalogView: (catalogView) => set({ catalogView }),
    }),
    {
      // Цей самий ключ читає inline-скрипт в index.html, щоб застосувати тему
      // ще до запуску React (без "спалаху" світлої теми).
      name: 'movie-explorer:ui',
      version: 1,
      storage: createJSONStorage(() => localStorage),
    },
  ),
);

/** Зручний селектор мови — використовується в усіх хуках із запитами. */
export const useLanguage = () => useUiStore((s) => s.language);
