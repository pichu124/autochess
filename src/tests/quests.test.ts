import { describe, expect, it } from 'vitest';
import {
  allQuestsClaimed, claimQuest, getDailyQuests, getDayKey, isQuestDone, recordQuestProgress, refreshDaily,
} from '../core/quests';
import type { DailyState } from '../core/types';
import { QUEST_CONFIG, vi } from '../data';

const DAY = '2027-01-15';
const fresh = (): DailyState => refreshDaily({ dayKey: '', progress: {}, claimed: [] }, DAY);

describe('daily quests', () => {
  it('uses the local calendar day', () => {
    expect(getDayKey(new Date(2027, 0, 5, 23, 59).getTime())).toBe('2027-01-05');
    expect(getDayKey(new Date(2027, 0, 6, 0, 0).getTime())).toBe('2027-01-06');
  });

  it('gives the same three different quests all day and changes between days', () => {
    const ids = (day: string) => getDailyQuests(day, QUEST_CONFIG).map((quest) => quest.id);
    expect(ids(DAY)).toEqual(ids(DAY));
    expect(new Set(ids(DAY)).size).toBe(3);
    const days = Array.from({ length: 20 }, (_, i) => ids(`2027-01-${i + 10}`).join());
    expect(new Set(days).size).toBeGreaterThan(8);
  });

  it('starts over on a new day and keeps the day otherwise', () => {
    const [quest] = getDailyQuests(DAY, QUEST_CONFIG);
    const played = recordQuestProgress(fresh(), quest!.metric, 1, QUEST_CONFIG);
    expect(refreshDaily(played, DAY)).toBe(played);
    expect(refreshDaily(played, '2027-01-16')).toEqual({ dayKey: '2027-01-16', progress: {}, claimed: [] });
  });

  it('counts only what today asks for and stops at the target', () => {
    const quests = getDailyQuests(DAY, QUEST_CONFIG);
    const other = QUEST_CONFIG.pool.find((quest) => !quests.includes(quest))!;
    const daily = fresh();
    expect(recordQuestProgress(daily, other.metric, 1, QUEST_CONFIG)).toBe(daily);

    const done = recordQuestProgress(daily, quests[0]!.metric, 999, QUEST_CONFIG);
    expect(done.progress[quests[0]!.id]).toBe(quests[0]!.target);
    expect(recordQuestProgress(done, quests[0]!.metric, 1, QUEST_CONFIG)).toBe(done);
  });

  it('pays a finished quest once', () => {
    const [quest] = getDailyQuests(DAY, QUEST_CONFIG);
    const daily = fresh();
    expect(claimQuest(daily, quest!.id, QUEST_CONFIG)).toBeNull();
    const done = recordQuestProgress(daily, quest!.metric, quest!.target, QUEST_CONFIG);
    expect(isQuestDone(done, quest!)).toBe(true);
    const claimed = claimQuest(done, quest!.id, QUEST_CONFIG);
    expect(claimed?.gold).toBe(quest!.rewardGold);
    expect(claimed?.completedAll).toBe(false);
    expect(claimQuest(claimed!.daily, quest!.id, QUEST_CONFIG)).toBeNull();
  });

  it('reports the day as complete with the third claim', () => {
    let daily = fresh();
    let last = false;
    for (const quest of getDailyQuests(DAY, QUEST_CONFIG)) {
      daily = recordQuestProgress(daily, quest.metric, quest.target, QUEST_CONFIG);
      const claimed = claimQuest(daily, quest.id, QUEST_CONFIG)!;
      daily = claimed.daily;
      last = claimed.completedAll;
    }
    expect(last).toBe(true);
    expect(allQuestsClaimed(daily, QUEST_CONFIG)).toBe(true);
  });

  it('has text for every quest and one quest per metric', () => {
    const texts = vi as Record<string, string>;
    for (const quest of QUEST_CONFIG.pool) expect(texts[quest.nameKey], quest.nameKey).toBeTruthy();
    expect(new Set(QUEST_CONFIG.pool.map((quest) => quest.metric)).size).toBe(QUEST_CONFIG.pool.length);
  });
});
