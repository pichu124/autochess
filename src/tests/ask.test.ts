import { describe, expect, it } from 'vitest';
import { afterQuestion, questionFor } from '../core/ask';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { noteRun, startCounter, statPlace } from '../core/stats';
import type { SaveState } from '../core/types';
import { ASK_CONFIG as C, vi } from '../data';

const save = (runs: number, over: Partial<SaveState> = {}): SaveState => ({ ...createDefaultSaveState(), totalRunsCompleted: runs, ...over });

describe('asking the player', () => {
  it('waits for a few runs, then leaves them in peace for a while', () => {
    expect(questionFor(save(C.firstAfterRuns - 1), 'stage_1', C)).toBeNull();
    const now = save(C.firstAfterRuns);
    expect(questionFor(now, 'stage_1', C)).toBe(C.questions[0]);
    const later = afterQuestion(now);
    expect(questionFor(later, 'stage_1', C)).toBeNull();
    expect(questionFor({ ...later, totalRunsCompleted: now.totalRunsCompleted + C.everyRuns - 1 }, 'stage_1', C)).toBeNull();
    expect(questionFor({ ...later, totalRunsCompleted: now.totalRunsCompleted + C.everyRuns }, 'stage_1', C)).toBe(C.questions[1]);
  });

  it('starts again after the last question', () => {
    const all = save(500, { asked: { at: 0, count: C.questions.length } });
    expect(questionFor(all, 'stage_1', C)).toBe(C.questions[0]);
  });

  it('only asks about the stages, and never someone who shares no numbers', () => {
    expect(questionFor(save(50), 'tower', C)).toBeNull();
    const quiet = save(50);
    expect(questionFor({ ...quiet, settings: { ...quiet.settings, count: false } }, 'stage_1', C)).toBeNull();
  });

  it('hands in answers the server takes, without touching the run that is counted', () => {
    const words = C.questions.flatMap(({ answers }) => answers);
    expect(new Set(words).size).toBe(words.length);
    for (const answer of words) {
      const notes = { ...startCounter(), open: { place: 'stage_3', camps: 1, isBoss: false } };
      const next = noteRun(notes, { kind: 'answer', place: 'stage_3', answer });
      expect(next).toEqual({ ...notes, counts: { [`ask.stage_3.${answer}`]: 1 } });
      expect(answer).toMatch(/^[a-z]{3,10}$/);
    }
  });

  it('counts a fight of two apart from the weekly hunt', () => {
    expect(statPlace({ stageId: 'hunt', coop: {} as never })).toBe('coop');
  });

  it('keeps its place in the save and has words for everything', () => {
    expect(migrateSaveState({ ...save(1), asked: { at: 4, count: 2 } }).asked).toEqual({ at: 4, count: 2 });
    expect(migrateSaveState({ ...save(1), asked: 'x' }).asked).toEqual({ at: 0, count: 0 });
    const texts: Record<string, string> = vi;
    for (const { id, answers } of C.questions) for (const key of [`ask.${id}`, ...answers.map((answer) => `ask.answer.${answer}`)]) expect(texts[key], key).toBeTruthy();
  });
});
