import React from 'react';
import { CUP_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

export function CupCard(): React.ReactElement | null {
  const { cup, cups, highestStageCleared } = useGameStore((s) => s.saveState);
  const { startCup, openCup } = useGameStore.getState();
  if (highestStageCleared < CUP_CONFIG.unlockStage) return null;
  const isOn = cup !== null && cup.place === null;
  return (
    <div id="cup-card" className="space-y-2 rounded-xl border border-amber-400/50 bg-[#2a200f] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('cup.title')}</h3>
        <span className="shrink-0 text-[10px] font-semibold text-amber-200">{cups.best > 0 ? t('cup.record', { best: cups.best, wins: cups.wins }) : t('cup.noRecord')}</span>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-300">{t('cup.hint')}</p>
      <p className="text-[11px] font-semibold text-teal-300">{t('cup.prizes', { gems: CUP_CONFIG.prizes[0]!, times: CUP_CONFIG.paidPerDay })}</p>
      <button type="button" id="btn-cup-start" onClick={isOn ? openCup : startCup} className="min-h-[44px] w-full rounded-lg bg-amber-400 text-xs font-bold text-slate-950 transition hover:bg-amber-300">
        {isOn ? t('cup.goOn', { round: cup.round }) : t('cup.start')}
      </button>
    </div>
  );
}
