import { beforeEach, describe, expect, it } from 'vitest';
import { lanternLook, orbLook, Trail } from '../core/diegetic';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { DIEGETIC_CONFIG, FEATURES } from '../data';
import { useGameStore } from '../ui/store/useGameStore';

describe('the lantern of the Commander', () => {
  const at = (pct: number) => lanternLook(pct, DIEGETIC_CONFIG.lantern);

  it('dims and turns red as health runs out', () => {
    expect(at(100).glowPx).toBeGreaterThan(at(50).glowPx);
    expect(at(50).glowPx).toBeGreaterThan(at(5).glowPx);
    expect(at(100).color).toBe('#ffd479');
    expect(at(45).color).toBe('#ff8a3d');
    expect(at(10).color).toBe('#ff3b30');
  });

  it('flickers only when weak, and never goes out', () => {
    expect(at(80).isWeak).toBe(false);
    expect(at(20).isWeak).toBe(true);
    expect(at(0).glowAlpha).toBeGreaterThan(0);
  });
});

it('a skill shines when it is ready and grows back while it cools', () => {
  const look = (left: number) => orbLook(left, 10, DIEGETIC_CONFIG.orbs);
  expect(look(0)).toMatchObject({ isReady: true, size: 1, alpha: 1 });
  expect(look(10).size).toBeLessThan(look(5).size);
  expect(look(1).isReady).toBe(false);
});

it('the wagon goes where the Commander went, a little later', () => {
  const trail = new Trail({ x: 0, y: 0 }, 100, 10);
  for (let x = 10; x <= 200; x += 10) trail.push({ x, y: 0 });
  for (let y = 10; y <= 50; y += 10) trail.push({ x: 200, y });
  expect(trail.end.x).toBeCloseTo(150);
  expect(trail.end.y).toBe(0);
  const before = { ...trail.end };
  trail.push({ x: 200, y: 50 });
  expect(trail.end).toEqual(before);
});

describe('the village as the way into the camp', () => {
  const store = () => useGameStore.getState();
  beforeEach(() => {
    const save = { ...createDefaultSaveState(0), highestStageCleared: 3, totalRunsCompleted: 5 };
    useGameStore.setState({ saveState: { ...save, featuresSeen: FEATURES.map(({ id }) => id) }, villageOpen: false, hubTab: null });
  });

  it('opens the village, and a house leads to its page and back', () => {
    store().goHome();
    expect(store().villageOpen).toBe(true);
    store().enterFromVillage('equipment');
    expect(store()).toMatchObject({ villageOpen: false, hubTab: 'equipment' });
    store().closeHub();
    expect(store()).toMatchObject({ villageOpen: true, hubTab: null });
  });

  it('does not come up after a page that was opened elsewhere', () => {
    store().openHub('equipment');
    store().closeHub();
    expect(store().villageOpen).toBe(false);
  });

  it('newcomers without a village get the plain pages', () => {
    useGameStore.setState({ saveState: createDefaultSaveState(0) });
    store().goHome();
    expect(store().villageOpen).toBe(false);
    expect(store().hubTab).not.toBeNull();
  });
});

it('numbers are off unless asked for', () => {
  expect(createDefaultSaveState(0).settings.numbers).toBe(false);
  expect(migrateSaveState({ settings: { numbers: true } }, 0).settings.numbers).toBe(true);
});
