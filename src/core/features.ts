import type { FeatureDefinition, FeatureId, SaveState } from './types';

/** Stands for a player who knew the game before features opened little by little, or who asked for all of them. */
export const VETERAN_FIGHTS = 1000;

type Progress = Pick<SaveState, 'fightsWon' | 'highestStageCleared'>;

export function isFeatureOpen(id: FeatureId, { fightsWon, highestStageCleared }: Progress, features: readonly FeatureDefinition[]): boolean {
  if (fightsWon >= VETERAN_FIGHTS) return true;
  const feature = features.find((entry) => entry.id === id);
  return !feature || (fightsWon >= feature.fights && highestStageCleared >= feature.stage);
}

export function openFeatures(progress: Progress, features: readonly FeatureDefinition[]): FeatureId[] {
  return features.map(({ id }) => id).filter((id) => isFeatureOpen(id, progress, features));
}

/** The open feature to explain next. */
export function nextNewFeature(
  saveState: Progress & Pick<SaveState, 'featuresSeen'>,
  features: readonly FeatureDefinition[],
): FeatureDefinition | null {
  if (saveState.fightsWon >= VETERAN_FIGHTS) return null;
  return features.find(({ id }) => !saveState.featuresSeen.includes(id) && isFeatureOpen(id, saveState, features)) ?? null;
}

export function seeFeature(saveState: SaveState, id: FeatureId): SaveState {
  return saveState.featuresSeen.includes(id) ? saveState : { ...saveState, featuresSeen: [...saveState.featuresSeen, id] };
}
