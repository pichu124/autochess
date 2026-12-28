import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { knownScenes, lineOf, markSeen, sceneFor } from '../core/story';
import type { SaveState } from '../core/types';
import { COMMANDERS, ENEMY_MAP, STAGES, STAGE_MAP, STORY, t, vi } from '../data';
import { bakedUrl } from '../game/art/baked';
import { EventBus } from '../game/EventBus';
import { type RunEndedSummary, bindGameEvents, useGameStore } from '../ui/store/useGameStore';

const hasText = (key: string) => key in vi;

describe('story data', () => {
  it('opens and closes every stage', () => {
    expect(STORY.map(({ id }) => id)).toEqual(STAGES.flatMap(({ id }) => [`${id}_start`, `${id}_end`]));
    for (const { stageId } of STORY) expect(STAGE_MAP[stageId]).toBeDefined();
  });

  it('has a picture, a known speaker and words for every panel, whoever leads', () => {
    for (const scene of STORY) {
      expect(scene.panels.length, scene.id).toBeGreaterThanOrEqual(2);
      for (const [i, { picture, speaker }] of scene.panels.entries()) {
        expect(bakedUrl(picture), picture).toBeTruthy();
        expect(speaker === 'narrator' || speaker === 'commander' || ENEMY_MAP[speaker]?.role === 'boss', speaker).toBe(true);
        for (const { id } of COMMANDERS) expect(vi).toHaveProperty([lineOf(scene, i, id, hasText)]);
      }
    }
  });

  it('gives each Commander words of their own', () => {
    for (const scene of STORY) {
      const own = scene.panels.flatMap(({ speaker }, i) => (speaker === 'commander' ? [i] : []));
      expect(own.length, scene.id).toBeGreaterThan(0);
      for (const i of own) expect(new Set(COMMANDERS.map(({ id }) => t(lineOf(scene, i, id, hasText)))).size, scene.id).toBe(COMMANDERS.length);
    }
  });
});

describe('what has been seen', () => {
  it('is told once', () => {
    expect(sceneFor(STORY, 'stage_2', 'start', [])!.id).toBe('stage_2_start');
    expect(sceneFor(STORY, 'stage_2', 'start', ['stage_2_start'])).toBeNull();
    expect(sceneFor(STORY, 'tower', 'start', [])).toBeNull();
    const save = markSeen(markSeen(createDefaultSaveState(), 'stage_1_start'), 'stage_1_start');
    expect(save.storySeen).toEqual(['stage_1_start']);
    expect(migrateSaveState(JSON.parse(JSON.stringify(save))).storySeen).toEqual(['stage_1_start']);
  });

  it('counts what older players have been through', () => {
    const { storySeen: _none, ...old } = { ...createDefaultSaveState(), highestStageCleared: 2 };
    expect(migrateSaveState(old).storySeen).toEqual(knownScenes(2));
    expect(knownScenes(2)).toEqual(['stage_1_start', 'stage_1_end', 'stage_2_start', 'stage_2_end']);
  });
});

describe('the story in the game', () => {
  const store = () => useGameStore.getState();
  const seed = (overrides: Partial<SaveState> = {}) =>
    useGameStore.setState({ saveState: { ...createDefaultSaveState(), ...overrides }, story: null, hubTab: null, idlePreview: null, resumeOffer: null, runEnded: null });
  const ready = (isCampaign = true) => EventBus.emit('game:ready', { stageId: 'stage_1', tier: 0, seed: 1, isCampaign });
  const ended = (more: Partial<RunEndedSummary> = {}) =>
    EventBus.emit('run:ended', { victory: true, stageId: 'stage_1', tier: 0, ...more } as RunEndedSummary);
  let off = () => {};
  beforeEach(() => {
    seed();
    off = bindGameEvents();
  });
  afterEach(() => off());

  it('stops the game, goes on panel by panel, and is remembered at the end', () => {
    let paused = false;
    const mute = EventBus.on('game:pauseChanged', (event) => (paused = event.paused));
    ready();
    expect(store().story).toEqual({ sceneId: 'stage_1_start', panel: 0 });
    expect(paused).toBe(true);
    for (let i = 1; i < STORY[0]!.panels.length; i += 1) {
      store().nextPanel();
      expect(store().story!.panel).toBe(i);
      expect(store().saveState.storySeen).toEqual([]);
    }
    store().nextPanel();
    expect(store().story).toBeNull();
    expect(paused).toBe(false);
    expect(store().saveState.storySeen).toEqual(['stage_1_start']);
    ready();
    expect(store().story).toBeNull();
    mute();
  });

  it('can be skipped, also with the Back button', () => {
    ready();
    store().skipStory();
    expect(store().story).toBeNull();
    expect(store().saveState.storySeen).toEqual(['stage_1_start']);
    store().tellStory('stage_1_start');
    expect(store().handleBack()).toBe(true);
    expect(store().story).toBeNull();
  });

  it('is only told on the way through the stages', () => {
    ready(false);
    expect(store().story).toBeNull();
    ended({ victory: false });
    ended({ challenge: { dayKey: '', score: 1 } as never });
    expect(store().story).toBeNull();
    ended();
    expect(store().story?.sceneId).toBe('stage_1_end');
  });
});
