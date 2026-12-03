/**
 * Toast-повідомлення — тимчасовий (ephemeral) UI state у Zustand.
 * Замінює `window.alert` (його використання заборонене правилом ESLint).
 * НЕ зберігається між перезавантаженнями — повідомлення актуальні лише зараз.
 */
import { create } from 'zustand';

export type ToastTone = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  tone: ToastTone;
  message: string;
  /** Необов'язкова кнопка в повідомленні, напр. "Повернути" після видалення. */
  action?: { label: string; onClick: () => void };
}

interface ToastState {
  toasts: Toast[];
  push: (toast: Omit<Toast, 'id'>) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],
  push: (toast) => {
    const id = nextId++;
    // Показуємо не більше 4 повідомлень одночасно.
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
    // Автоматично ховаємо; з кнопкою — довше, щоб користувач встиг натиснути.
    window.setTimeout(() => get().dismiss(id), toast.action ? 8000 : 4000);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/**
 * Зручний API для виклику поза React-компонентами (наприклад, у колбеках мутацій):
 * `toast.success('Збережено')`. `getState()` дає доступ до стору без хука.
 */
export const toast = {
  success: (message: string) => useToastStore.getState().push({ tone: 'success', message }),
  info: (message: string, action?: Toast['action']) =>
    useToastStore.getState().push({ tone: 'info', message, action }),
  error: (message: string, action?: Toast['action']) =>
    useToastStore.getState().push({ tone: 'error', message, action }),
};
