import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextBuzz } from '../core/buzz';
import { reminderAt } from '../core/reminder';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { FEEL_CONFIG, IDLE_CONFIG, REMINDER_CONFIG } from '../data';
import { EventBus } from '../game/EventBus';
import { bindBuzz } from '../ui/buzz';
import { useGameStore } from '../ui/store/useGameStore';

const hour = 3_600_000;
const local = (day: number, h: number) => new Date(2026, 4, day, h).getTime();

describe('the phone buzzes', () => {
  it('lets a stronger buzz cut in, but not a weaker one', () => {
    const light = nextBuzz(null, 'merge', 1000, FEEL_CONFIG.buzz)!;
    expect(light.pattern).toEqual(FEEL_CONFIG.buzz.merge.pattern);
    const strong = nextBuzz(light, 'boss', 1010, FEEL_CONFIG.buzz)!;
    expect(strong).not.toBeNull();
    expect(nextBuzz(strong, 'merge', 1020, FEEL_CONFIG.buzz)).toBeNull();
    expect(nextBuzz(strong, 'merge', strong.until + 1, FEEL_CONFIG.buzz)).not.toBeNull();
  });

  describe('in the game', () => {
    const vibrate = vi.fn();
    let off = () => {};
    beforeEach(() => {
      vibrate.mockClear();
      vi.stubGlobal('navigator', { vibrate });
      useGameStore.setState({ saveState: createDefaultSaveState() });
      off = bindBuzz(() => 0);
    });
    afterEach(() => {
      off();
      vi.unstubAllGlobals();
    });

    it('for a countered blow, unless it is switched off', () => {
      EventBus.emit('moment:seen', { kind: 'parry' });
      expect(vibrate).toHaveBeenCalledWith(FEEL_CONFIG.buzz.parry.pattern);
      vibrate.mockClear();
      const saveState = createDefaultSaveState();
      useGameStore.setState({ saveState: { ...saveState, settings: { ...saveState.settings, buzz: false } } });
      EventBus.emit('fx:shake', { strength: 'heavy' });
      expect(vibrate).not.toHaveBeenCalled();
    });
  });
});

describe('one reminder when the store is full', () => {
  it('comes when the last gem fits in', () => {
    const left = local(5, 0);
    expect(reminderAt(left, left, IDLE_CONFIG, REMINDER_CONFIG)).toBe(left + IDLE_CONFIG.maxHours * hour);
  });

  it('never rings at night but waits for the morning', () => {
    const left = local(5, 15);
    const at = new Date(reminderAt(left, left, IDLE_CONFIG, REMINDER_CONFIG)!);
    expect([at.getDate(), at.getHours()]).toEqual([6, REMINDER_CONFIG.morningHour]);
    const early = local(5, 11);
    const late = new Date(reminderAt(early, early, IDLE_CONFIG, REMINDER_CONFIG)!);
    expect([late.getDate(), late.getHours()]).toEqual([6, REMINDER_CONFIG.morningHour]);
  });

  it('does not come for a store that is full already', () => {
    expect(reminderAt(local(5, 0), local(6, 0), IDLE_CONFIG, REMINDER_CONFIG)).toBeNull();
  });
});

describe('the new switches', () => {
  it('keeps the phone quiet for whoever had switched the shaking off, and never reminds unasked', () => {
    expect(migrateSaveState({ schemaVersion: 2 }).settings).toMatchObject({ buzz: true, remind: false });
    expect(migrateSaveState({ schemaVersion: 2, settings: { shake: false } }).settings.buzz).toBe(false);
    expect(migrateSaveState({ schemaVersion: 2, settings: { shake: false, buzz: true, remind: true } }).settings).toMatchObject({ buzz: true, remind: true });
  });
});
