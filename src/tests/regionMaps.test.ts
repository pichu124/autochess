import { describe, expect, it } from 'vitest';
import { acceptQuest, closedWalls, finishQuest, newRegion, nextGoal, questStatus, takeFind, wayTo } from '../core/region';
import type { RegionProgress } from '../core/types';
import { ENEMY_MAP, REGIONS, REGION_MAP, WAVES_CONFIG, t } from '../data';

const LAST = REGIONS.length;

describe.each(REGIONS.map((region) => [region.stage.id, region] as const))('the map of %s', (id, region) => {
  const { stage, walls, warps, finds, villagers, quests, home, rooms } = region;
  const fights = [...stage.camps, stage.boss];
  const spots = [...fights, ...stage.chests, ...stage.shrines, ...finds, ...villagers, ...warps, ...warps.map(({ to }) => to), stage.spawnPoint];
  const inside = ({ x, y }: { x: number; y: number }, box: { x: number; y: number; w: number; h: number }, room = 0) => x > box.x - room && x < box.x + box.w + room && y > box.y - room && y < box.y + box.h + room;

  it('has nothing inside a wall or outside the map', () => {
    for (const spot of spots) {
      const { x, y } = spot;
      expect(x > 40 && x < stage.mapWidth - 40 && y > 40 && y < stage.mapHeight - 40, `${x},${y}`).toBe(true);
      expect(walls.filter((wall) => inside(spot, wall, region.body)).map((wall) => wall.id), `${x},${y}`).toEqual([]);
    }
  });

  it('keeps fights out of the village and away from each other', () => {
    fights.forEach((a, i) => {
      expect(Math.hypot(a.x - home.x, a.y - home.y), a.id).toBeGreaterThan(a.aggroRadius + home.radius);
      for (const b of fights.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} ${b.id}`).toBeGreaterThan(a.aggroRadius + b.aggroRadius);
    });
  });

  it('lets nobody step out of a warp into a fight', () => {
    for (const { id: warpId, to } of warps) for (const camp of fights) expect(Math.hypot(to.x - camp.x, to.y - camp.y), `${warpId} ${camp.id}`).toBeGreaterThan(camp.aggroRadius);
  });

  it('closes the land from side to side until a gate opens', () => {
    const y = stage.north!.untilY;
    for (let x = 1; x < stage.mapWidth; x += 7) expect(walls.some((wall) => inside({ x, y }, wall, 1)), `${x}`).toBe(true);
    for (const { x, w, y: top, h } of rooms) {
      for (let at = x + 1; at < x + w; at += 7) for (const edge of [top, top + h]) if (edge > 0 && edge < stage.mapHeight) expect(walls.some((wall) => inside({ x: at, y: edge }, wall, 1)), `${at},${edge}`).toBe(true);
      for (let at = top + 1; at < top + h; at += 7) for (const edge of [x, x + w]) if (edge > 0 && edge < stage.mapWidth) expect(walls.some((wall) => inside({ x: edge, y: at }, wall, 1)), `${edge},${at}`).toBe(true);
    }
  });

  it('has gates, caves and quests that lead somewhere', () => {
    for (const { opensWith } of walls) {
      if (opensWith?.quest) expect(quests.map((quest) => quest.id)).toContain(opensWith.quest);
      if (opensWith?.find) expect(finds.map((find) => find.id)).toContain(opensWith.find);
    }
    for (const { way, out } of rooms) expect(warps.map((warp) => warp.id)).toEqual(expect.arrayContaining([way, out]));
    for (const { giver, goal, after = [] } of quests) {
      expect(villagers.map((one) => one.id)).toContain(giver);
      expect(stage.camps.map((camp) => camp.id)).toEqual(expect.arrayContaining(goal.camps ?? []));
      expect(finds.map((find) => find.id)).toEqual(expect.arrayContaining(goal.finds ?? []));
      expect(quests.map((quest) => quest.id)).toEqual(expect.arrayContaining(after));
    }
    if (region.after) expect(REGION_MAP[region.after]).toBeDefined();
    expect(quests.filter(({ companion }) => companion)).toHaveLength(1);
  });

  it('can be played to its end by following the arrow, through no closed gate', () => {
    let progress: RegionProgress = newRegion();
    const cleared: string[] = [];
    let at: { x: number; y: number } = stage.spawnPoint;
    for (let i = 0; i < 80; i += 1) {
      const goal = nextGoal(region, stage, progress, cleared, at);
      expect(goal).not.toBeNull();
      const way = wayTo(region, progress, at, goal!);
      const border = stage.north!.untilY;
      const warp = warps.find((one) => one === way);
      if (warp) {
        expect(at.y > border, `${warp.id} from the wrong side`).toBe(warp.y > border);
        at = warp.to;
        continue;
      }
      if (way !== goal) {
        const gate = walls.find((wall) => inside(way, wall))!;
        expect(closedWalls(region, progress)).not.toContain(gate);
        at = { x: way.x, y: at.y > border ? border - 60 : border + 60 };
        continue;
      }
      expect(at.y > border, `${goal!.questId} behind a closed gate`).toBe(goal!.y > border);
      at = way;
      const quest = quests.find((one) => one.id === goal!.questId)!;
      if (goal!.status === 'offer') progress = acceptQuest(progress, quest);
      else if (goal!.status === 'ready') progress = finishQuest(progress, quest);
      else if (quest.goal.boss) break;
      else {
        const camp = stage.camps.find((one) => one.x === way.x && one.y === way.y);
        const find = finds.find((one) => one.x === way.x && one.y === way.y);
        if (camp) cleared.push(camp.id);
        if (find) progress = takeFind(progress, find.id);
      }
    }
    expect(at).toMatchObject({ x: stage.boss.x, y: stage.boss.y });
    const left = quests.filter((quest) => questStatus(quest, progress, cleared) !== 'done');
    expect(left.some(({ goal }) => goal.boss)).toBe(true);
    // From the second region on the arrow leads to the companion before the boss.
    if (region.after) expect(left).toHaveLength(1);
  });

  it('has known foes and later groups for every camp', () => {
    const waves = WAVES_CONFIG.stages[id]!;
    expect(waves.camps).toHaveLength(stage.camps.length);
    const foes = [...stage.camps.flatMap(({ enemies }) => enemies), ...waves.camps.flat(2), ...waves.guards!, stage.boss];
    for (const { archetypeId } of foes) expect(ENEMY_MAP[archetypeId], archetypeId).toBeDefined();
  });

  it('has words for everybody and everything', () => {
    const keys = [
      ...['name', 'hint', 'toast', 'won'].map((part) => `region.${id}.${part}`),
      ...villagers.flatMap((one) => [`region.who.${one.id}`, `region.chat.${one.id}`]),
      ...walls.filter((wall) => wall.art).flatMap((wall) => [`region.gate.${wall.id}`, `region.opened.${wall.id}`]),
      ...finds.map((find) => `region.find.${find.id.replace(/_\d+$/, '')}`),
      ...quests.flatMap(({ id: questId, goal, choices = [] }) => [
        ...['name', 'offer', 'active', 'track', ...(goal.boss ? [] : ['done'])].map((part) => `region.quest.${questId}.${part}`),
        ...choices.flatMap((choice) => [`region.quest.${questId}.${choice.id}`, `region.quest.${questId}.${choice.id}.after`]),
      ]),
    ];
    for (const key of keys) expect(t(key), key).not.toBe(key);
  });
});

describe('all regions', () => {
  it('form one way, and no two share the name of a quest, villager or place', () => {
    expect(REGIONS.map(({ after }) => after)).toEqual([undefined, ...REGIONS.slice(0, LAST - 1).map(({ stage }) => stage.id)]);
    const ids = REGIONS.flatMap(({ stage, quests, villagers }) => [...quests, ...villagers].map(({ id }) => id).filter((id, i, all) => all.indexOf(id) === i).concat(stage.camps.map(({ id }) => id), stage.chests.map(({ id }) => id), stage.shrines.map(({ id }) => id), stage.boss.id));
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });
});
