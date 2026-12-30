import { isFeatureOpen } from './features';
import { resolveStacks } from './resolve';
import { getHighestSelectableTier } from './tiers';
import { todayList } from './today';
import type { FeatureDefinition, SaveState, StageDefinition, TierConfig } from './types';

export type PlayWhy = 'resume' | 'cup' | 'next' | 'nemesis' | 'rest' | 'today' | 'tier';

export type PlayPick = { why: PlayWhy } & (
  | { kind: 'resume' | 'cup' | 'challenge' | 'puzzle' | 'hunt' | 'journey' }
  | { kind: 'stage'; stageId: string; tier: number }
);

/** After this many losses at one stage something else does more good. */
const TIRED_AFTER = 3;

interface PlayConfig {
  stages: readonly StageDefinition[];
  tiers: TierConfig;
  features: readonly FeatureDefinition[];
  today: Parameters<typeof todayList>[2];
}

/** The one thing most worth playing right now. */
export function playNow(save: SaveState, dayKey: string, isPlaying: boolean, { stages, tiers, features, today }: PlayConfig): PlayPick {
  if (isPlaying) return { kind: 'resume', why: 'resume' };
  if (save.cup && save.cup.place === null) return { kind: 'cup', why: 'cup' };
  const open = todayList(save, dayKey, today).flatMap(({ id, isDone }) => (id !== 'village' && !isDone && isFeatureOpen(id, save, features) ? [id] : []));
  const next = stages.find(({ index }) => index === save.highestStageCleared + 1);
  if (next) {
    if (open.includes('challenge') && resolveStacks(save.losses, next.id, 0) >= TIRED_AFTER) return { kind: 'challenge', why: 'rest' };
    return { kind: 'stage', stageId: next.id, tier: 0, why: save.nemesis ? 'nemesis' : 'next' };
  }
  const first = open[0];
  if (first) return { kind: first, why: 'today' };
  return { kind: 'stage', stageId: stages.at(-1)!.id, tier: getHighestSelectableTier(save, stages.length, tiers), why: save.nemesis ? 'nemesis' : 'tier' };
}
