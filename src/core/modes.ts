import { isFeatureOpen } from './features';
import type { FeatureDefinition, FeatureId, ModeGroup, ModeGroupId, SaveState, StageDefinition } from './types';

export function groupOfMode(mode: FeatureId, groups: readonly ModeGroup[]): ModeGroupId {
  return groups.find(({ modes }) => modes.includes(mode))?.id ?? groups[0]!.id;
}

/** Groups with something to play in them. The first one holds the campaign, so it is always there. */
export function openGroups(
  progress: Pick<SaveState, 'fightsWon' | 'highestStageCleared' | 'featuresSeen'>,
  groups: readonly ModeGroup[],
  features: readonly FeatureDefinition[],
): ModeGroupId[] {
  return groups.filter(({ modes }, i) => i === 0 || modes.some((id) => isFeatureOpen(id, progress, features))).map(({ id }) => id);
}

/** The stage worth showing in full: the one being played, else the next to beat. */
export function shownStage(playing: string | undefined, highestStageCleared: number, stages: ReadonlyArray<Pick<StageDefinition, 'id' | 'index'>>): string {
  const next = stages.find(({ index }) => index === highestStageCleared + 1) ?? stages[stages.length - 1]!;
  return stages.some(({ id }) => id === playing) ? playing! : next.id;
}
