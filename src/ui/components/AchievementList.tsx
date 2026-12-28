import React from 'react';
import { achievementProgress, isAchievementDone } from '../../core/achievements';
import type { AchievementDefinition } from '../../core/types';
import { ACHIEVEMENTS, OUTFITS, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

function rewardText({ rewardGold: gold, outfitId }: AchievementDefinition, key: 'claim' | 'reward'): string {
  const outfit = OUTFITS.find((entry) => entry.id === outfitId);
  return outfit
    ? t(`achievement.${key}Outfit`, { gold, outfit: t(outfit.nameKey) })
    : t(`achievement.${key}`, { gold });
}

/** Long-term goals: rewards to take first, finished ones last. */
export function AchievementList(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const claim = useGameStore((s) => s.claimAchievement);
  const rank = (entry: AchievementDefinition) =>
    saveState.achievements.includes(entry.id) ? 2 : isAchievementDone(saveState, entry) ? 0 : 1;
  const sorted = [...ACHIEVEMENTS].sort((a, b) => rank(a) - rank(b));

  return (
    <section className="space-y-2 pt-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('achievement.title')}</h3>
        <span className="text-[11px] font-semibold text-violet-200">
          {saveState.achievements.length}/{ACHIEVEMENTS.length}
        </span>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-400">{t('achievement.hint')}</p>
      {sorted.map((entry) => {
        const progress = achievementProgress(saveState, entry);
        const claimed = saveState.achievements.includes(entry.id);
        const ready = !claimed && isAchievementDone(saveState, entry);
        return (
          <div
            key={entry.id}
            className={`space-y-1.5 rounded-xl border bg-[#121a2d] p-3 ${ready ? 'border-amber-400/60' : 'border-[#24324f]'} ${
              claimed ? 'opacity-60' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-50">{t(entry.nameKey)}</span>
              <span className="shrink-0 text-slate-300">
                {claimed ? t('achievement.claimed') : `${progress}/${entry.target}`}
              </span>
            </div>
            <p className="text-[11px] text-slate-300">{t(entry.descriptionKey)}</p>
            {!claimed && (
              <div className="h-1.5 overflow-hidden rounded-full bg-[#0f172a]">
                <div className="h-full bg-violet-400" style={{ width: `${(progress / entry.target) * 100}%` }} />
              </div>
            )}
            {ready ? (
              <button
                type="button"
                id={`btn-achievement-${entry.id}`}
                onClick={() => claim(entry.id)}
                className="w-full rounded-lg bg-amber-400 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
              >
                {rewardText(entry, 'claim')}
              </button>
            ) : (
              !claimed && <p className="text-[11px] font-semibold text-amber-300">{rewardText(entry, 'reward')}</p>
            )}
          </div>
        );
      })}
    </section>
  );
}
