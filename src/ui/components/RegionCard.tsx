import React, { useState } from 'react';
import { currentRegion, isRegionOpen } from '../../core/region';
import { REGIONS, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** The four open lands, one after the other. Each goes on where it was left. */
export function RegionCard(): React.ReactElement {
  const startRegion = useGameStore((s) => s.startRegion);
  const savedRegion = useGameStore((s) => s.savedRegion);
  const isNew = useGameStore((s) => !s.saveState.regionsSeen);
  const regions = useGameStore((s) => s.saveState.regions);
  const hasFriends = useGameStore((s) => Object.keys(s.saveState.companions.known).length > 0);
  const openFriends = useGameStore((s) => s.setCompanionsOpen);
  const here = useGameStore((s) => (s.runState?.region ? s.runState.stageId : null));
  const [chosen, choose] = useState(() => here ?? currentRegion(REGIONS, regions).stage.id);
  const [isSure, setSure] = useState(false);
  const config = REGIONS.find(({ stage }) => stage.id === chosen)!;
  const saved = savedRegion(chosen);
  const isOpen = isRegionOpen(config, regions);
  const wins = regions.wins[chosen] ?? 0;
  const carry = saved ? undefined : regions.carry[chosen];
  const done = Object.values(saved?.region?.quests ?? {}).filter((state) => state === 'done').length;
  const nameOf = (id: string) => t(`region.${id}.name`);
  const notes = [
    saved && t('region.quests', { done, total: config.quests.length }),
    wins > 0 && t('region.wins', { count: wins }),
    carry && t('regions.carry', { units: carry.roster.length, level: carry.runLevel }),
  ].filter(Boolean);

  return (
    <div id="region-card" className="space-y-2 rounded-xl border border-emerald-300/60 bg-[#10291f] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('regions.title')}</h3>
        {isNew ? (
          <span id="region-new" className="shrink-0 rounded-full bg-amber-300 px-2 py-0.5 text-[11px] font-extrabold text-slate-950">{t('regions.new')}</span>
        ) : (
          <span className="shrink-0 rounded-full border border-emerald-300/50 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">{t('region.badge')}</span>
        )}
      </div>
      <p className="text-[11px] leading-relaxed text-slate-200">{t('regions.hint')}</p>
      <ol className="grid grid-cols-4 gap-1">
        {REGIONS.map((region, index) => {
          const { id } = region.stage;
          const isFree = (regions.wins[id] ?? 0) > 0;
          const isKnown = isRegionOpen(region, regions);
          return (
            <li key={id}>
              <button
                type="button"
                id={`btn-region-${id}`}
                aria-pressed={id === chosen}
                onClick={() => {
                  choose(id);
                  setSure(false);
                }}
                className={`h-full min-h-[56px] w-full rounded-lg border p-1 text-center text-[11px] font-semibold leading-snug transition ${
                  id === chosen ? 'border-amber-300 bg-amber-300/15 text-amber-100' : isFree ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-100' : 'border-[#334155] text-slate-300'
                } ${isKnown ? '' : 'opacity-60'}`}
              >
                <span className="block text-xs font-bold">{isFree ? '✓' : index + 1}</span>
                {nameOf(id)}
              </button>
            </li>
          );
        })}
      </ol>
      <p className="text-[11px] leading-relaxed text-slate-200">{t(config.stage.descriptionKey)}</p>
      {notes.length > 0 && <p className="text-[11px] font-semibold text-emerald-200">{notes.join(' · ')}</p>}
      <button
        type="button"
        id="btn-start-region"
        disabled={here === chosen || !isOpen}
        onClick={() => startRegion(chosen)}
        className="min-h-[40px] w-full rounded-lg bg-emerald-400 py-2 text-xs font-bold text-slate-950 transition enabled:hover:bg-emerald-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
      >
        {isOpen ? t(here === chosen ? 'region.current' : saved ? 'region.continue' : 'region.start') : t('regions.locked', { name: nameOf(config.after!) })}
      </button>
      {hasFriends && (
        <button type="button" id="btn-region-friends" onClick={() => openFriends(true)} className="min-h-[40px] w-full rounded-lg border border-emerald-300/50 py-2 text-xs font-bold text-emerald-100">
          {t('regions.friends')}
        </button>
      )}
      {saved && (
        <button type="button" id="btn-restart-region" onClick={() => (isSure ? startRegion(chosen, true) : setSure(true))} className="min-h-[40px] w-full rounded-lg text-xs font-semibold text-slate-300 underline">
          {t(isSure ? 'region.restart.sure' : 'region.restart')}
        </button>
      )}
    </div>
  );
}
