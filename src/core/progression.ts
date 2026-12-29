import { mergeStatModifiers, scaleStatModifier } from './synergy';
import type {
  ActiveSkillDefinition,
  DraftOption,
  DraftUpgradeDefinition,
  PassiveTalentDefinition,
  ProgressionConfig,
  RunState,
  SaveState,
  StatModifier,
} from './types';

export function getRunExpForNextLevel(level: number, config: ProgressionConfig): number {
  if (level >= config.runLevelCap) return 0;
  const fromCurve = config.runExpCurve[level];
  if (fromCurve !== undefined && fromCurve > 0) return fromCurve;
  const overflowLevels = Math.max(0, level - config.runExpCurve.length + 1);
  return config.runExpOverflowBase + overflowLevels * config.runExpOverflowStep;
}

export interface ExpGainResult {
  level: number;
  exp: number;
  levelsGained: number;
}

export function addRunExp(
  currentLevel: number,
  currentExp: number,
  gainedExp: number,
  config: ProgressionConfig,
): ExpGainResult {
  let level = Math.max(1, currentLevel);
  let exp = Math.max(0, currentExp) + Math.max(0, gainedExp);
  let levelsGained = 0;

  while (level < config.runLevelCap) {
    const needed = getRunExpForNextLevel(level, config);
    if (needed <= 0 || exp < needed) break;
    exp -= needed;
    level += 1;
    levelsGained += 1;
  }

  if (level >= config.runLevelCap) {
    exp = 0;
  }

  return { level, exp, levelsGained };
}

export function getCommanderExpForNextLevel(level: number, config: ProgressionConfig): number {
  if (level >= config.commanderLevelCap) return 0;
  const fromCurve = config.commanderExpCurve[level];
  if (fromCurve !== undefined && fromCurve > 0) return fromCurve;
  const overflowLevels = Math.max(0, level - config.commanderExpCurve.length + 1);
  return config.commanderExpOverflowBase + overflowLevels * config.commanderExpOverflowStep;
}

export function addCommanderExp(
  currentLevel: number,
  currentExp: number,
  gainedExp: number,
  config: ProgressionConfig,
): ExpGainResult {
  let level = Math.max(1, currentLevel);
  let exp = Math.max(0, currentExp) + Math.max(0, gainedExp);
  let levelsGained = 0;

  while (level < config.commanderLevelCap) {
    const needed = getCommanderExpForNextLevel(level, config);
    if (needed <= 0 || exp < needed) break;
    exp -= needed;
    level += 1;
    levelsGained += 1;
  }

  if (level >= config.commanderLevelCap) {
    exp = 0;
  }

  return { level, exp, levelsGained };
}

export interface StageCompletionReward {
  stageIndex: number;
  gold: number;
  exp: number;
  tier?: number;
  isLastStage?: boolean;
}

export function applyStageCompletion(
  saveState: SaveState,
  reward: StageCompletionReward,
  config: ProgressionConfig,
): SaveState {
  const { commander } = saveState;
  const expResult = addCommanderExp(commander.level, commander.exp, reward.exp, config);
  return {
    ...saveState,
    highestStageCleared: Math.max(saveState.highestStageCleared, reward.stageIndex),
    highestTierCleared: reward.isLastStage
      ? Math.max(saveState.highestTierCleared, reward.tier ?? 0)
      : saveState.highestTierCleared,
    totalRunsCompleted: saveState.totalRunsCompleted + 1,
    commander: {
      ...commander,
      level: expResult.level,
      exp: expResult.exp,
      gold: commander.gold + Math.max(0, reward.gold),
      talentPoints: commander.talentPoints + expResult.levelsGained,
    },
  };
}

export function isStageUnlocked(stageIndex: number, highestStageCleared: number): boolean {
  return stageIndex <= highestStageCleared + 1;
}

function isUpgradeEligible(
  upgrade: DraftUpgradeDefinition,
  runState: RunState,
  skillIds: ReadonlySet<string>,
  config: ProgressionConfig,
): boolean {
  const picks = runState.draftPickCounts[upgrade.id] ?? 0;
  if (picks >= upgrade.maxPicks) return false;
  if (upgrade.skillId && !skillIds.has(upgrade.skillId)) return false;

  if (upgrade.kind === 'max_slots') {
    const delta = upgrade.slotDelta ?? 1;
    return runState.maxSquadSlots + delta <= config.maxSquadSlotsCap;
  }

  if (upgrade.kind === 'skill_upgrade') {
    return upgrade.skillId !== undefined;
  }

  if (upgrade.kind === 'skill_twist') return upgrade.twist !== undefined;
  if (upgrade.kind === 'run_effect') return upgrade.effects !== undefined;

  return upgrade.buffModifiers !== undefined;
}

