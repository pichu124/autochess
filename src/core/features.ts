import type { FeatureDefinition, FeatureId, SaveState } from './types';

/** Stands for a player who knew the game before features opened little by little, or who asked for all of them. */
export const VETERAN_FIGHTS = 1000;

type Progress = Pick<SaveState, 'fightsWon' | 'highestStageCleared' | 'featuresSeen'>;

/** Features that once opened together under one name; whoever had it keeps them all. */
const ONCE_TOGETHER: Record<string, readonly FeatureId[]> = { modes: ['quick', 'challenge', 'puzzle', 'tower', 'friends', 'journey'] };

export function splitFeatures(seen: readonly string[]): string[] {
  return [...new Set(seen.flatMap((id): readonly string[] => ONCE_TOGETHER[id] ?? [id]))];
}

export function isFeatureOpen(id: FeatureId, { fightsWon, highestStageCleared, featuresSeen }: Progress, features: readonly FeatureDefinition[]): boolean {
  if (fightsWon >= VETERAN_FIGHTS) return true;
  const feature = features.find((entry) => entry.id === id);
  return !feature || (highestStageCleared >= feature.stage && (fightsWon >= feature.fights || featuresSeen.includes(id)));
}

export function openFeatures(progress: Progress, features: readonly FeatureDefinition[]): FeatureId[] {
  return features.map(({ id }) => id).filter((id) => isFeatureOpen(id, progress, features));
}

/** The open feature to explain next. */
export function nextNewFeature(
  saveState: Progress,
  features: readonly FeatureDefinition[],
): FeatureDefinition | null {
  if (saveState.fightsWon >= VETERAN_FIGHTS) return null;
  return features.find(({ id }) => !saveState.featuresSeen.includes(id) && isFeatureOpen(id, saveState, features)) ?? null;
}

/** Which of these opens next, and what is still missing for it. */
export function nextToOpen(
  ids: readonly FeatureId[],
  progress: Progress,
  features: readonly FeatureDefinition[],
): { id: FeatureId; fightsLeft: number; stage: number | null } | null {
  const next = features.find(({ id }) => ids.includes(id) && !isFeatureOpen(id, progress, features));
  if (!next) return null;
  return {
    id: next.id,
    fightsLeft: Math.max(0, next.fights - progress.fightsWon),
    stage: progress.highestStageCleared < next.stage ? next.stage : null,
  };
}

export function seeFeature(saveState: SaveState, id: FeatureId): SaveState {
  return saveState.featuresSeen.includes(id) ? saveState : { ...saveState, featuresSeen: [...saveState.featuresSeen, id] };
}
