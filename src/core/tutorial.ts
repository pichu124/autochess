import type { TutorialSignal, TutorialStep } from './types';

export const TUTORIAL_SIGNALS: readonly TutorialSignal[] = ['moved', 'fought', 'cast', 'merged', 'arranged', 'boss'];

/** What the player is in the middle of. Nothing is taught while a boss is being fought. */
export type TutorialMoment = 'walk' | 'fight' | 'boss';

/** The first thing the player has not done yet that can be done at this moment, or null. Without a moment: of all. */
export function getTutorialStep(
  steps: readonly TutorialStep[],
  seen: readonly TutorialSignal[],
  moment?: TutorialMoment,
): TutorialStep | null {
  return steps.find((step) => !seen.includes(step.signal) && (moment === undefined || step.during === moment)) ?? null;
}
