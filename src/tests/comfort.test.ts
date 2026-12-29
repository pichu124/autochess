import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { COMFORT_CONFIG } from '../data';
import { EventBus } from '../game/EventBus';
import { look, setLook } from '../game/look';
import { bindGameEvents, useGameStore } from '../ui/store/useGameStore';

const blue = (hex: string) => parseInt(hex.slice(5, 7), 16);
const light = (hex: string) =>
  [0.2126, 0.7152, 0.0722].reduce((sum, share, i) => sum + share * (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2, 0);

describe('comfort settings', () => {
  it('are off until asked for, and are kept', () => {
    const fresh = migrateSaveState({}, 0).settings;
    expect(fresh).toMatchObject({ large: false, clear: false, calm: false, lefty: false });
    const save = createDefaultSaveState();
    save.settings = { ...save.settings, large: true, clear: true, calm: true, lefty: true };
    expect(migrateSaveState(JSON.parse(JSON.stringify(save))).settings).toEqual(save.settings);
  });

  it('tells friend from foe without red against green', () => {
    // Blue against yellow is seen by nearly everyone, and the brightness differs too.
    const { unit, commander, enemy, boss, danger } = COMFORT_CONFIG.colors.clear;
    for (const friend of [unit, commander]) for (const foe of [enemy, boss, danger]) expect(blue(friend) - blue(foe)).toBeGreaterThan(120);
    expect(light(enemy) / light(unit)).toBeGreaterThan(1.5);
  });

  it('changes what the game draws with', () => {
    const { settings } = createDefaultSaveState();
    setLook({ ...settings, clear: true, calm: true });
    expect(look().colors.enemy).toBe(parseInt(COMFORT_CONFIG.colors.clear.enemy.slice(1), 16));
    expect(look().calm).toBe(true);
    setLook(settings);
    expect(look().colors.enemy).toBe(parseInt(COMFORT_CONFIG.colors.normal.enemy.slice(1), 16));
    expect(look().calm).toBe(false);
  });
});

describe('the settings panel', () => {
  let off = () => {};
  beforeEach(() => {
    useGameStore.setState({ saveState: createDefaultSaveState(), settingsOpen: false, hubTab: null, story: null, idlePreview: null, resumeOffer: null });
    off = bindGameEvents();
  });
  afterEach(() => off());

  it('stops the game while it is open, and closes with Back', () => {
    let paused = false;
    const mute = EventBus.on('game:pauseChanged', (event) => (paused = event.paused));
    useGameStore.getState().setSettingsOpen(true);
    expect(paused).toBe(true);
    expect(useGameStore.getState().handleBack()).toBe(true);
    expect(useGameStore.getState().settingsOpen).toBe(false);
    expect(paused).toBe(false);
    mute();
  });
});
