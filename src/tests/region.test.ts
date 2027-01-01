import { describe, expect, it } from 'vitest';
import { arriveInRegion, currentRegion, isCarriedFree, isRegionOpen, joinedIn, nextRegion, winRegion, regionPay, wayTo, acceptQuest, closedWalls, finishQuest, goalOf, newRegion, nextGoal, openFinds, questStatus, stepAround, takeFind, talkAbout } from '../core/region';
import { migrateSaveState } from '../core/saveManager';
import { RunStorage, REGION_STORAGE_KEY, regionSlot } from '../core/runSave';
import type { JourneyCarry, RunState } from '../core/types';
import { REGION_MAP, REGIONS, RUN_CONTENT } from '../data';

const REGION = REGION_MAP['region_1']!;
const REGION_STAGE = REGION.stage;

const at = (id: string) => REGION.warps.find((one) => one.id === id)!;
const quest = (id: string) => REGION.quests.find((one) => one.id === id)!;

describe('quests of the valley', () => {
  it('are offered, taken, fulfilled and rewarded once', () => {
    let region = newRegion();
    const road = quest('road');
    expect(questStatus(road, region, [])).toBe('offer');
    region = acceptQuest(region, road);
    expect(questStatus(road, region, [])).toBe('active');
    expect(questStatus(road, region, road.goal.camps!)).toBe('ready');
    expect(goalOf(road, region, road.goal.camps!.slice(0, 1))).toEqual({ have: 1, need: road.goal.camps!.length });
    region = finishQuest(region, road);
    expect(questStatus(road, region, road.goal.camps!)).toBe('done');
  });

  it('wait for the ones before them', () => {
    const later = REGION.quests.find(({ after }) => after?.length)!;
    let region = newRegion();
    expect(questStatus(later, region, [])).toBe('hidden');
    for (const id of later.after!) region = finishQuest(region, quest(id));
    expect(questStatus(later, region, [])).toBe('offer');
  });

  it('count what was found before anyone asked for it', () => {
    let region = takeFind(newRegion(), 'hammer');
    region = takeFind(region, 'hammer');
    expect(region.finds).toEqual(['hammer']);
    expect(questStatus(quest('hammer'), acceptQuest(region, quest('hammer')), quest('hammer').goal.camps!)).toBe('ready');
    expect(openFinds(REGION, region).map(({ id }) => id)).not.toContain('hammer');
  });

  it('remember what was chosen', () => {
    const herbs = REGION.quests.find(({ choices }) => choices)!;
    expect(finishQuest(newRegion(), herbs, herbs.choices![1]!.id).choices).toEqual({ [herbs.id]: herbs.choices![1]!.id });
  });

  it('let a villager speak of what is ready first, then of what is new', () => {
    const road = quest('road');
    expect(talkAbout(REGION, road.giver, newRegion(), [])?.id).toBe('road');
    expect(talkAbout(REGION, 'nobody', newRegion(), [])).toBeNull();
  });

  it('point at the first quest that was begun, and at new ones in their order only when nothing else is left', () => {
    let region = acceptQuest(acceptQuest(newRegion(), quest('road')), quest('herbs'));
    const [west] = REGION_STAGE.camps;
    expect(nextGoal(REGION, REGION_STAGE, region, [], west)).toMatchObject({ questId: 'road' });
    const herb = REGION.finds.find(({ id }) => id === 'herb_2')!;
    // The easy camps beside the village come before the mushrooms, also from where the mushrooms grow.
    expect(nextGoal(REGION, REGION_STAGE, region, [], herb)).toMatchObject({ questId: 'road' });
    expect(nextGoal(REGION, REGION_STAGE, acceptQuest(newRegion(), quest('herbs')), [], herb)).toMatchObject({ questId: 'herbs', x: herb.x, y: herb.y });
    expect(nextGoal(REGION, REGION_STAGE, newRegion(), [], REGION.villagers.find(({ id }) => id === 'herbalist')!)).toMatchObject({ questId: 'road', status: 'offer' });
    for (const id of quest('herbs').goal.finds!) region = takeFind(region, id);
    expect(nextGoal(REGION, REGION_STAGE, region, [], west)).toMatchObject({ questId: 'road' });
    expect(nextGoal(REGION, REGION_STAGE, region, [], REGION.villagers.find(({ id }) => id === 'herbalist')!)).toMatchObject({ questId: 'road' });
    expect(nextGoal(REGION, REGION_STAGE, region, quest('road').goal.camps!)).toMatchObject({ questId: 'road', status: 'ready' });
  });

  it('always point somewhere until the valley is free', () => {
    let region = newRegion();
    let cleared: string[] = [];
    for (let i = 0; i < 40; i += 1) {
      const goal = nextGoal(REGION, REGION_STAGE, region, cleared);
      expect(goal).not.toBeNull();
      const open = REGION.quests.find((one) => questStatus(one, region, cleared) === 'offer');
      const ready = REGION.quests.find((one) => questStatus(one, region, cleared) === 'ready');
      if (ready) region = finishQuest(region, ready);
      else if (open) region = acceptQuest(region, open);
      else {
        const active = REGION.quests.find((one) => questStatus(one, region, cleared) === 'active');
        if (!active || active.goal.boss) break;
        cleared = [...cleared, ...(active.goal.camps ?? [])];
        for (const id of active.goal.finds ?? []) region = takeFind(region, id);
      }
    }
    expect(REGION.quests.filter((one) => questStatus(one, region, cleared) !== 'done').map(({ goal }) => goal.boss)).toEqual([true]);
  });
});

