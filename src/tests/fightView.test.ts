import { describe, expect, it } from 'vitest';
import { frameFight, type FightView } from '../core/fightView';

const view: FightView = { width: 540, height: 960, top: 160, bottom: 240, side: 40, minZoom: 0.8 };
const boss = { x: 700, y: 240, headroom: 120 };

/** Where a world point lands on the 540x960 screen. */
function onScreen(point: { x: number; y: number }, shot: { x: number; y: number; zoom: number }) {
  return { x: (point.x - shot.x) * shot.zoom + view.width / 2, y: (point.y - shot.y) * shot.zoom + view.height / 2 };
}

describe('frameFight', () => {
  it('keeps the whole boss below the bar and the Commander above the buttons', () => {
    for (const commander of [{ x: 700, y: 445 }, { x: 560, y: 500 }, { x: 860, y: 330 }, { x: 700, y: 160 }]) {
      const shot = frameFight(commander, boss, view);
      expect(onScreen({ x: boss.x, y: boss.y - boss.headroom }, shot).y).toBeGreaterThanOrEqual(view.top - 0.01);
      expect(onScreen(commander, shot).y).toBeLessThanOrEqual(view.height - view.bottom + 0.01);
    }
  });

  it('does not zoom while both fit', () => {
    expect(frameFight({ x: 700, y: 445 }, boss, view).zoom).toBe(1);
  });

  it('zooms out when they are far apart, but never past the limit', () => {
    const apart = frameFight({ x: 700, y: 760 }, boss, view).zoom;
    expect(apart).toBeLessThan(1);
    expect(apart).toBeGreaterThan(view.minZoom);
    expect(frameFight({ x: 700, y: 2000 }, boss, view).zoom).toBe(view.minZoom);
    expect(frameFight({ x: 1300, y: 240 }, boss, view).zoom).toBeLessThan(1);
  });

  it('stays with the Commander when the boss cannot fit too', () => {
    for (const commander of [{ x: 700, y: 2000 }, { x: 2400, y: 400 }]) {
      const at = onScreen(commander, frameFight(commander, boss, view));
      expect(at.x).toBeGreaterThanOrEqual(view.side - 0.01);
      expect(at.x).toBeLessThanOrEqual(view.width - view.side + 0.01);
      expect(at.y).toBeGreaterThanOrEqual(view.top - 0.01);
      expect(at.y).toBeLessThanOrEqual(view.height - view.bottom + 0.01);
    }
  });
});