export function generateDraftOptions(
  runState: RunState,
  skillDefs: readonly ActiveSkillDefinition[],
  config: ProgressionConfig,
  rng: () => number = Math.random,
): DraftOption[] {
  const skillIds = new Set(skillDefs.map((skill) => skill.id));
  const pool = config.draftUpgrades.filter((upgrade) =>
    isUpgradeEligible(upgrade, runState, skillIds, config),
  );

  const selected: DraftOption[] = [];
  const remaining = [...pool];
  const targetCount = Math.min(config.draftOptionsCount, remaining.length);

  for (let i = 0; i < targetCount; i += 1) {
    const totalWeight = remaining.reduce((sum, entry) => sum + Math.max(1, entry.weight), 0);
    let cursor = rng() * totalWeight;
    let pickIndex = remaining.length - 1;

    for (let j = 0; j < remaining.length; j += 1) {
      cursor -= Math.max(1, remaining[j]!.weight);
      if (cursor < 0) {
        pickIndex = j;
        break;
      }
    }

    const picked = remaining.splice(pickIndex, 1)[0];
    if (!picked) break;

    selected.push({
      upgradeId: picked.id,
      kind: picked.kind,
      nameKey: picked.nameKey,
      descriptionKey: picked.descriptionKey,
      skillId: picked.skillId,
      buffModifiers: picked.buffModifiers ? { ...picked.buffModifiers } : undefined,
      slotDelta: picked.slotDelta,
    });
  }

  return selected;
}

export function applyDraftOption(runState: RunState, option: DraftOption): RunState {
  const nextPickCounts: Record<string, number> = {
    ...runState.draftPickCounts,
    [option.upgradeId]: (runState.draftPickCounts[option.upgradeId] ?? 0) + 1,
  };

  if (option.kind === 'max_slots') {
    return {
      ...runState,
      maxSquadSlots: runState.maxSquadSlots + (option.slotDelta ?? 1),
      draftPickCounts: nextPickCounts,
    };
  }

  if (option.kind === 'skill_upgrade' && option.skillId) {
    const current = runState.skillLevels[option.skillId] ?? 1;
    return {
      ...runState,
      skillLevels: {
        ...runState.skillLevels,
        [option.skillId]: current + 1,
      },
      draftPickCounts: nextPickCounts,
    };
  }

  if (option.kind === 'squad_buff' && option.buffModifiers) {
    return {
      ...runState,
      squadBuffs: mergeStatModifiers(runState.squadBuffs, option.buffModifiers),
      draftPickCounts: nextPickCounts,
    };
  }

  return {
    ...runState,
    draftPickCounts: nextPickCounts,
  };
}

export function getTalentUpgradeCost(talent: PassiveTalentDefinition, currentRank: number): number {
  return talent.baseCost + Math.max(0, currentRank) * talent.costGrowth;
}

export interface UpgradeTalentResult {
  ok: boolean;
  reason?: 'talent_not_found' | 'max_rank' | 'insufficient_points';
  saveState: SaveState;
  cost: number;
}

export function upgradePassiveTalent(
  saveState: SaveState,
  talentId: string,
  talents: readonly PassiveTalentDefinition[],
): UpgradeTalentResult {
  const talent = talents.find((entry) => entry.id === talentId);
  if (!talent) {
    return {
      ok: false,
      reason: 'talent_not_found',
      saveState,
      cost: 0,
    };
  }

  const currentRank = saveState.commander.talentRanks[talentId] ?? 0;
  if (currentRank >= talent.maxRank) {
    return {
      ok: false,
      reason: 'max_rank',
      saveState,
      cost: 0,
    };
  }

  const cost = getTalentUpgradeCost(talent, currentRank);
  if (saveState.commander.talentPoints < cost) {
    return {
      ok: false,
      reason: 'insufficient_points',
      saveState,
      cost,
    };
  }

  return {
    ok: true,
    cost,
    saveState: {
      ...saveState,
      commander: {
        ...saveState.commander,
        talentPoints: saveState.commander.talentPoints - cost,
        talentRanks: {
          ...saveState.commander.talentRanks,
          [talentId]: currentRank + 1,
        },
      },
    },
  };
}

export function aggregateTalentModifiers(
  talentRanks: Readonly<Record<string, number>>,
  talents: readonly PassiveTalentDefinition[],
): StatModifier {
  const scaledMods: StatModifier[] = [];
  for (const talent of talents) {
    const rank = talentRanks[talent.id] ?? 0;
    if (rank > 0) {
      scaledMods.push(scaleStatModifier(talent.effectPerRank, rank));
    }
  }
  return mergeStatModifiers(...scaledMods);
}
