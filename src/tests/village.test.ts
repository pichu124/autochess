import { beforeEach, describe, expect, it } from 'vitest';
import { getEnhanceCost } from '../core/equipment';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { build, canBuild, houseLevel, residents, villageEffects, withVillage } from '../core/village';
import { ENEMY_MAP, ENHANCE_CONFIG, IDLE_CONFIG, STAGES, PET_CONFIG, VILLAGE_CONFIG, vi } from '../data';
import { bakedUrl } from '../game/art/baked';
import { useGameStore } from '../ui/store/useGameStore';

const rich = (cleared: number) => {
  const save = createDefaultSaveState();
  return { ...save, highestStageCleared: cleared, commander: { ...save.commander, gold: 99_999 } };
};
const forge = VILLAGE_CONFIG.houses.find(({ id }) => id === 'forge')!;

/** Shares of the picture, which is a little taller than wide. Houses are 35 wide and stand on 78% of their height. */
const TALLER = 720 / 880;
const HOUSE = 35;

describe('room in the village', () => {
  const standing = [...VILLAGE_CONFIG.residents, ...PET_CONFIG.pets.map((pet) => ({ ...pet, size: 14 }))].map(({ id, x, y, size }) => ({ id, left: x - size / 2, right: x + size / 2, top: y - size * TALLER, bottom: y }));
  const shared = (a: { left: number; right: number; top: number; bottom: number }, b: typeof a) =>
    Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

  it('keeps everyone off the houses, so that a tap finds the house', () => {
    for (const { id, x, y } of VILLAGE_CONFIG.houses) {
      const house = { left: x - HOUSE / 2, right: x + HOUSE / 2, top: y - HOUSE * TALLER * 0.78, bottom: y + HOUSE * TALLER * 0.22 };
      for (const one of standing) expect(shared(one, house), `${one.id} on ${id}`).toBeLessThan(20);
    }
  });

  it('gives each a place apart', () => {
    standing.forEach((a, i) => standing.slice(i + 1).forEach((b) => expect(shared(a, b), `${a.id} and ${b.id}`).toBeLessThan(20)));
  });
});

describe('the village', () => {
  it('is home to every boss the player freed', () => {
    expect(residents(rich(0), VILLAGE_CONFIG)).toEqual([]);
    expect(residents(rich(2), VILLAGE_CONFIG).map(({ id }) => id)).toEqual(['boss_mist_treant', 'boss_ruin_warden']);
    const all = residents({ ...rich(STAGES.length), secretsBeaten: STAGES.map(({ id }) => id) }, VILLAGE_CONFIG);
    expect(all.map(({ id }) => id).sort()).toEqual(STAGES.flatMap(({ boss, secret }) => [boss.archetypeId, secret!.bossId]).sort());
    for (const { id } of all) {
      expect(ENEMY_MAP[id]).toBeDefined();
      for (const key of ['1', '2', 'away']) expect(vi).toHaveProperty([`village.${id}.${key}`]);
    }
  });

  it('builds houses with gold, step by step', () => {
    const save = rich(5);
    const built = build(save, 'forge', VILLAGE_CONFIG);
    expect(houseLevel(built, 'forge')).toBe(1);
    expect(built.commander.gold).toBe(save.commander.gold - forge.costs[0]!);
    const full = build(build(build(built, 'forge', VILLAGE_CONFIG), 'forge', VILLAGE_CONFIG), 'forge', VILLAGE_CONFIG);
    expect(houseLevel(full, 'forge')).toBe(forge.costs.length);
    expect(migrateSaveState(JSON.parse(JSON.stringify(full))).village).toEqual({ forge: 3 });
  });

  it('needs the gold, and more friends for a bigger house', () => {
    const poor = { ...rich(5), commander: { ...rich(5).commander, gold: forge.costs[0]! - 1 } };
    expect(build(poor, 'forge', VILLAGE_CONFIG)).toBe(poor);
    expect(canBuild(poor, 'forge', VILLAGE_CONFIG)).toBe('gold');
    const alone = build(rich(1), 'forge', VILLAGE_CONFIG);
    expect(canBuild(alone, 'forge', VILLAGE_CONFIG)).toBe('friends');
    expect(build(alone, 'forge', VILLAGE_CONFIG)).toBe(alone);
    expect(canBuild(rich(0), 'forge', VILLAGE_CONFIG)).toBe('friends');
    expect(build(poor, 'castle', VILLAGE_CONFIG)).toBe(poor);
  });

  it('gives each house its own small use', () => {
    const save = { ...rich(5), village: { forge: 2, garden: 1, yard: 3, store: 3 } };
    const effects = villageEffects(save, VILLAGE_CONFIG);
    expect(villageEffects(rich(5), VILLAGE_CONFIG)).toEqual({ enhanceDiscountPct: 0, commanderHpPct: 0, expPct: 0, idleHours: 0 });
    for (const { id, effect, values } of VILLAGE_CONFIG.houses) expect(effects[effect]).toBe(values[houseLevel(save, id) - 1]);
    const { enhance, idle } = withVillage(save, VILLAGE_CONFIG, ENHANCE_CONFIG, IDLE_CONFIG);
    const item = { instanceId: 'a', templateId: 'x', rarity: 'common' as const, enhanceLevel: 3, equippedBy: null };
    const cost = getEnhanceCost(item, enhance);
    expect(cost).toBe(Math.round(getEnhanceCost(item, ENHANCE_CONFIG) * (1 - effects.enhanceDiscountPct / 100)));
    expect(idle.maxHours).toBe(IDLE_CONFIG.maxHours + effects.idleHours);
    expect(idle.baseExpPerMinute).toBeCloseTo(IDLE_CONFIG.baseExpPerMinute * (1 + effects.expPct / 100));
  });

  it('has a picture and words for every house at every size', () => {
    expect(bakedUrl('village_land')).toBeTruthy();
    expect(bakedUrl('village_plot')).toBeTruthy();
    for (const { id, costs, needs, values } of VILLAGE_CONFIG.houses) {
      expect([needs.length, values.length]).toEqual([costs.length, costs.length]);
      costs.forEach((_, i) => expect(bakedUrl(`village_${id}_${i + 1}`)).toBeTruthy());
      for (const key of ['name', 'desc', 'gain']) expect(vi).toHaveProperty([`village.house.${id}.${key}`]);
    }
  });
});

describe('building in the game', () => {
  beforeEach(() => useGameStore.setState({ saveState: rich(3), toasts: [], villageOpen: false }));

  it('spends gold and closes with Back before the camp does', () => {
    const { openVillage, buildHouse, handleBack } = useGameStore.getState();
    openVillage();
    buildHouse('yard');
    expect(useGameStore.getState().saveState.village).toEqual({ yard: 1 });
    expect(handleBack()).toBe(true);
    expect(useGameStore.getState().villageOpen).toBe(false);
  });
});
