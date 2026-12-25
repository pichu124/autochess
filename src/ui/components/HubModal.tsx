import React from 'react';
import type { GameSettings } from '../../core/types';
import { getCommanderExpForNextLevel } from '../../core/progression';
import { PROGRESSION_CONFIG, t } from '../../data';
import { type HubTab, useGameStore } from '../store/useGameStore';
import { EquipmentTab } from './EquipmentTab';
import { StageTab } from './StageTab';
import { TalentTab } from './TalentTab';

const SETTINGS: ReadonlyArray<keyof GameSettings> = ['sound', 'shake'];

const TABS: readonly HubTab[] = ['equipment', 'talents', 'stages'];

export function HubModal(): React.ReactElement | null {
  const hubTab = useGameStore((s) => s.hubTab);
  const openHub = useGameStore((s) => s.openHub);
  const closeHub = useGameStore((s) => s.closeHub);
  const commander = useGameStore((s) => s.saveState.commander);
  const settings = useGameStore((s) => s.saveState.settings);
  const toggleSetting = useGameStore((s) => s.toggleSetting);

  if (!hubTab) return null;

  const expNeeded = getCommanderExpForNextLevel(commander.level, PROGRESSION_CONFIG);
  const expPct = expNeeded > 0 ? Math.min(100, (commander.exp / expNeeded) * 100) : 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hub-title"
      className="pointer-events-auto absolute inset-0 z-[60] flex flex-col gap-3 bg-[#0b101d] p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="hub-title" className="text-base font-extrabold text-violet-200">
          {t('hub.title')}
        </h2>
        <div className="ml-auto flex gap-1.5">
          {SETTINGS.map((key) => (
            <button
              key={key}
              type="button"
              id={`btn-setting-${key}`}
              aria-pressed={settings[key]}
              onClick={() => toggleSetting(key)}
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                settings[key]
                  ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200'
                  : 'border-[#334155] bg-[#121a2d] text-slate-400 line-through'
              }`}
            >
              {t(`settings.${key}`)}
            </button>
          ))}
        </div>
        <button
          type="button"
          id="btn-hub-close"
          onClick={closeHub}
          className="rounded-lg border border-[#334155] bg-[#162038] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#1e2c4d]"
        >
          {t('hub.close')}
        </button>
      </div>

      <div className="rounded-xl border border-[#24324f] bg-[#121a2d] p-2.5 text-[11px]">
        <div className="flex justify-between font-semibold">
          <span className="text-slate-100">{t('commander.level', { level: commander.level })}</span>
          <span className="text-amber-300">{t('hub.savedGold', { gold: commander.gold })}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#0f172a]">
          <div className="h-full bg-sky-400" style={{ width: `${expPct}%` }} />
        </div>
        <p className="mt-1 text-right text-[10px] text-slate-400">
          {expNeeded > 0
            ? t('commander.exp', { exp: commander.exp, next: expNeeded })
            : t('commander.expMax')}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            id={`btn-hub-tab-${tab}`}
            aria-pressed={hubTab === tab}
            onClick={() => openHub(tab)}
            className={`rounded-lg border py-2 text-xs font-bold transition ${
              hubTab === tab
                ? 'border-violet-400 bg-violet-500/25 text-violet-100'
                : 'border-[#24324f] bg-[#121a2d] text-slate-300 hover:bg-[#1e2c4d]'
            }`}
          >
            {t(`hub.tab.${tab}`)}
            {tab === 'talents' && commander.talentPoints > 0 && (
              <span className="ml-1.5 rounded bg-violet-300 px-1.5 text-[10px] text-slate-950">
                {commander.talentPoints}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {hubTab === 'equipment' && <EquipmentTab />}
        {hubTab === 'talents' && <TalentTab />}
        {hubTab === 'stages' && <StageTab />}
      </div>
    </div>
  );
}
