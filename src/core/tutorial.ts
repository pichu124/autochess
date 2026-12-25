import type { TutorialSignal, TutorialStep } from './types';

/** The first step whose action the player has not done yet, or null when all are done. */
export function getTutorialStep(
  steps: readonly TutorialStep[],
  seen: readonly TutorialSignal[],
): TutorialStep | null {
  return steps.find((step) => !seen.includes(step.signal)) ?? null;
}
