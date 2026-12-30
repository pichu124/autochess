import type { MarkKind } from './types';

export interface Mark {
  id: string;
  kind: MarkKind;
  x: number;
  y: number;
}

interface Point {
  x: number;
  y: number;
}

/** What to steer by: the lair, then the nearest danger, then the nearest place without a fight. */
export function guideMarks(from: Point, marks: readonly Mark[]): Mark[] {
  const nearest = (isIt: (mark: Mark) => boolean): Mark[] =>
    marks
      .filter(isIt)
      .sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))
      .slice(0, 1);
  return [
    ...nearest(({ kind }) => kind === 'boss'),
    ...nearest(({ kind }) => kind === 'camp'),
    ...nearest(({ kind }) => kind !== 'boss' && kind !== 'camp'),
  ];
}

/** Where the way to the target leaves the free part of the view; null while it is inside. */
export function edgePoint(
  view: Point & { width: number; height: number },
  inset: { top: number; right: number; bottom: number; left: number },
  target: Point,
): Point | null {
  const [left, right] = [view.x + inset.left, view.x + view.width - inset.right];
  const [top, bottom] = [view.y + inset.top, view.y + view.height - inset.bottom];
  if (target.x >= left && target.x <= right && target.y >= top && target.y <= bottom) return null;
  const middle = { x: (left + right) / 2, y: (top + bottom) / 2 };
  const [dx, dy] = [target.x - middle.x, target.y - middle.y];
  const share = Math.min(dx === 0 ? Infinity : (right - left) / 2 / Math.abs(dx), dy === 0 ? Infinity : (bottom - top) / 2 / Math.abs(dy));
  return { x: middle.x + dx * share, y: middle.y + dy * share };
}
