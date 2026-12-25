import { describe, expect, it } from 'vitest';
import { getTutorialStep } from '../core/tutorial';
import { TUTORIAL_STEPS, vi } from '../data';

describe('first-run tutorial', () => {
  it('shows the first thing the player has not done yet', () => {
    const signals = TUTORIAL_STEPS.map((step) => step.signal);
    expect(getTutorialStep(TUTORIAL_STEPS, [])?.signal).toBe(signals[0]);
    expect(getTutorialStep(TUTORIAL_STEPS, [signals[0]!, signals[2]!])?.signal).toBe(signals[1]);
    expect(getTutorialStep(TUTORIAL_STEPS, signals)).toBeNull();
  });

  it('has text for every step', () => {
    for (const step of TUTORIAL_STEPS) {
      expect((vi as Record<string, string>)[step.textKey], step.textKey).toBeTruthy();
    }
  });
});
