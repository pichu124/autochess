import { describe, expect, it } from 'vitest';
import { bestMime, clipVerdict, isBetterClip, isNearEnd, newClip, seeMoment, tickClip } from '../core/moments';
import { migrateSaveState } from '../core/saveManager';
import { MOMENTS_CONFIG as C } from '../data';

const at = (sec: number, clip = newClip()) => tickClip(clip, sec);

describe('the best moment of a run', () => {
  it('throws a quiet stretch away, so a clip starts shortly before something happens', () => {
    expect(clipVerdict(at(C.quietSec - 0.1), C)).toBe('go');
    expect(clipVerdict(at(C.quietSec), C)).toBe('drop');
  });

  it('keeps going for a while after a moment and never cuts right on it', () => {
    const seen = seeMoment(at(4), { kind: 'boss', name: 'Kraken' }, C);
    expect(clipVerdict(tickClip(seen, C.clipSec - 4), C)).toBe('keep');
    const late = seeMoment(at(C.clipSec - 4.2, seen), { kind: 'duo' }, C);
    expect(clipVerdict(tickClip(late, 0.5), C)).toBe('go');
    expect(clipVerdict(tickClip(late, C.tailSec + 0.1), C)).toBe('keep');
  });

  it('waits for the end of a fight that is nearly over, so the last blow is not cut off', () => {
    const last = newClip(true);
    expect(clipVerdict(at(C.quietSec + 1, last), C)).toBe('go');
    expect(clipVerdict(seeMoment(at(C.maxSec + 1, last), { kind: 'kill' }, C), C)).toBe('go');
    expect(clipVerdict(at(C.holdSec, last), C)).toBe('drop');
  });

  it('knows when a fight is nearly over', () => {
    expect(isNearEnd({ bossHp: 10, bossMaxHp: 100 }, C)).toBe(true);
    expect(isNearEnd({ bossHp: 60, bossMaxHp: 100 }, C)).toBe(false);
    expect(isNearEnd({}, C)).toBe(false);
  });

  it('ends at the longest length whatever goes on', () => {
    expect(clipVerdict(seeMoment(at(C.maxSec), { kind: 'duo' }, C), C)).toBe('keep');
  });

  it('is named after its greatest moment and adds all of them up', () => {
    const clip = seeMoment(seeMoment(newClip(), { kind: 'boss', name: 'Kraken' }, C), { kind: 'kill' }, C);
    expect(clip.top).toEqual({ kind: 'boss', name: 'Kraken' });
    expect(clip.score).toBe(C.points.boss + C.points.kill);
  });

  it('counts foes that fall together for more than foes that fall one by one', () => {
    const together = seeMoment(seeMoment(newClip(), { kind: 'kill' }, C), { kind: 'kill' }, C);
    const apart = seeMoment(tickClip(seeMoment(newClip(), { kind: 'kill' }, C), C.chainSec + 1), { kind: 'kill' }, C);
    expect(together.score).toBeGreaterThan(apart.score);
  });

  it('prefers the later of two equal clips, and never one where nothing happened', () => {
    expect(isBetterClip(newClip(), null)).toBe(false);
    const good = seeMoment(newClip(), { kind: 'duo' }, C);
    expect(isBetterClip(good, null)).toBe(true);
    expect(isBetterClip(good, good.score)).toBe(true);
    expect(isBetterClip(good, good.score + 1)).toBe(false);
  });

  it('asks for a video every phone can open before any other', () => {
    expect(bestMime(C.types, () => true)).toContain('mp4');
    expect(bestMime(C.types, (type) => type.includes('webm'))).toContain('webm');
    expect(bestMime(C.types, () => false)).toBeNull();
  });

  it('is on unless switched off', () => {
    expect(migrateSaveState({ schemaVersion: 2 }).settings.clips).toBe(true);
    expect(migrateSaveState({ schemaVersion: 2, settings: { clips: false } }).settings.clips).toBe(false);
  });
});
