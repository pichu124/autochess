import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addPathPoints, choosePath, openSteps, pathOf } from '../core/paths';
import { NO_RUN_EFFECTS } from '../core/runEffects';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { twistSkill, twistsFor } from '../core/skillTwists';
import { COMMANDERS, PATH_CONFIG, PROGRESSION_CONFIG, SKILL_MAP, vi } from '../data';
import { EventBus } from '../game/EventBus';
import { bindGameEvents, useGameStore } from '../ui/store/useGameStore';

const meteor = SKILL_MAP['meteor_strike']!;

describe('twisting a skill', () => {
  it('changes the numbers and collects what comes on top', () => {
    const twisted = twistSkill(meteor, [
      { powerPct: -50, cooldownPct: -20, echo: { times: 2, powerPct: 100, delaySec: 0.3 } },
      { radiusPct: 50, count: 1, after: [{ kind: 'burn', at: 'target', pct: 20, radius: 80, sec: 4 }] },
    ]);
    expect(twisted.powerValue).toBeCloseTo(meteor.powerValue / 2);
    expect(twisted.cooldownSec).toBeCloseTo(meteor.cooldownSec * 0.8);
    expect(twisted.radius).toBeCloseTo(meteor.radius * 1.5);
    expect(twisted.echoes).toEqual([{ times: 2, powerPct: 100, delaySec: 0.3 }]);
    expect(twisted.after).toHaveLength(1);
    expect(meteor.echoes).toBeUndefined();
    expect(twistSkill(meteor, [])).toBe(meteor);
  });

  it('never makes a skill free or powerless', () => {
    const twisted = twistSkill(meteor, [{ cooldownPct: -500, powerPct: -500 }]);
    expect(twisted.cooldownSec).toBeGreaterThan(1);
    expect(twisted.powerValue).toBeGreaterThan(0);
  });

  it('has a card for every skill of every Commander, and each can be had once', () => {
    const cards = PROGRESSION_CONFIG.draftUpgrades.filter(({ kind }) => kind === 'skill_twist');
    for (const { skills } of COMMANDERS) for (const id of skills) expect(cards.filter(({ skillId }) => skillId === id), id).toHaveLength(1);
    for (const card of cards) {
      expect(card.twist, card.id).toBeDefined();
      expect(card.maxPicks).toBe(1);
      expect(twistsFor(card.skillId!, { [card.id]: 1 }, PROGRESSION_CONFIG.draftUpgrades, [])).toEqual([card.twist]);
      expect(twistsFor(card.skillId!, {}, PROGRESSION_CONFIG.draftUpgrades, [])).toEqual([]);
      expect(vi).toHaveProperty([card.nameKey]);
      expect(vi).toHaveProperty([card.descriptionKey]);
    }
  });
});

describe('the paths of the Commanders', () => {
  it('gives each two ways with as many steps as there are thresholds', () => {
    expect(Object.keys(PATH_CONFIG.commanders).sort()).toEqual(COMMANDERS.map(({ id }) => id).sort());
    const known = Object.keys(NO_RUN_EFFECTS);
    for (const { id, skills } of COMMANDERS) {
      const paths = PATH_CONFIG.commanders[id]!;
      expect(paths).toHaveLength(2);
      for (const path of paths) {
        expect(vi).toHaveProperty([`path.${path.id}.name`]);
        expect(vi).toHaveProperty([`path.${path.id}.desc`]);
        expect(path.steps).toHaveLength(PATH_CONFIG.points.length);
        path.steps.forEach((step, i) => {
          expect(vi, path.id).toHaveProperty([`path.${path.id}.${i + 1}`]);
          for (const skillId of Object.keys(step.twists ?? {})) expect(skills).toContain(skillId);
          for (const effect of Object.keys(step.effects ?? {})) expect(known).toContain(effect);
          expect(Object.keys(step).length).toBeGreaterThan(0);
        });
      }
    }
  });

  it('opens step by step, and either way can be walked at any time', () => {
    const [first, second] = PATH_CONFIG.commanders['knight']!;
    let save = createDefaultSaveState();
    expect(pathOf(save, 'knight', PATH_CONFIG)?.id).toBe(first!.id);
    expect(openSteps(save, 'knight', PATH_CONFIG)).toEqual([]);
    save = addPathPoints(save, 'knight', PATH_CONFIG.points[0]!, PATH_CONFIG).saveState;
    expect(openSteps(save, 'knight', PATH_CONFIG)).toEqual(first!.steps.slice(0, 1));
    const { opened, saveState } = addPathPoints(save, 'knight', PATH_CONFIG.points[1]! - PATH_CONFIG.points[0]!, PATH_CONFIG);
    expect(opened).toBe(2);
    save = choosePath(saveState, 'knight', second!.id, PATH_CONFIG);
    expect(openSteps(save, 'knight', PATH_CONFIG)).toEqual(second!.steps.slice(0, 2));
    expect(openSteps(save, 'frost', PATH_CONFIG)).toEqual([]);
    expect(choosePath(save, 'knight', 'nonsense', PATH_CONFIG)).toBe(save);
    const back = migrateSaveState(JSON.parse(JSON.stringify(save)));
    expect([back.pathPoints, back.paths]).toEqual([save.pathPoints, save.paths]);
  });
});

describe('the paths in the game', () => {
  let off = () => {};
  beforeEach(() => {
    useGameStore.setState({ saveState: createDefaultSaveState(), toasts: [] });
    off = bindGameEvents();
  });
  afterEach(() => off());

  it('lets the Commander learn from fights they win', () => {
    useGameStore.setState({ runState: { commanderId: 'frost', roster: [] } as never });
    EventBus.emit('combat:ended', { victory: true, isBoss: false, campId: 'x', fallen: 0, squadSize: 3 });
    EventBus.emit('combat:ended', { victory: false, isBoss: true, campId: 'x', fallen: 3, squadSize: 3 });
    expect(useGameStore.getState().saveState.pathPoints).toEqual({ frost: PATH_CONFIG.campPoints });
  });
});
