import type { AskConfig, AskQuestion, SaveState } from './types';

/** The question to put at the end of this run, if any. They take turns. */
export function questionFor(
  { totalRunsCompleted, asked, settings }: Pick<SaveState, 'totalRunsCompleted' | 'asked' | 'settings'>,
  place: string,
  { firstAfterRuns, everyRuns, questions }: AskConfig,
): AskQuestion | null {
  if (!settings.count || !place.startsWith('stage_')) return null;
  const due = asked.count === 0 ? firstAfterRuns : asked.at + everyRuns;
  return totalRunsCompleted >= due ? questions[asked.count % questions.length]! : null;
}

/** Answered or waved away, it is not asked again soon. */
export function afterQuestion(saveState: SaveState): SaveState {
  return { ...saveState, asked: { at: saveState.totalRunsCompleted, count: saveState.asked.count + 1 } };
}
