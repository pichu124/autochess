import { beforeEach, describe, expect, it } from 'vitest';
import { addCount, countsHere, noteRun, noteVisit, startCounter, statPlace, type StatNotes } from '../core/stats';
import type { StorageLike } from '../core/types';
import { createStatSender } from '../ui/cloud/stats';

// The same as in server/autochess.sql.
const KEY = /^(step|start|win|loss|quit|ask)\.(stage_[1-9]|first|quick|tower|challenge|journey|match|hunt|coop|workshop)(\.(boss|camp_[0-9]{1,3}|[a-z]{3,10}))?$/;
const at = (place: string, camps: number) => ({ place, camps });

describe('where a run takes place', () => {
  it('names the mode, or the stage', () => {
    expect(statPlace({ stageId: 'stage_3' })).toBe('stage_3');
    expect(statPlace({ stageId: 'stage_1', quick: true, first: true })).toBe('first');
    expect(statPlace({ stageId: 'stage_2', quick: true })).toBe('quick');
    expect(statPlace({ stageId: 'tower' })).toBe('tower');
    expect(statPlace({ stageId: 'stage_2', challenge: {} as never })).toBe('challenge');
  });
});

describe('who is counted', () => {
  it('leaves out machines that try the game and pages opened on the maker\'s own computer', () => {
    expect(countsHere({ host: 'pichu124.github.io', isAutomated: false, isApp: false })).toBe(true);
    expect(countsHere({ host: 'pichu124.github.io', isAutomated: true, isApp: false })).toBe(false);
    for (const host of ['localhost', '127.0.0.1', '192.168.1.8', '10.0.0.4', '']) expect(countsHere({ host, isAutomated: false, isApp: false })).toBe(false);
  });

  it('counts the app, which calls itself localhost', () => {
    expect(countsHere({ host: 'localhost', isAutomated: false, isApp: true })).toBe(true);
  });

  it('says how far a newcomer got before the first step', () => {
    const notes = (['shown', 'touched', 'left'] as const).reduce((next, step) => noteRun(next, { kind: 'step', step }), startCounter());
    for (const key of Object.keys(notes.counts)) expect(key).toMatch(KEY);
    expect(Object.keys(notes.counts)).toEqual(['step.first.shown', 'step.first.touched', 'step.first.left']);
  });
});

describe('counting runs', () => {
  const play = (...steps: Array<(notes: StatNotes) => StatNotes>) => steps.reduce((notes, step) => step(notes), startCounter()).counts;

  it('counts a run from its first fight, not from opening the game', () => {
    expect(play((n) => noteRun(n, { kind: 'ready', ...at('stage_1', 0) }))).toEqual({});
    expect(play((n) => noteRun(n, { kind: 'fight', ...at('stage_1', 0), isBoss: false }), (n) => noteRun(n, { kind: 'fight', ...at('stage_1', 1), isBoss: false }))).toEqual({ 'start.stage_1': 1 });
  });

  it('tells where a run was lost', () => {
    const lost = play((n) => noteRun(n, { kind: 'fight', ...at('stage_2', 0), isBoss: false }), (n) => noteRun(n, { kind: 'end', ...at('stage_2', 2), victory: false }));
    expect(lost).toEqual({ 'start.stage_2': 1, 'loss.stage_2.camp_3': 1 });
    const boss = play((n) => noteRun(n, { kind: 'fight', ...at('stage_2', 4), isBoss: true }), (n) => noteRun(n, { kind: 'end', ...at('stage_2', 4), victory: false }));
    expect(boss).toEqual({ 'start.stage_2': 1, 'loss.stage_2.boss': 1 });
    expect(play((n) => noteRun(n, { kind: 'fight', ...at('first', 2), isBoss: true }), (n) => noteRun(n, { kind: 'end', ...at('first', 2), victory: true }))).toEqual({ 'start.first': 1, 'win.first': 1 });
  });

  it('counts a run left halfway, unless it goes on', () => {
    const fight = (n: StatNotes) => noteRun(n, { kind: 'fight', ...at('stage_1', 1), isBoss: false });
    expect(play(fight, (n) => noteRun(n, { kind: 'ready', ...at('stage_1', 0) }))).toEqual({ 'start.stage_1': 1, 'quit.stage_1.camp_2': 1 });
    expect(play(fight, (n) => noteRun(n, { kind: 'ready', ...at('stage_1', 1) }), fight)).toEqual({ 'start.stage_1': 1 });
  });

  it('counts each step of the first run once', () => {
    const step = (n: StatNotes) => noteRun(n, { kind: 'step', step: 'merged' });
    expect(play(step, step)).toEqual({ 'step.first.merged': 1 });
  });

  it('makes only keys the server takes, and not without end', () => {
    let notes = startCounter();
    for (let i = 0; i < 99; i += 1) notes = addCount(notes, `loss.stage_1.camp_${i}`);
    expect(Object.keys(notes.counts).length).toBeLessThanOrEqual(40);
    for (const key of Object.keys(notes.counts)) expect(key).toMatch(KEY);
  });
});

describe('coming back', () => {
  const visits = (...days: number[]) => days.reduce((notes, day) => noteVisit(notes, day), startCounter());

  it('counts the first visit once, however often the game is opened that day', () => {
    expect(visits(100, 100, 100).counts).toEqual({ 'step.first.opened': 1 });
  });

  it('counts whoever is back on a later day, and after a week', () => {
    expect(visits(100, 101, 102).counts).toEqual({ 'step.first.opened': 1, 'step.first.nextday': 1 });
    expect(visits(100, 109).counts).toEqual({ 'step.first.opened': 1, 'step.first.nextday': 1, 'step.first.nextweek': 1 });
  });

  it('does not take someone who played before this was counted for a newcomer', () => {
    expect(noteVisit(startCounter(), 100, false).counts).toEqual({});
  });

  it('makes keys the server takes', () => {
    for (const key of Object.keys(visits(1, 9).counts)) expect(key).toMatch(KEY);
  });
});

describe('sending counts', () => {
  let stored: Map<string, string>;
  let storage: StorageLike;
  beforeEach(() => {
    stored = new Map();
    storage = { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => void stored.set(key, value), removeItem: (key) => void stored.delete(key) };
  });
  const fight = { kind: 'fight', place: 'stage_1', camps: 0, isBoss: false } as const;

  it('sends numbers and nothing else, once', async () => {
    const sent: unknown[] = [];
    const sender = createStatSender(async (counts) => void sent.push(counts), storage, () => true);
    sender.note(fight);
    await sender.flush();
    await sender.flush();
    expect(sent).toEqual([{ 'start.stage_1': 1 }]);
  });

  it('keeps what could not be sent, also when the game is closed', async () => {
    const down = createStatSender(() => Promise.reject(new Error('down')), storage, () => true);
    down.note(fight);
    await down.flush();
    const sent: unknown[] = [];
    await createStatSender(async (counts) => void sent.push(counts), storage, () => true).flush();
    expect(sent).toEqual([{ 'start.stage_1': 1 }]);
  });

  it('neither keeps nor sends anything once it is switched off', async () => {
    let isOn = true;
    const sent: unknown[] = [];
    const sender = createStatSender(async (counts) => void sent.push(counts), storage, () => isOn);
    sender.note(fight);
    isOn = false;
    sender.note({ ...fight, kind: 'fight' });
    await sender.flush();
    isOn = true;
    await sender.flush();
    expect(sent).toEqual([]);
  });
});
