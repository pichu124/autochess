import React from 'react';
import { getTalentUpgradeCost } from '../../core/progression';
import { PASSIVE_TALENTS, t } from '../../data';
import { formatStatBadges } from '../formatStats';
import { useGameStore } from '../store/useGameStore';

export function TalentTab(): React.ReactElement {
  const commander = useGameStore((s) => s.saveState.commander);
  const upgradeTalent = useGameStore((s) => s.upgradeTalent);

  return (
    <div className="space-y-2 overflow-y-auto">
      <div className="text-[11px]">
        <p className="font-bold text-violet-200">
          {t('talent.points', { points: commander.talentPoints })}
        </p>
        <p className="mt-0.5 text-slate-400">{t('talent.pointsHint')}</p>
      </div>

      {PASSIVE_TALENTS.map((talent) => {
        const rank = commander.talentRanks[talent.id] ?? 0;
        const maxed = rank >= talent.maxRank;
        const cost = getTalentUpgradeCost(talent, rank);
        const canUpgrade = !maxed && commander.talentPoints >= cost;

        return (
          <div
            key={talent.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-[#24324f] bg-[#121a2d] p-2.5"
          >
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-bold text-slate-100">{t(talent.nameKey)}</span>
                <span className="shrink-0 text-[10px] font-semibold text-violet-300">
                  {t('talent.rank', { rank, max: talent.maxRank })}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-300">{t(talent.descriptionKey)}</p>
              <p className="mt-0.5 text-[10px] text-emerald-300">
                {t('talent.perRank')} {formatStatBadges(talent.effectPerRank).join(', ')}
              </p>
            </div>
            <button
              type="button"
              id={`btn-${talent.id}`}
              disabled={!canUpgrade}
              onClick={() => upgradeTalent(talent.id)}
              className="shrink-0 rounded-lg bg-violet-400 px-2.5 py-2 text-[11px] font-bold text-slate-950 transition enabled:hover:bg-violet-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
            >
              {maxed ? t('talent.maxed') : t('talent.upgrade', { cost })}
            </button>
          </div>
        );
      })}
    </div>
  );
}
