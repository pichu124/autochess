import { describe, expect, it } from 'vitest';
import {
  addCommanderExp,
  addRunExp,
  aggregateTalentModifiers,
  applyDraftOption,
  generateDraftOptions,
  getRunExpForNextLevel,
  upgradePassiveTalent,
} from '../core/progression';
import { createDefaultSaveState } from '../core/saveManager';
import type { RunState } from '../core/types';
import { ACTIVE_SKILLS, PASSIVE_TALENTS, PROGRESSION_CONFIG } from '../data';

function makeRunState(overrides: Partial<RunState> = {}): RunState {
  return {
    stageId: 'stage_1',
    commanderId: 'knight',
    tier: 0,
    gold: 10,
    runLevel: 1,
    runExp: 0,
    maxSquadSlots: PROGRESSION_CONFIG.startingMaxSquadSlots,
    roster: [],
    gearBag: [],
    relics: [],
    shop: { slots: [], rerollCost: 2 },
    skillLevels: {
      rally_heal: 1,
      attack_order: 1,
      loot_vortex: 1,
      meteor_strike: 1,
    },
    squadBuffs: {},
    draftPickCounts: {},
    clearedCampIds: [],
    openedChestIds: [],
    resolvedEventIds: [],
    bossDefeated: false,
    ...overrides,
  };
}

describe('progression, draft generator & passive talents', () => {
  it('handles multi-level run EXP gain and caps at runLevelCap', () => {
    const firstNeeded = getRunExpForNextLevel(1, PROGRESSION_CONFIG);
    const secondNeeded = getRunExpForNextLevel(2, PROGRESSION_CONFIG);

    const result = addRunExp(1, 0, firstNeeded + secondNeeded + 10, PROGRESSION_CONFIG);
    expect(result.level).toBe(3);
    expect(result.exp).toBe(10);
    expect(result.levelsGained).toBe(2);

    const capped = addRunExp(1, 0, 999999, PROGRESSION_CONFIG);
    expect(capped.level).toBe(PROGRESSION_CONFIG.runLevelCap);
    expect(capped.exp).toBe(0);
  });

  it('handles commander EXP leveling up cleanly', () => {
    const result = addCommanderExp(1, 0, 300, PROGRESSION_CONFIG);
    expect(result.level).toBeGreaterThanOrEqual(2);
    expect(result.levelsGained).toBe(result.level - 1);
  });

  it('generates 3 unique eligible draft options and excludes max-slot upgrades at cap', () => {
    let call = 0;
    const rng = () => {
      call += 1;
      return (call * 0.27) % 1;
    };

    const options = generateDraftOptions(makeRunState(), ACTIVE_SKILLS, PROGRESSION_CONFIG, rng);
    expect(options).toHaveLength(3);
    expect(new Set(options.map((o) => o.upgradeId)).size).toBe(3);

    const cappedState = makeRunState({
      maxSquadSlots: PROGRESSION_CONFIG.maxSquadSlotsCap,
    });
    const cappedOptions = generateDraftOptions(cappedState, ACTIVE_SKILLS, PROGRESSION_CONFIG, rng);
    expect(cappedOptions.some((o) => o.kind === 'max_slots')).toBe(false);
  });

  it('applies max_slots, skill_upgrade, and squad_buff draft options immutably', () => {
    const base = makeRunState();
    const afterSlot = applyDraftOption(base, {
      upgradeId: 'draft_slot_plus_1',
      kind: 'max_slots',
      nameKey: 'draft.slot_plus_1.name',
      descriptionKey: 'draft.slot_plus_1.desc',
      slotDelta: 1,
    });
    expect(afterSlot.maxSquadSlots).toBe(base.maxSquadSlots + 1);
    expect(base.maxSquadSlots).toBe(PROGRESSION_CONFIG.startingMaxSquadSlots);

    const afterSkill = applyDraftOption(afterSlot, {
      upgradeId: 'draft_skill_meteor_strike',
      kind: 'skill_upgrade',
      nameKey: 'draft.skill_meteor_strike.name',
      descriptionKey: 'draft.skill_meteor_strike.desc',
      skillId: 'meteor_strike',
    });
    expect(afterSkill.skillLevels['meteor_strike']).toBe(2);

    const afterBuff = applyDraftOption(afterSkill, {
      upgradeId: 'draft_buff_atk',
      kind: 'squad_buff',
      nameKey: 'draft.buff_atk.name',
      descriptionKey: 'draft.buff_atk.desc',
      buffModifiers: { atkPct: 16 },
    });
    expect(afterBuff.squadBuffs.atkPct).toBe(16);
    expect(afterBuff.draftPickCounts['draft_buff_atk']).toBe(1);
  });

  it('upgrades passive talents and aggregates cumulative modifiers', () => {
    const save = createDefaultSaveState(1000);
    const noPoints = upgradePassiveTalent(save, 'talent_vitality', PASSIVE_TALENTS);
    expect(noPoints.ok).toBe(false);
    expect(noPoints.reason).toBe('insufficient_points');

    const withPoints = {
      ...save,
      commander: { ...save.commander, talentPoints: 5 },
    };
    const r1 = upgradePassiveTalent(withPoints, 'talent_vitality', PASSIVE_TALENTS);
    expect(r1.ok).toBe(true);
    expect(r1.saveState.commander.talentRanks['talent_vitality']).toBe(1);
    expect(r1.saveState.commander.talentPoints).toBe(4);

    const r2 = upgradePassiveTalent(r1.saveState, 'talent_vitality', PASSIVE_TALENTS);
    expect(r2.ok).toBe(true);
    expect(r2.saveState.commander.talentRanks['talent_vitality']).toBe(2);
    expect(r2.saveState.commander.talentPoints).toBe(2);

    const mods = aggregateTalentModifiers(r2.saveState.commander.talentRanks, PASSIVE_TALENTS);
    expect(mods.hpPct).toBe(10);
    expect(mods.flatHp).toBe(60);
  });
});
