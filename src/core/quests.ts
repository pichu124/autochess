import { createSeededRng } from './rng';
import type { DailyState, QuestConfig, QuestDefinition, QuestMetric } from './types';

/** Local calendar day, so quests change at the player's midnight. */
export function getDayKey(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Today's quests follow from the date alone, so nothing about the choice has to be saved. */
export function getDailyQuests(dayKey: string, config: QuestConfig): QuestDefinition[] {
  const rng = createSeededRng(Number(dayKey.replaceAll('-', '')) || 0);
  const pool = [...config.pool];
  const picked: QuestDefinition[] = [];
  while (picked.length < config.questsPerDay && pool.length > 0) {
    picked.push(...pool.splice(Math.floor(rng() * pool.length), 1));
  }
  return picked;
}

export function refreshDaily(daily: DailyState, dayKey: string): DailyState {
  return daily.dayKey === dayKey ? daily : { dayKey, progress: {}, claimed: [] };
}

export function isQuestDone(daily: DailyState, quest: QuestDefinition): boolean {
  return (daily.progress[quest.id] ?? 0) >= quest.target;
}

/** Returns the same object when nothing changed. */
export function recordQuestProgress(
  daily: DailyState,
  metric: QuestMetric,
  amount: number,
  config: QuestConfig,
): DailyState {
  const quest = getDailyQuests(daily.dayKey, config).find((entry) => entry.metric === metric);
  if (!quest || isQuestDone(daily, quest)) return daily;
  const progress = Math.min(quest.target, (daily.progress[quest.id] ?? 0) + amount);
  return { ...daily, progress: { ...daily.progress, [quest.id]: progress } };
}

export function allQuestsClaimed(daily: DailyState, config: QuestConfig): boolean {
  return getDailyQuests(daily.dayKey, config).every((quest) => daily.claimed.includes(quest.id));
}

export function claimQuest(
  daily: DailyState,
  questId: string,
  config: QuestConfig,
): { daily: DailyState; gold: number; completedAll: boolean } | null {
  const quest = getDailyQuests(daily.dayKey, config).find((entry) => entry.id === questId);
  if (!quest || !isQuestDone(daily, quest) || daily.claimed.includes(questId)) return null;
  const next = { ...daily, claimed: [...daily.claimed, questId] };
  return { daily: next, gold: quest.rewardGold, completedAll: allQuestsClaimed(next, config) };
}

export function countClaimableQuests(daily: DailyState, config: QuestConfig): number {
  return getDailyQuests(daily.dayKey, config).filter(
    (quest) => isQuestDone(daily, quest) && !daily.claimed.includes(quest.id),
  ).length;
}
