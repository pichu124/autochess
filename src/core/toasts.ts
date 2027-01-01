import type { ToastLimits } from './types';

export interface ToastQueue<T> {
  toasts: T[];
  waiting: T[];
}

interface Timed {
  text: string;
  at: number;
}

/** Shows a message, or has it wait while enough others are on the screen. The same words are not said twice at once. */
export function addToast<T extends Timed>({ toasts, waiting }: ToastQueue<T>, toast: T, { shown, queued }: ToastLimits): ToastQueue<T> {
  if ([...toasts, ...waiting].some(({ text }) => text === toast.text)) return { toasts, waiting };
  if (toasts.length < shown) return { toasts: [...toasts, toast], waiting };
  return { toasts, waiting: [...waiting, toast].slice(-queued) };
}

/** Takes a message away and lets the next ones in, but not those that waited until they were old news. */
export function dropToast<T extends Timed & { id: number }>({ toasts, waiting }: ToastQueue<T>, id: number, now: number, { shown, staleMs }: ToastLimits): ToastQueue<T> {
  const left = toasts.filter((toast) => toast.id !== id);
  const fresh = waiting.filter(({ at }) => now - at <= staleMs);
  const room = Math.max(0, shown - left.length);
  return { toasts: [...left, ...fresh.slice(0, room)], waiting: fresh.slice(room) };
}
