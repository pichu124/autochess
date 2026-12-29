import { dayNumber } from './challenge';
import { lunarToSolar } from './lunar';
import type { QuestMetric, SaveState, SeasonConfig, SeasonDefinition, StageScenery } from './types';

export interface ActiveSeason {
  def: SeasonDefinition;
  /** Tells this year's from last year's. */
  key: string;
  /** Today included. */
  daysLeft: number;
}

const pad = (value: number) => String(value).padStart(2, '0');

function feastOf({ month, day, lunar }: SeasonDefinition['feast'], year: number): number {
  return dayNumber(lunar ? lunarToSolar(day, month, year) : `${year}-${pad(month)}-${pad(day)}`);
}

export function activeSeason(dayKey: string, { seasons }: SeasonConfig): ActiveSeason | null {
  const today = dayNumber(dayKey);
  const year = Number(dayKey.slice(0, 4));
  for (const def of seasons) {
    // A feast late in the year reaches into the next one.
    for (const of of [year - 1, year, year + 1]) {
      const feast = feastOf(def.feast, of);
      const daysLeft = feast + def.daysAfter - today + 1;
      if (today >= feast - def.daysBefore && daysLeft > 0) return { def, key: `${def.id}-${of}`, daysLeft };
    }
  }
  return null;
}

/** Every season starts from nothing, last year's of the same name included. */
export function freshSeason(save: SaveState, key: string): SaveState {
  return save.season.key === key ? save : { ...save, season: { key, progress: {}, claimed: [] } };
}

/** Returns the same object when nothing changed. */
export function recordSeason(save: SaveState, metric: QuestMetric, amount: number, dayKey: string, config: SeasonConfig): SaveState {
  const active = activeSeason(dayKey, config);
  const quest = active?.def.quests.find((entry) => entry.metric === metric);
  if (!active || !quest) return save;
  const current = freshSeason(save, active.key);
  const before = current.season.progress[quest.id] ?? 0;
  if (before >= quest.target) return save;
  return { ...current, season: { ...current.season, progress: { ...current.season.progress, [quest.id]: Math.min(quest.target, before + amount) } } };
}

export function claimSeasonQuest(
  save: SaveState,
  questId: string,
  dayKey: string,
  config: SeasonConfig,
): { saveState: SaveState; gold: number; outfitId: string | null } | null {
  const active = activeSeason(dayKey, config);
  const quest = active?.def.quests.find(({ id }) => id === questId);
  if (!active || !quest || save.season.key !== active.key) return null;
  const { progress, claimed } = save.season;
  if ((progress[questId] ?? 0) < quest.target || claimed.includes(questId)) return null;
  const now = [...claimed, questId];
  const { outfitId, quests } = active.def;
  const isNew = quests.every(({ id }) => now.includes(id)) && !save.seasonOutfits.includes(outfitId);
  return {
    saveState: {
      ...save,
      commander: { ...save.commander, gold: save.commander.gold + quest.rewardGold },
      season: { ...save.season, claimed: now },
      seasonOutfits: isNew ? [...save.seasonOutfits, outfitId] : save.seasonOutfits,
    },
    gold: quest.rewardGold,
    outfitId: isNew ? outfitId : null,
  };
}

/** Decorations come last, so trees and rocks of a shared map stand where they always do. */
export function dressScenery(scenery: StageScenery, season: SeasonDefinition | null): StageScenery {
  if (!season) return scenery;
  return { ...scenery, motes: season.motes, props: [...scenery.props, ...season.props] };
}

export function countSeasonRewards({ season }: SaveState, dayKey: string, config: SeasonConfig): number {
  const active = activeSeason(dayKey, config);
  if (!active || season.key !== active.key) return 0;
  return active.def.quests.filter(({ id, target }) => (season.progress[id] ?? 0) >= target && !season.claimed.includes(id)).length;
}
