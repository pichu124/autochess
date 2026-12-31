import React, { useState } from 'react';
import { REGION, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** The open valley: goes on where it was left. */
export function RegionCard(): React.ReactElement {
  const startRegion = useGameStore((s) => s.startRegion);
  const savedRegion = useGameStore((s) => s.savedRegion);
  const wins = useGameStore((s) => s.saveState.regionWins);
  const isCurrent = useGameStore((s) => Boolean(s.runState?.region));
  const [saved] = useState(savedRegion);
  const [isSure, setSure] = useState(false);
  const done = Object.values(saved?.region?.quests ?? {}).filter((state) => state === 'done').length;

  return (
    <div id="region-card" className="space-y-2 rounded-xl border border-emerald-300/60 bg-[#10291f] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('region.title')}</h3>
        <span className="shrink-0 rounded-full border border-emerald-300/50 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">{t('region.badge')}</span>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-200">{t('region.hint')}</p>
      {(saved || wins > 0) && (
        <p className="text-[11px] font-semibold text-emerald-200">
          {[saved && t('region.quests', { done, total: REGION.quests.length }), wins > 0 && t('region.wins', { count: wins })].filter(Boolean).join(' · ')}
        </p>
      )}
      <button
        type="button"
        id="btn-start-region"
        disabled={isCurrent}
        onClick={() => startRegion()}
        className="w-full rounded-lg bg-emerald-400 py-2 text-xs font-bold text-slate-950 transition enabled:hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
      >
        {t(isCurrent ? 'region.current' : saved ? 'region.continue' : 'region.start')}
      </button>
      {saved && (
        <button type="button" id="btn-restart-region" onClick={() => (isSure ? startRegion(true) : setSure(true))} className="w-full rounded-lg py-1.5 text-[11px] font-semibold text-slate-300 underline">
          {t(isSure ? 'region.restart.sure' : 'region.restart')}
        </button>
      )}
    </div>
  );
}
