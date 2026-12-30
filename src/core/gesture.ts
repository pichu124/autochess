import type { DrawnGrade, GestureConfig, GestureShape, Point } from './types';

const STEPS = 48;

const far = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const lengthOf = (points: readonly Point[]): number => points.slice(1).reduce((sum, point, i) => sum + far(points[i]!, point), 0);

/** The same way with evenly spaced points. */
function even(points: readonly Point[]): Point[] {
  const gap = lengthOf(points) / (STEPS - 1);
  const out: Point[] = [points[0]!];
  let gone = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [from, to] = [points[i - 1]!, points[i]!];
    const span = far(from, to);
    while (span > 0 && out.length < STEPS && out.length * gap <= gone + span + 1e-6) {
      const k = (out.length * gap - gone) / span;
      out.push({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k });
    }
    gone += span;
  }
  while (out.length < STEPS) out.push(points.at(-1)!);
  return out;
}

/** Fits a drawing into a box of one by one. */
function boxed(points: readonly Point[]): Point[] {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [wide, high] = [Math.max(1, Math.max(...xs) - left), Math.max(1, Math.max(...ys) - top)];
  return points.map(({ x, y }) => ({ x: (x - left) / wide, y: (y - top) / high }));
}

const between = (a: readonly Point[], b: readonly Point[]): number => a.reduce((sum, point, i) => sum + far(point, b[i]!), 0) / a.length;

/** How round and how closed it is. */
function roundness(points: readonly Point[]): number {
  const middle = { x: points.reduce((sum, { x }) => sum + x, 0) / points.length, y: points.reduce((sum, { y }) => sum + y, 0) / points.length };
  const reach = points.map((point) => far(point, middle));
  const mean = reach.reduce((sum, r) => sum + r, 0) / reach.length;
  const uneven = Math.sqrt(reach.reduce((sum, r) => sum + (r - mean) ** 2, 0) / reach.length) / mean;
  let turned = 0;
  for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const step = Math.atan2(b.y - middle.y, b.x - middle.x) - Math.atan2(a.y - middle.y, a.x - middle.x);
    turned += Math.atan2(Math.sin(step), Math.cos(step));
  }
  const rounds = Math.abs(turned) / (Math.PI * 2);
  return 1 - uneven * 1.6 - Math.abs(1 - rounds) * 0.8;
}

function likeness(points: readonly Point[], corners: ReadonlyArray<readonly [number, number]>): number {
  const model = boxed(even(corners.map(([x, y]) => ({ x, y }))));
  const drawn = boxed(points);
  return 1 - Math.min(between(drawn, model), between([...drawn].reverse(), model)) / 0.45;
}

/** What was drawn, and how well from 0 to 1; null when it looks like nothing. */
export function readStroke(points: readonly Point[], { minLength, minScore, shapes }: GestureConfig): { shape: GestureShape; score: number } | null {
  const length = lengthOf(points);
  if (points.length < 4 || length < minLength) return null;
  const smooth = even(points);
  const straight = far(points[0]!, points.at(-1)!) / length;
  const scores: Array<{ shape: GestureShape; score: number }> = [
    { shape: 'line', score: 1 - (1 - straight) * 2.5 },
    { shape: 'circle', score: roundness(smooth) },
    // A straight stroke fills no box, so it would look like anything.
    ...(straight < 0.88 ? Object.entries(shapes).map(([shape, corners]) => ({ shape: shape as GestureShape, score: likeness(smooth, corners) })) : []),
  ];
  const best = scores.reduce((a, b) => (b.score > a.score ? b : a));
  return best.score >= minScore ? { shape: best.shape, score: Math.min(1, best.score) } : null;
}

export function drawnPower(score: number, { grades }: Pick<GestureConfig, 'grades'>): DrawnGrade {
  return grades.find((grade) => score >= grade.fromScore) ?? grades.at(-1)!;
}
