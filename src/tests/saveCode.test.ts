import { beforeEach, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../core/saveCode';
import { createDefaultSaveState } from '../core/saveManager';
import type { SaveState } from '../core/types';
import { bindGameEvents, useGameStore } from '../ui/store/useGameStore';

const NOW = 1_800_000_000_000;

function played(): SaveState {
  const base = createDefaultSaveState(1);
  return {
    ...base,
    highestStageCleared: 2,
    highestTierCleared: 1,
    towerBest: 17,
    totalRunsCompleted: 9,
    tutorialDone: true,
    commander: { ...base.commander, level: 6, exp: 40, gold: 812, talentRanks: { vitality: 2 }, talentPoints: 1 },
    inventory: [
      { instanceId: 'x1', templateId: 'iron_sword', rarity: 'rare', enhanceLevel: 3, equippedBy: 'commander' },
      { instanceId: 'x2', templateId: 'iron_sword', rarity: 'common', enhanceLevel: 0, equippedBy: null },
    ],
    collection: { units: { forest_ranger: 3 }, items: { iron_sword: 'rare' } },
    formation: { forest_ranger: { col: 1, row: 2 } },
    daily: { dayKey: '2026-12-28', progress: { kills: 4 }, claimed: ['a'] },
  };
}

describe('save codes', () => {
  it('bring everything back except the moment it was made', () => {
    const save = played();
    const back = decodeSave(encodeSave(save), NOW)!;
    const plain = (state: SaveState) => ({
      ...state,
      lastActiveTimestamp: 0,
      inventory: state.inventory.map((item) => ({ ...item, instanceId: '' })),
    });
    expect(plain(back)).toEqual(plain(save));
    expect(back.lastActiveTimestamp).toBe(NOW);
    expect(new Set(back.inventory.map((item) => item.instanceId)).size).toBe(2);
  });

  it('survive line breaks and spaces picked up on the way', () => {
    const code = encodeSave(played());
    const wrapped = `  ${code.replace(/(.{40})/g, '$1\n')} \n`;
    expect(decodeSave(wrapped, NOW)?.towerBest).toBe(17);
  });

  it('are only letters, digits, dots, dashes and underscores, and stay short enough to paste', () => {
    const save = played();
    save.inventory = Array.from({ length: 100 }, (_, i) => ({ ...save.inventory[0]!, instanceId: `i${i}` }));
    const code = encodeSave(save);
    expect(code).toMatch(/^[\w.-]+$/);
    expect(code.length).toBeLessThan(8000);
  });

  it('refuse anything damaged or foreign', () => {
    const code = encodeSave(played());
    const at = Math.floor(code.length / 2);
    const flipped = code.slice(0, at) + (code[at] === 'A' ? 'B' : 'A') + code.slice(at + 1);
    for (const bad of ['', 'hello', code.slice(0, -3), flipped, code.replace('AC1', 'AC9'), '{"commander":{}}']) {
      expect(decodeSave(bad, NOW), bad.slice(0, 20)).toBeNull();
    }
  });
});

describe('restoring in the store', () => {
  beforeEach(() => {
    const base = createDefaultSaveState(NOW);
    useGameStore.setState({ saveState: { ...base, settings: { ...base.settings, music: false } }, hubTab: 'stages' });
  });

  it('replaces the progress, keeps the settings of this device and starts over', () => {
    const unbind = bindGameEvents();
    expect(useGameStore.getState().restoreSave(encodeSave(played()))).toBe(true);
    const { saveState, hubTab } = useGameStore.getState();
    expect(saveState.towerBest).toBe(17);
    expect(saveState.settings.music).toBe(false);
    expect(hubTab).toBeNull();
    unbind();
  });

  it('changes nothing for a bad code', () => {
    const before = useGameStore.getState().saveState;
    expect(useGameStore.getState().restoreSave('nope')).toBe(false);
    expect(useGameStore.getState().saveState).toBe(before);
  });
});
