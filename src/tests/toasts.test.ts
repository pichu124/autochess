import { describe, expect, it } from 'vitest';
import { addToast, dropToast, type ToastQueue } from '../core/toasts';

interface Toast { id: number; text: string; at: number }
const limits = { shown: 2, queued: 2, staleMs: 1000, showMs: 3000 };
const fill = (count: number): ToastQueue<Toast> =>
  Array.from({ length: count }, (_, id) => ({ id, text: `${id}`, at: id })).reduce<ToastQueue<Toast>>((queue, toast) => addToast(queue, toast, limits), { toasts: [], waiting: [] });
const ids = ({ toasts, waiting }: ToastQueue<Toast>) => [toasts.map(({ id }) => id), waiting.map(({ id }) => id)];

describe('messages', () => {
  it('shows a few at once and lets the newest of the others wait', () => {
    expect(ids(fill(5))).toEqual([[0, 1], [3, 4]]);
  });

  it('does not repeat words that are still there', () => {
    expect(ids(addToast(fill(1), { id: 9, text: '0', at: 5 }, limits))).toEqual([[0], []]);
  });

  it('lets the next one in, unless it is old news', () => {
    expect(ids(dropToast(fill(4), 0, 500, limits))).toEqual([[1, 2], [3]]);
    expect(ids(dropToast(fill(4), 0, 1002, limits))).toEqual([[1, 2], [3]]);
    expect(ids(dropToast(fill(4), 0, 5000, limits))).toEqual([[1], []]);
  });
});
