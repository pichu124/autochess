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

  it('teaches only what can be done right now', () => {
    expect(getTutorialStep(TUTORIAL_STEPS, ['moved', 'fought'], 'fight')?.signal).toBe('cast');
    // The fight is over and the skill was never used: on to the shop.
    expect(getTutorialStep(TUTORIAL_STEPS, ['moved', 'fought'], 'walk')?.signal).toBe('merged');
    expect(getTutorialStep(TUTORIAL_STEPS, ['moved', 'fought', 'cast'], 'fight')).toBeNull();
    expect(getTutorialStep(TUTORIAL_STEPS, [], 'boss')).toBeNull();
  });

  it('has text for every step', () => {
    for (const step of TUTORIAL_STEPS) {
      expect((vi as Record<string, string>)[step.textKey], step.textKey).toBeTruthy();
    }
  });
});
