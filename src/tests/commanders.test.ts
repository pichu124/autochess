import { describe, expect, it } from 'vitest';
import { segmentDistance } from '../core/combat';
import { chooseCommander, commanderOf, isCommanderUnlocked } from '../core/commanders';
import { computeCommanderSkillPower } from '../core/commander';
import { generateDraftOptions } from '../core/progression';
import { collectRunEffects } from '../core/runEffects';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { pickRisen, rememberFallen, risenFrom } from '../core/risen';
import type { EnemyArchetype, RunState } from '../core/types';
import { ACTIVE_SKILLS, COMMANDERS, COMMANDER_BASE_STATS, ENEMY_MAP, PROGRESSION_CONFIG, SKILL_MAP, t, SUMMON_MAP, VFX_CONFIG, vi } from '../data';
import { ASSET_MANIFEST_MAP } from '../game/textures/assetManifest';

const run = (commanderId?: string) =>
  ({ commanderId, draftPickCounts: {}, maxSquadSlots: PROGRESSION_CONFIG.maxSquadSlotsCap, skillLevels: {} }) as unknown as RunState;

describe('commanders', () => {
  it('fall back to the first one', () => {
    expect(commanderOf(undefined, COMMANDERS)).toBe(COMMANDERS[0]);
    expect(commanderOf('nobody', COMMANDERS)).toBe(COMMANDERS[0]);
    expect(commanderOf('frost', COMMANDERS).id).toBe('frost');
  });

  it('open up as stages are cleared', () => {
    const frost = commanderOf('frost', COMMANDERS);
    expect(isCommanderUnlocked(COMMANDERS[0]!, 0)).toBe(true);
    expect(isCommanderUnlocked(frost, frost.unlockStage - 1)).toBe(false);
    expect(isCommanderUnlocked(frost, frost.unlockStage)).toBe(true);
  });

  it('can be chosen only once unlocked', () => {
    const save = createDefaultSaveState(1);
    expect(save.commanderId).toBe('knight');
    expect(chooseCommander(save, 'frost', COMMANDERS)).toBe(save);
    expect(chooseCommander({ ...save, highestStageCleared: 9 }, 'frost', COMMANDERS).commanderId).toBe('frost');
    expect(chooseCommander(save, 'nobody', COMMANDERS)).toBe(save);
  });

  it('stay chosen in the save', () => {
    const save = { ...createDefaultSaveState(1), commanderId: 'grove' };
    expect(migrateSaveState(JSON.parse(JSON.stringify(save)), 1).commanderId).toBe('grove');
    expect(migrateSaveState({ ...save, commanderId: 5 }, 1).commanderId).toBe('knight');
  });

  it('are only offered cards for their own skills', () => {
    for (const commander of COMMANDERS) {
      const own = commander.skills.map((id) => SKILL_MAP[id]!);
      const config = { ...PROGRESSION_CONFIG, draftOptionsCount: 99 };
      const offered = generateDraftOptions(run(commander.id), own, config, () => 0);
      const skillIds = PROGRESSION_CONFIG.draftUpgrades
        .filter((u) => offered.some((o) => o.upgradeId === u.id) && u.skillId)
        .map((u) => u.skillId!);
      expect(new Set(skillIds)).toEqual(new Set(commander.skills));
    }
  });

  it('bring their own trait into the run', () => {
    const grove = commanderOf('grove', COMMANDERS);
    const effects = collectRunEffects({}, [], [], [], grove.effects);
    expect(effects.summonPowerPct).toBe(grove.effects?.summonPowerPct);
    expect(effects.meteorBurnPct).toBe(0);
  });
});

describe('a lance', () => {
  it('reaches what is near its line, not what is beyond its ends', () => {
    const [from, to] = [{ x: 0, y: 0 }, { x: 100, y: 0 }];
    expect(segmentDistance({ x: 50, y: 20 }, from, to)).toBe(20);
    expect(segmentDistance({ x: 130, y: 40 }, from, to)).toBe(50);
    expect(segmentDistance({ x: 3, y: 4 }, from, from)).toBe(5);
  });
});

