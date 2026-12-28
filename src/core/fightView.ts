import type { FightFraming } from './types';

interface Point {
  x: number;
  y: number;
}

/** The part of the screen that no panel covers, given as margins in screen pixels. */
export interface FightView extends FightFraming {
  width: number;
  height: number;
}

export interface CameraShot extends Point {
  zoom: number;
}

/** Shifts `at` as little as possible, so that `point` lands between the two screen edges. */
function keepIn(at: number, point: number, from: number, to: number, zoom: number): number {
  return Math.min(point - from / zoom, Math.max(point - to / zoom, at));
}

/**
 * Aims the camera so that a boss (up to `headroom` above its middle) and the Commander are both in the clear part
 * of the screen, zooming out if it must. When they are too far apart, the Commander wins.
 */
export function frameFight(commander: Point, boss: Point & { headroom: number }, view: FightView): CameraShot {
  const head = boss.y - boss.headroom;
  const top = Math.min(head, commander.y);
  const bottom = Math.max(boss.y, commander.y);
  const clearWidth = view.width - view.side * 2;
  const clearHeight = view.height - view.top - view.bottom;
  const fit = Math.min(clearHeight / Math.max(1, bottom - top), clearWidth / Math.max(1, Math.abs(boss.x - commander.x)));
  const zoom = Math.min(1, Math.max(view.minZoom, fit));

  // Screen edges measured from the middle of the screen, which is where the camera points.
  const edge = {
    left: view.side - view.width / 2,
    right: view.width / 2 - view.side,
    top: view.top - view.height / 2,
    bottom: view.height / 2 - view.bottom,
  };
  const x = (boss.x + commander.x) / 2;
  const y = (top + bottom) / 2 - (edge.top + edge.bottom) / 2 / zoom;
  return {
    x: keepIn(x, commander.x, edge.left, edge.right, zoom),
    y: keepIn(y, commander.y, edge.top, edge.bottom, zoom),
    zoom,
  };
}
