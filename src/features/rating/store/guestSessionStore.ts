/**
 * Id гостьової сесії TMDB — client-owned state (Zustand + persist).
 *
 * Сесія видається один раз і використовується повторно. Завдяки persist
 * вона переживає перезавантаження сторінки, тож оцінки користувача
 * ("Мої оцінки") не губляться. Оцінки зберігаються на TMDB (server state),
 * а в браузері — лише "ключ" до них.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface GuestSessionState {
  sessionId: string | null;
  createdAt: string | null;
  setSession: (sessionId: string) => void;
  clearSession: () => void;
}

export const useGuestSessionStore = create<GuestSessionState>()(
  persist(
    (set) => ({
      sessionId: null,
      createdAt: null,
      setSession: (sessionId) => set({ sessionId, createdAt: new Date().toISOString() }),
      clearSession: () => set({ sessionId: null, createdAt: null }),
    }),
    // За замовчуванням persist використовує localStorage.
    { name: 'movie-explorer:guest-session', version: 1 },
  ),
);