describe('commander data', () => {
  it.each(COMMANDERS)('$id has a picture, a name and four skills', (commander) => {
    expect(ASSET_MANIFEST_MAP[commander.textureKey]).toBeDefined();
    expect(vi).toHaveProperty([commander.nameKey]);
    expect(vi).toHaveProperty([commander.descriptionKey]);
    expect(commander.skills).toHaveLength(4);
  });

  it.each(ACTIVE_SKILLS)('$id belongs to one commander and is complete', (skill) => {
    expect(COMMANDERS.filter((c) => c.skills.includes(skill.id))).toHaveLength(1);
    expect(VFX_CONFIG.skills[skill.id]).toBeDefined();
    for (const key of [skill.nameKey, skill.descriptionKey, `skill.${skill.id}.short`]) expect(vi).toHaveProperty([key]);
    expect(PROGRESSION_CONFIG.draftUpgrades.some((u) => u.kind === 'skill_upgrade' && u.skillId === skill.id)).toBe(true);
    if (skill.effect === 'summon') expect(SUMMON_MAP[skill.summonId!]).toBeDefined();
  });

  it('shields do not depend on attack', () => {
    const stats = { ...COMMANDER_BASE_STATS, atk: COMMANDER_BASE_STATS.atk * 2, skillPowerPct: 0, hpRegenPctPerSec: 0, damageReductionPct: 0 };
    const shield = SKILL_MAP['bark_shield']!;
    const lance = SKILL_MAP['ice_lance']!;
    expect(computeCommanderSkillPower(shield, 1, stats, COMMANDER_BASE_STATS)).toBe(shield.powerValue);
    expect(computeCommanderSkillPower(lance, 1, stats, COMMANDER_BASE_STATS)).toBe(lance.powerValue * 2);
  });
});

describe('the shadow commander', () => {
  const wolf = ENEMY_MAP['forest_wolf']!;
  const boss = Object.values(ENEMY_MAP).find((enemy) => enemy.role === 'boss')!;
  const base = SUMMON_MAP['risen']!;

  it('remembers the enemies that fell last, never a boss', () => {
    const others = Object.values(ENEMY_MAP).filter((enemy) => enemy.role !== 'boss').slice(0, 5);
    const fallen = others.reduce<EnemyArchetype[]>((list, enemy) => rememberFallen(list, enemy, 3), []);
    expect(fallen).toEqual(others.slice(2));
    expect(rememberFallen(fallen, boss, 3)).toBe(fallen);
  });

  it('raises the last ones first, and repeats them when there are too few', () => {
    const [a, b, c] = Object.values(ENEMY_MAP);
    expect(pickRisen([a!, b!, c!], 2)).toEqual([c, b]);
    expect(pickRisen([a!], 2)).toEqual([a, a]);
    expect(pickRisen([], 2)).toEqual([]);
  });

  it('gives the risen the looks and the reach of the fallen', () => {
    const risen = risenFrom(base, wolf);
    expect(risen.visual.textureKey).toBe('enemy_forest_wolf');
    expect(risen.nameKey).toBe(wolf.nameKey);
    expect(risen.range).toBe(base.range);
    expect(risenFrom(base, { ...wolf, range: 260 }).range).toBe(260);
    expect(risenFrom(base, { ...wolf, textureKey: 'unit_x' }).visual.textureKey).toBe('unit_x');
  });

  it('pays with blood for calling the dead, and gets some back by draining', () => {
    expect(SKILL_MAP['raise_dead']!.hpCostPct).toBeGreaterThan(0);
    for (const id of ['raise_dead', 'blood_pact'] as const) expect(t(`skill.${id}.desc`)).toContain(`${SKILL_MAP[id]!.hpCostPct}% máu`);
    expect(SKILL_MAP['blood_pact']!.hpCostPct).toBeGreaterThan(0);
    expect(SKILL_MAP['soul_drain']!.healPct).toBeGreaterThan(0);
  });
});

describe('what a Commander says about themselves', () => {
  it('names the numbers that are in the data', () => {
    for (const { id, modifiers, effects } of COMMANDERS) {
      const text = t(`commander.${id}.desc`);
      for (const value of [...Object.values(modifiers ?? {}), ...Object.values(effects ?? {})]) expect(text, id).toContain(`${value}%`);
    }
  });
});
