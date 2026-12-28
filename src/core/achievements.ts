import type { AchievementDefinition, FeatLimits, FeatMetric, SaveState } from './types';

const WIN_PREFIX = 'win_';

/** Name of the counter for stages won with a Commander. */
export function winKey(commanderId: string): string {
  return WIN_PREFIX + commanderId;
}

function metricValue(saveState: SaveState, { metric }: AchievementDefinition): number {
  switch (metric) {
    case 'towerBest':
    case 'highestStageCleared':
    case 'highestTierCleared':
      return saveState[metric];
    case 'commandersWon':
      return Object.keys(saveState.stats).filter((key) => key.startsWith(WIN_PREFIX)).length;
    default:
      return saveState.stats[metric] ?? 0;
  }
}

/** Never above the target. */
export function achievementProgress(saveState: SaveState, achievement: AchievementDefinition): number {
  return Math.min(achievement.target, metricValue(saveState, achievement));
}

export function isAchievementDone(saveState: SaveState, achievement: AchievementDefinition): boolean {
  return metricValue(saveState, achievement) >= achievement.target;
}

export function addStat(saveState: SaveState, key: string, amount = 1): SaveState {
  return { ...saveState, stats: { ...saveState.stats, [key]: (saveState.stats[key] ?? 0) + amount } };
}

export interface FightOutcome {
  victory: boolean;
  isBoss: boolean;
  /** Units knocked out by the end. */
  fallen: number;
  squadSize: number;
}

export function countFeats({ victory, isBoss, fallen, squadSize }: FightOutcome, limits: FeatLimits): FeatMetric[] {
  if (!victory || !isBoss) return [];
  const feats: FeatMetric[] = [];
  if (fallen === 0) feats.push('flawlessBosses');
  if (squadSize <= limits.smallSquad) feats.push('smallSquadBosses');
  return feats;
}

export function newlyDone(
  before: SaveState,
  after: SaveState,
  achievements: readonly AchievementDefinition[],
): AchievementDefinition[] {
  return achievements.filter((entry) => isAchievementDone(after, entry) && !isAchievementDone(before, entry));
}

export function countClaimableAchievements(saveState: SaveState, achievements: readonly AchievementDefinition[]): number {
  return achievements.filter((entry) => isAchievementDone(saveState, entry) && !saveState.achievements.includes(entry.id))
    .length;
}

/** Null when it is not finished or was already claimed. */
export function claimAchievement(
  saveState: SaveState,
  id: string,
  achievements: readonly AchievementDefinition[],
): SaveState | null {
  const entry = achievements.find((candidate) => candidate.id === id);
  if (!entry || !isAchievementDone(saveState, entry) || saveState.achievements.includes(id)) return null;
  const { commander } = saveState;
  return {
    ...saveState,
    achievements: [...saveState.achievements, id],
    commander: { ...commander, gold: commander.gold + entry.rewardGold },
  };
}