describe('walls of the valley', () => {
  const wall = { id: 'w', x: 100, y: 100, w: 200, h: 50 };

  it('stop the Commander, who slides along them', () => {
    expect(stepAround({ x: 150, y: 80 }, { x: 160, y: 95 }, [wall], 10)).toEqual({ x: 160, y: 80 });
    expect(stepAround({ x: 150, y: 80 }, { x: 160, y: 85 }, [wall], 10)).toEqual({ x: 160, y: 85 });
  });

  it('let somebody who already stands in one walk out', () => {
    expect(stepAround({ x: 150, y: 120 }, { x: 150, y: 128 }, [wall], 10)).toEqual({ x: 150, y: 128 });
  });

  it('open with a quest or a find', () => {
    const gate = REGION.walls.find(({ opensWith }) => opensWith?.quest)!;
    expect(closedWalls(REGION, newRegion())).toContain(gate);
    expect(closedWalls(REGION, finishQuest(newRegion(), quest(gate.opensWith!.quest!)))).not.toContain(gate);
  });
});

describe('the way to a goal', () => {
  const village = REGION.home;
  const inCave = REGION.finds.find(({ id }) => id === 'hammer')!;
  const north = REGION_STAGE.boss;

  it('goes through the mouth of the cave, in and out', () => {
    expect(wayTo(REGION, newRegion(), village, inCave)).toMatchObject({ id: 'cave_in' });
    expect(wayTo(REGION, newRegion(), inCave, village)).toMatchObject({ id: 'cave_out' });
    expect(wayTo(REGION, newRegion(), at('cave_in').to, inCave)).toBe(inCave);
  });

  it('goes through the nearest open gate to the other half of the map', () => {
    const open = finishQuest(newRegion(), quest('hammer'));
    expect(wayTo(REGION, open, village, north)).toEqual({ x: 1200, y: 1190 });
    expect(wayTo(REGION, takeFind(open, 'lever'), { x: 2200, y: 1500 }, { x: 2200, y: 900 }).x).toBe(2185);
    expect(wayTo(REGION, open, north, REGION_STAGE.camps[7]!)).toBe(REGION_STAGE.camps[7]);
  });
});

describe('what freeing the valley pays', () => {
  it('is less the second time', () => {
    expect(regionPay(0, REGION)).toEqual({ gold: REGION.winGold, exp: REGION.winExp });
    expect(regionPay(1, REGION).gold).toBe(Math.round((REGION.winGold * REGION.againPct) / 100));
  });
});

