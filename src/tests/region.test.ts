import { describe, expect, it } from 'vitest';
import { regionPay, wayTo, acceptQuest, closedWalls, finishQuest, goalOf, newRegion, nextGoal, openFinds, questStatus, stepAround, takeFind, talkAbout } from '../core/region';
import { migrateSaveState } from '../core/saveManager';
import { RunStorage, REGION_STORAGE_KEY } from '../core/runSave';
import { EVENTS_REGION_KEYS, ENEMY_MAP, REGION, REGION_STAGE, RUN_CONTENT, STAGES, STAGE_MAP, WAVES_CONFIG, t } from '../data';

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

  it('point at the nearest thing to do, and at new quests only when nothing else is left', () => {
    let region = acceptQuest(acceptQuest(newRegion(), quest('road')), quest('herbs'));
    const [west] = REGION_STAGE.camps;
    expect(nextGoal(REGION, REGION_STAGE, region, [], west)).toMatchObject({ questId: 'road' });
    const herb = REGION.finds.find(({ id }) => id === 'herb_2')!;
    expect(nextGoal(REGION, REGION_STAGE, region, [], herb)).toMatchObject({ questId: 'herbs', x: herb.x, y: herb.y });
    for (const id of quest('herbs').goal.finds!) region = takeFind(region, id);
    expect(nextGoal(REGION, REGION_STAGE, region, [], west)).toMatchObject({ questId: 'road' });
    expect(nextGoal(REGION, REGION_STAGE, region, [], REGION.villagers.find(({ id }) => id === 'herbalist')!)).toMatchObject({ questId: 'herbs', status: 'ready' });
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

describe('the map of the valley', () => {
  const spots = [...REGION_STAGE.camps, ...REGION_STAGE.chests, ...REGION_STAGE.shrines, ...REGION.finds, ...REGION.villagers, ...REGION.warps, REGION_STAGE.boss, REGION_STAGE.spawnPoint];

  it('has nothing inside a wall or outside the map', () => {
    for (const { x, y } of spots) {
      expect(x > 40 && x < REGION_STAGE.mapWidth - 40 && y > 40 && y < REGION_STAGE.mapHeight - 40, `${x},${y}`).toBe(true);
      expect(REGION.walls.some((w) => x > w.x && x < w.x + w.w && y > w.y && y < w.y + w.h), `${x},${y}`).toBe(false);
    }
  });

  it('keeps fights out of the village and away from each other', () => {
    const fights = [...REGION_STAGE.camps, REGION_STAGE.boss];
    fights.forEach((a, i) => {
      expect(Math.hypot(a.x - REGION.home.x, a.y - REGION.home.y)).toBeGreaterThan(a.aggroRadius + REGION.home.radius);
      for (const b of fights.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} ${b.id}`).toBeGreaterThan(a.aggroRadius + b.aggroRadius);
    });
  });

  it('is known to the game, but not one of the stages in the list', () => {
    expect(STAGE_MAP[REGION_STAGE.id]).toBe(REGION_STAGE);
    expect(STAGES).not.toContain(REGION_STAGE);
    expect(WAVES_CONFIG.stages[REGION_STAGE.id]).toBeDefined();
    for (const { archetypeId } of REGION_STAGE.camps.flatMap(({ enemies }) => enemies)) expect(ENEMY_MAP[archetypeId]).toBeDefined();
  });

  it('has words for everybody and everything', () => {
    for (const key of EVENTS_REGION_KEYS) expect(t(key), key).not.toBe(key);
  });
});

describe('the way back', () => {
  it('is a switch that old saves have too', () => {
    expect(migrateSaveState({}).settings.rpg).toBe(true);
    expect(migrateSaveState({ settings: { rpg: false } }).settings.rpg).toBe(false);
    expect(migrateSaveState({}).regionWins).toBe(0);
  });

  it('keeps the valley apart from other runs', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
    new RunStorage(storage, REGION_STORAGE_KEY).save({ version: 1 } as never);
    expect(new RunStorage(storage).load(RUN_CONTENT)).toBeNull();
    expect([...data.keys()]).toEqual([REGION_STORAGE_KEY]);
  });
});
