import { continueRun } from './journey';
import type { JourneyCarry, RegionConfig, RegionFind, RegionProgress, RegionQuest, RegionWall, RegionsSave, RunState, StageDefinition } from './types';

interface Point {
  x: number;
  y: number;
}

export type QuestStatus = 'hidden' | 'offer' | 'active' | 'ready' | 'done';

export const newRegion = (): RegionProgress => ({ quests: {}, finds: [], choices: {} });

/** How much of a quest is done. A boss counts as one thing that is never there yet: beating it ends the run. */
export function goalOf({ goal }: RegionQuest, { finds }: RegionProgress, clearedCampIds: readonly string[]): { have: number; need: number } {
  const { camps = [], finds: wanted = [], boss } = goal;
  return {
    have: camps.filter((id) => clearedCampIds.includes(id)).length + wanted.filter((id) => finds.includes(id)).length,
    need: camps.length + wanted.length + (boss ? 1 : 0),
  };
}

export function questStatus(quest: RegionQuest, region: RegionProgress, clearedCampIds: readonly string[]): QuestStatus {
  const state = region.quests[quest.id];
  if (state === 'done') return 'done';
  if (state === 'active') {
    const { have, need } = goalOf(quest, region, clearedCampIds);
    return have >= need ? 'ready' : 'active';
  }
  return (quest.after ?? []).every((id) => region.quests[id] === 'done') ? 'offer' : 'hidden';
}

const IMPORTANCE: readonly QuestStatus[] = ['ready', 'offer', 'active'];

function mostImportant(quests: readonly RegionQuest[], region: RegionProgress, clearedCampIds: readonly string[]): RegionQuest | null {
  for (const wanted of IMPORTANCE) {
    const quest = quests.find((one) => questStatus(one, region, clearedCampIds) === wanted);
    if (quest) return quest;
  }
  return null;
}

/** What a villager has to say, or null when they only chat. */
export function talkAbout({ quests }: RegionConfig, villagerId: string, region: RegionProgress, clearedCampIds: readonly string[]): RegionQuest | null {
  return mostImportant(quests.filter(({ giver }) => giver === villagerId), region, clearedCampIds);
}

export const acceptQuest = (region: RegionProgress, { id }: RegionQuest): RegionProgress => ({ ...region, quests: { ...region.quests, [id]: 'active' } });

export const finishQuest = (region: RegionProgress, { id }: RegionQuest, choiceId?: string): RegionProgress => ({
  ...region,
  quests: { ...region.quests, [id]: 'done' },
  ...(choiceId && { choices: { ...region.choices, [id]: choiceId } }),
});

export const takeFind = (region: RegionProgress, id: string): RegionProgress => (region.finds.includes(id) ? region : { ...region, finds: [...region.finds, id] });

export const openFinds = ({ finds }: RegionConfig, region: RegionProgress): RegionFind[] => finds.filter(({ id }) => !region.finds.includes(id));

export function closedWalls({ walls }: RegionConfig, region: RegionProgress): RegionWall[] {
  return walls.filter(({ opensWith }) => !opensWith || !((opensWith.quest && region.quests[opensWith.quest] === 'done') || (opensWith.find && region.finds.includes(opensWith.find))));
}

const isIn = ({ x, y }: Point, wall: RegionWall, body: number): boolean => x > wall.x - body && x < wall.x + wall.w + body && y > wall.y - body && y < wall.y + wall.h + body;

/** Where a step ends when walls are in the way: along the wall, or where it began. */
export function stepAround(from: Point, to: Point, walls: readonly RegionWall[], body: number): Point {
  const hits = (at: Point) => walls.some((wall) => isIn(at, wall, body));
  if (!hits(to) || hits(from)) return to;
  return [{ x: to.x, y: from.y }, { x: from.x, y: to.y }].find((at) => !hits(at)) ?? from;
}

