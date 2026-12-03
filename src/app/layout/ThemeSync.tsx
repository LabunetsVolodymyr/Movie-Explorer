import { useEffect } from 'react';
import { useUiStore } from '@/shared/store/uiStore';

/** Переносить тему й мову зі Zustand-стору на тег <html> (клас `dark` вмикає темну тему Tailwind). */
export function ThemeSync() {
  const theme = useUiStore((s) => s.theme);
  const language = useUiStore((s) => s.language);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language.slice(0, 2);
  }, [language]);

  return null;
}
