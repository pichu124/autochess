import React from 'react';
import { getDailyQuests, isQuestDone } from '../../core/quests';
import { ITEM_RARITIES, QUEST_CONFIG, t } from '../../data';
import { SeasonCard } from './SeasonCard';
import { TodayPanel } from './TodayPanel';
import { AchievementList } from './AchievementList';
import { useGameStore } from '../store/useGameStore';

export function QuestTab(): React.ReactElement {
  const daily = useGameStore((s) => s.saveState.daily);
  const claimQuestReward = useGameStore((s) => s.claimQuestReward);

  return (
    <div className="space-y-2 overflow-y-auto">
      <SeasonCard />
      <TodayPanel />
      <h3 className="text-sm font-bold text-slate-50">{t('quest.title')}</h3>
      <p className="text-[11px] leading-relaxed text-slate-400">
        {t('quest.hint', { rarity: t(ITEM_RARITIES[QUEST_CONFIG.allDoneMinRarity].nameKey) })}
      </p>

      {getDailyQuests(daily.dayKey, QUEST_CONFIG).map((quest) => {
        const progress = daily.progress[quest.id] ?? 0;
        const done = isQuestDone(daily, quest);
        const claimed = daily.claimed.includes(quest.id);

        return (
          <div
            key={quest.id}
            className={`space-y-2 rounded-xl border bg-[#121a2d] p-3 ${
              done && !claimed ? 'border-amber-400/60' : 'border-[#24324f]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-50">
                {t(quest.nameKey, { target: quest.target })}
              </span>
              <span className="shrink-0 text-slate-300">
                {progress}/{quest.target}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-[#0f172a]">
              <div
                className="h-full bg-emerald-400"
                style={{ width: `${(progress / quest.target) * 100}%` }}
              />
            </div>
            <button
              type="button"
              id={`btn-quest-${quest.id}`}
              disabled={!done || claimed}
              onClick={() => claimQuestReward(quest.id)}
              className="w-full rounded-lg bg-amber-400 py-2 text-xs font-bold text-slate-950 transition enabled:hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
            >
              {claimed
                ? t('quest.claimed')
                : t(done ? 'quest.claim' : 'quest.reward', { gold: quest.rewardGold })}
            </button>
          </div>
        );
      })}
      <AchievementList />
    </div>
  );
}