/** The one thing to do next and where it is: whatever is nearest, and a new quest only when nothing else is left. */
export function nextGoal(
  config: RegionConfig,
  stage: Pick<StageDefinition, 'camps' | 'boss' | 'spawnPoint'>,
  region: RegionProgress,
  clearedCampIds: readonly string[],
  from: Point = stage.spawnPoint,
): (Point & { questId: string; status: QuestStatus }) | null {
  const far = ({ x, y }: Point) => Math.hypot(x - from.x, y - from.y);
  const nearest = <T extends Point>(places: readonly T[]): T | undefined => [...places].sort((a, b) => far(a) - far(b))[0];
  const placesOf = ({ giver, goal: { camps = [], finds = [], boss } }: RegionQuest, status: QuestStatus): Point[] =>
    status === 'active'
      ? [
          ...stage.camps.filter(({ id }) => camps.includes(id) && !clearedCampIds.includes(id)),
          ...config.finds.filter(({ id }) => finds.includes(id) && !region.finds.includes(id)),
          ...(boss ? [stage.boss] : []),
        ]
      : config.villagers.filter(({ id }) => id === giver);
  const goals = config.quests.flatMap((quest) => {
    const status = questStatus(quest, region, clearedCampIds);
    return status === 'hidden' || status === 'done' ? [] : placesOf(quest, status).map(({ x, y }) => ({ questId: quest.id, status, x, y }));
  });
  const begun = goals.filter(({ status }) => status !== 'offer');
  return nearest(begun.length > 0 ? begun : goals) ?? null;
}

/** Where to walk now to get to a goal: straight there, or to the cave mouth or gate that leads there. */
export function wayTo<T extends Point>(config: RegionConfig, region: RegionProgress, from: Point, goal: T): Point {
  const roomOf = ({ x, y }: Point) => config.rooms.find((room) => x > room.x && x < room.x + room.w && y > room.y && y < room.y + room.h);
  const warp = (id: string) => config.warps.find((one) => one.id === id)!;
  const here = roomOf(from);
  const there = roomOf(goal);
  if (here && here !== there) return warp(here.out);
  const target = there && there !== here ? warp(there.way) : goal;
  const border = config.stage.north?.untilY ?? 0;
  if (from.y > border === target.y > border) return target;
  const shut = closedWalls(config, region);
  const gates = config.walls.filter((wall) => wall.opensWith && !shut.includes(wall)).map((wall) => ({ x: wall.x + wall.w / 2, y: wall.y + wall.h / 2 }));
  const length = (gate: Point) => Math.hypot(gate.x - from.x, gate.y - from.y) + Math.hypot(gate.x - target.x, gate.y - target.y);
  return gates.sort((a, b) => length(a) - length(b))[0] ?? target;
}

export function regionPay(wins: number, { winGold, winExp, againPct }: RegionConfig): { gold: number; exp: number } {
  const share = wins > 0 ? againPct / 100 : 1;
  return { gold: Math.round(winGold * share), exp: Math.round(winExp * share) };
}

/** Whether whoever falls is carried home for free. */
export const isCarriedFree = ({ quests }: RegionConfig, { choices }: RegionProgress): boolean =>
  quests.some((quest) => quest.choices?.some(({ id, safe }) => safe && choices[quest.id] === id));

/** Companions who should be here by now: also those of a run that began before they existed. */
export const joinedIn = ({ quests }: RegionConfig, region: RegionProgress): string[] =>
  quests.flatMap(({ id, companion }) => (companion && region.quests[id] === 'done' ? [companion] : []));

export const isRegionOpen = ({ after }: RegionConfig, { wins }: RegionsSave): boolean => !after || (wins[after] ?? 0) > 0;

/** The region that comes next, or null after the last one. */
export const nextRegion = (regions: readonly RegionConfig[], id: string): RegionConfig | null => regions.find(({ after }) => after === id) ?? null;

/** The first region not freed yet, or the last one. */
export const currentRegion = (regions: readonly RegionConfig[], { wins }: RegionsSave): RegionConfig => regions.find(({ stage }) => !wins[stage.id]) ?? regions[regions.length - 1]!;

/** Notes a freed region. The squad goes on to the next one. */
export function winRegion(save: RegionsSave, id: string, carry: JourneyCarry | null, regions: readonly RegionConfig[]): RegionsSave {
  const next = nextRegion(regions, id);
  return {
    ...save,
    wins: { ...save.wins, [id]: (save.wins[id] ?? 0) + 1 },
    ...(next && carry && { carry: { ...save.carry, [next.stage.id]: carry } }),
  };
}

/** A run as it begins in a region: with the squad that came here, or with a purse to buy one. */
export function arriveInRegion(fresh: RunState, { stage, bare }: RegionConfig, { carry }: RegionsSave): RunState {
  const squad = carry[stage.id];
  if (squad) return continueRun(fresh, squad);
  return bare ? { ...fresh, gold: fresh.gold + bare.gold, maxSquadSlots: fresh.maxSquadSlots + bare.slots } : fresh;
}