describe('one region after the other', () => {
  const none = { at: null, wins: {}, carry: {} };
  const squad = { gold: 40, runLevel: 6, maxSquadSlots: 5, roster: [{ instanceId: 'a' }] } as unknown as JourneyCarry;
  const second = { ...REGION, after: 'region_1', bare: { gold: 150, slots: 2 }, stage: { ...REGION_STAGE, id: 'second' } };
  const both = [REGION, second];

  it('opens the next one once this one is free', () => {
    expect(isRegionOpen(REGION, none)).toBe(true);
    expect(isRegionOpen(second, none)).toBe(false);
    const won = winRegion(none, 'region_1', squad, both);
    expect(isRegionOpen(second, won)).toBe(true);
    expect(currentRegion(both, none)).toBe(REGION);
    expect(currentRegion(both, won)).toBe(second);
    expect(nextRegion(both, 'second')).toBeNull();
  });

  it('lets the squad go on to the next one, and only there', () => {
    const won = winRegion(none, 'region_1', squad, both);
    // Opened again after closing the game, it goes on in the next one.
    expect(won).toEqual({ at: 'second', wins: { region_1: 1 }, carry: { second: squad } });
    expect(winRegion(won, 'second', squad, both).carry).toEqual({ second: squad });
    const fresh = { gold: 10, runLevel: 1, maxSquadSlots: 3, roster: [] } as unknown as RunState;
    expect(arriveInRegion(fresh, second, won)).toMatchObject({ gold: 40, runLevel: 6, maxSquadSlots: 5 });
    expect(arriveInRegion(fresh, second, none)).toMatchObject({ gold: 160, runLevel: 1, maxSquadSlots: 5 });
    expect(arriveInRegion(fresh, REGION, none)).toEqual(fresh);
  });

  it('never lets a weaker squad take the place of the one that waits', () => {
    const carryOf = (runLevel: number, star: number) => ({ ...squad, runLevel, roster: [{ instanceId: 'a', star, deployed: true }] }) as unknown as JourneyCarry;
    const won = winRegion(none, 'region_1', carryOf(9, 3), both);
    expect(winRegion(won, 'region_1', carryOf(1, 1), both).carry).toEqual(won.carry);
    expect(winRegion(won, 'region_1', carryOf(10, 3), both).carry['second']).toMatchObject({ runLevel: 10 });
    expect(winRegion(won, 'region_1', carryOf(1, 1), both).wins).toEqual({ region_1: 2 });
  });

  it('brings a purse that still makes the shop matter, and keeps what was eaten before', () => {
    const rich = { at: null, wins: {}, carry: { second: { ...squad, gold: 9000, squadBuffs: { hpPct: 5 } } as unknown as JourneyCarry } };
    const fresh = { gold: 25, runLevel: 1, maxSquadSlots: 3, roster: [], squadBuffs: {} } as unknown as RunState;
    const capped = { ...second, purse: 120 };
    expect(arriveInRegion(fresh, capped, rich).gold).toBe(120);
    expect(arriveInRegion(fresh, capped, rich, { gold: 15, squad: { hpPct: 10 } })).toMatchObject({ gold: 135, squadBuffs: { hpPct: 15 } });
    expect(arriveInRegion(fresh, capped, none, { gold: 15, squad: { hpPct: 10 } }).gold).toBe(175);
  });

  it('knows who is carried home for free and who came along', () => {
    expect(isCarriedFree(REGION, newRegion())).toBe(false);
    expect(isCarriedFree(REGION, finishQuest(newRegion(), quest('herbs'), 'village'))).toBe(true);
    expect(isCarriedFree(REGION, finishQuest(newRegion(), quest('herbs'), 'squad'))).toBe(false);
    expect(joinedIn(REGION, newRegion())).toEqual([]);
    expect(joinedIn(REGION, finishQuest(newRegion(), quest('child')))).toEqual(['la']);
  });

  it('gives every region a slot, and the first one the old slot', () => {
    expect(new Set(REGIONS.map(({ stage }) => regionSlot(stage.id))).size).toBe(REGIONS.length);
    expect(regionSlot('region_1')).toBe(REGION_STORAGE_KEY);
  });
});

describe('the way back', () => {
  it('is a switch that old saves have too', () => {
    expect(migrateSaveState({}).settings.rpg).toBe(true);
    expect(migrateSaveState({ settings: { rpg: false } }).settings.rpg).toBe(false);
  });

  it('keeps what saves of the first version knew', () => {
    expect(migrateSaveState({}).regions).toEqual({ at: null, wins: {}, carry: {} });
    expect(migrateSaveState({ regionWins: 2, inRegion: true }).regions).toEqual({ at: 'region_1', wins: { region_1: 2 }, carry: {} });
    const saved = migrateSaveState({ regions: { at: 'region_2', wins: { region_1: 1 }, carry: { region_2: { roster: 'broken' } } } });
    expect(saved.regions).toEqual({ at: 'region_2', wins: { region_1: 1 }, carry: {} });
  });

  it('keeps the valley apart from other runs', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    new RunStorage(storage, REGION_STORAGE_KEY).save({ version: 1 } as never);
    expect(new RunStorage(storage).load(RUN_CONTENT)).toBeNull();
    expect([...data.keys()]).toEqual([REGION_STORAGE_KEY]);
  });
});
