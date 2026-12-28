import React, { useEffect, useState } from 'react';
import { countClaimableAchievements } from '../../core/achievements';
import { isFeatureOpen } from '../../core/features';
import type { FeatureId, GameSettings } from '../../core/types';
import { getCommanderExpForNextLevel } from '../../core/progression';
import { countClaimableQuests } from '../../core/quests';
import { ACHIEVEMENTS, FEATURES, PROGRESSION_CONFIG, QUEST_CONFIG, t } from '../../data';
import { useInstall } from '../install';
import { type HubTab, useGameStore } from '../store/useGameStore';
import { BackupPanel } from './BackupPanel';
import { CollectionTab } from './CollectionTab';
import { EquipmentTab } from './EquipmentTab';
import { QuestTab } from './QuestTab';
import { StageTab } from './StageTab';
import { TalentTab } from './TalentTab';

const SETTINGS: ReadonlyArray<keyof GameSettings> = ['sound', 'music', 'shake', 'sharp'];

/** Tabs that open later than the camp itself. */
const TAB_FEATURE: Partial<Record<HubTab, FeatureId>> = { stages: 'modes', quests: 'goals' };

const TABS: readonly HubTab[] = ['equipment', 'talents', 'stages', 'quests', 'collection'];

export function HubModal(): React.ReactElement | null {
  const hubTab = useGameStore((s) => s.hubTab);
  const openHub = useGameStore((s) => s.openHub);
  const closeHub = useGameStore((s) => s.closeHub);
  const saveState = useGameStore((s) => s.saveState);
  const { commander } = saveState;
  const claimable = useGameStore((s) => countClaimableQuests(s.saveState.daily, QUEST_CONFIG));
  const goals = useGameStore((s) => countClaimableAchievements(s.saveState, ACHIEVEMENTS));
  const settings = useGameStore((s) => s.saveState.settings);
  const toggleSetting = useGameStore((s) => s.toggleSetting);

  const canInstall = useInstall((s) => s.prompt !== null || s.manual);
  const install = useInstall((s) => s.install);
  const [backupOpen, setBackupOpen] = useState(false);
  useEffect(() => {
    if (!hubTab) setBackupOpen(false);
  }, [hubTab]);

  if (!hubTab) return null;

  const tabs = TABS.filter((tab) => tab === hubTab || isFeatureOpen(TAB_FEATURE[tab] ?? 'hub', saveState, FEATURES));

  const badges: Partial<Record<HubTab, number>> = {
    talents: commander.talentPoints,
    quests: claimable + goals,
  };

  const expNeeded = getCommanderExpForNextLevel(commander.level, PROGRESSION_CONFIG);
  const expPct = expNeeded > 0 ? Math.min(100, (commander.exp / expNeeded) * 100) : 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hub-title"
      className="pointer-events-auto absolute inset-0 z-[60] flex flex-col gap-3 bg-[#0b101d] p-3"
    >
      {backupOpen && <BackupPanel onClose={() => setBackupOpen(false)} />}
      <div className="flex items-center justify-between gap-2">
        <h2 id="hub-title" className="text-base font-extrabold text-violet-200">
          {t('hub.title')}
        </h2>
        <div className="ml-auto" />
        {canInstall && (
          <button
            type="button"
            id="btn-install"
            onClick={install}
            className="rounded-lg border border-emerald-400/60 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            {t('install.open')}
          </button>
        )}
        <button
          type="button"
          id="btn-open-backup"
          onClick={() => setBackupOpen(true)}
          className="rounded-lg border border-[#334155] bg-[#162038] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#1e2c4d]"
        >
          {t('backup.open')}
        </button>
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
        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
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
          <p className="text-[10px] text-slate-400">
            {expNeeded > 0
              ? t('commander.exp', { exp: commander.exp, next: expNeeded })
              : t('commander.expMax')}
          </p>
        </div>
      </div>

      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            id={`btn-hub-tab-${tab}`}
            aria-pressed={hubTab === tab}
            onClick={() => openHub(tab)}
            className={`relative rounded-lg border px-0.5 py-2 text-[11px] font-bold transition ${
              hubTab === tab
                ? 'border-violet-400 bg-violet-500/25 text-violet-100'
                : 'border-[#24324f] bg-[#121a2d] text-slate-300 hover:bg-[#1e2c4d]'
            }`}
          >
            {t(`hub.tab.${tab}`)}
            {(badges[tab] ?? 0) > 0 && (
              <span className="absolute -right-1 -top-1.5 rounded bg-violet-300 px-1 text-[10px] text-slate-950">
                {badges[tab]}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {hubTab === 'equipment' && <EquipmentTab />}
        {hubTab === 'talents' && <TalentTab />}
        {hubTab === 'stages' && <StageTab />}
        {hubTab === 'quests' && <QuestTab />}
        {hubTab === 'collection' && <CollectionTab />}
      </div>
    </div>
  );
}
