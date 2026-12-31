import { describe, expect, it } from 'vitest';
import { foesIn, laterWaves, wardPct } from '../core/waves';
import { ENEMY_MAP, STAGE_MAP, WAVES_CONFIG, t } from '../data';
import { migrateSaveState } from '../core/saveManager';

describe('longer fights', () => {
  it('bring what the data says after the first group, and nothing where it says nothing', () => {
    const config = { ...WAVES_CONFIG, stages: { stage_1: { ...WAVES_CONFIG.stages['stage_1']!, camps: [[[{ archetypeId: 'forest_wolf', count: 2 }]]] } } };
    expect(laterWaves('stage_1', 0, 0, config)).toEqual([[{ archetypeId: 'forest_wolf', count: 2 }]]);
    expect(laterWaves('stage_1', 5, 0, config)).toEqual([]);
    expect(laterWaves('stage_9', 0, 0, config)).toEqual([]);
  });

  it('stay as they were on the tiers above the last one they are made for', () => {
    expect(laterWaves('stage_1', 0, WAVES_CONFIG.maxTier, WAVES_CONFIG).length).toBeGreaterThan(0);
    expect(laterWaves('stage_1', 0, WAVES_CONFIG.maxTier + 1, WAVES_CONFIG)).toEqual([]);
  });

  it('shield the boss while its guards stand and lay it open afterwards', () => {
    const ward = { cutPct: 70, maxSec: 20, stunSec: 2, openPct: 30, openSec: 5 };
    expect(wardPct({ guards: 2, sec: 3, brokenSec: null }, ward)).toBe(70);
    expect(wardPct({ guards: 2, sec: 21, brokenSec: null }, ward)).toBe(0);
    expect(wardPct({ guards: 0, sec: 9, brokenSec: 1 }, ward)).toBe(-30);
    expect(wardPct({ guards: 0, sec: 15, brokenSec: 6 }, ward)).toBe(0);
  });

  it('count heads', () => {
    expect(foesIn([{ archetypeId: 'a', count: 2 }, { archetypeId: 'b', count: 1 }])).toBe(3);
  });

  it('have a wave for every camp of their stages, made of foes that exist', () => {
    for (const [id, { camps, guards }] of Object.entries(WAVES_CONFIG.stages)) {
      expect(camps).toHaveLength(STAGE_MAP[id]!.camps.length);
      for (const { archetypeId } of [...camps.flat(2), ...guards]) expect(ENEMY_MAP[archetypeId], archetypeId).toBeDefined();
    }
    expect(t('wave.more', { wave: 2, total: 3 })).toContain('2');
  });

  it('are on for old saves too, and stay off once switched off', () => {
    expect(migrateSaveState({}).settings.epic).toBe(true);
    expect(migrateSaveState({ settings: { epic: false } }).settings.epic).toBe(false);
  });
});
