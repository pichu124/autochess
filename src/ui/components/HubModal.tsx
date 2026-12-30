import { GemCount } from './Gems';
import React from 'react';
import { countClaimableAchievements } from '../../core/achievements';
import { isFeatureOpen } from '../../core/features';
import type { FeatureId } from '../../core/types';
import { getCommanderExpForNextLevel } from '../../core/progression';
import { countClaimableQuests, getDayKey } from '../../core/quests';
import { countSeasonRewards } from '../../core/seasons';
import { ACHIEVEMENTS, FEATURES, PROGRESSION_CONFIG, SEASON_CONFIG, QUEST_CONFIG, t } from '../../data';
import { type HubTab, useGameStore } from '../store/useGameStore';
import { CollectionTab } from './CollectionTab';
import { EquipmentTab } from './EquipmentTab';
import { QuestTab } from './QuestTab';
import { StageTab } from './StageTab';
import { TalentTab } from './TalentTab';

/** Tabs that open later than the camp itself. */
const TAB_FEATURE: Partial<Record<HubTab, FeatureId>> = { stages: 'quick', quests: 'goals' };

const TABS: readonly HubTab[] = ['quests', 'stages', 'equipment', 'talents', 'collection'];

export function HubModal(): React.ReactElement | null {
  const hubTab = useGameStore((s) => s.hubTab);
  const openHub = useGameStore((s) => s.openHub);
  const closeHub = useGameStore((s) => s.closeHub);
  const saveState = useGameStore((s) => s.saveState);
  const { commander } = saveState;
  const claimable = useGameStore((s) => countClaimableQuests(s.saveState.daily, QUEST_CONFIG) + countSeasonRewards(s.saveState, getDayKey(Date.now()), SEASON_CONFIG));
  const goals = useGameStore((s) => countClaimableAchievements(s.saveState, ACHIEVEMENTS));
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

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
      <div className="flex items-center justify-between gap-2">
        <h2 id="hub-title" className="text-base font-extrabold text-violet-200">
          {t('hub.title')}
        </h2>
        <div className="ml-auto" />
        <button
          type="button"
          id="btn-hub-settings"
          onClick={() => setSettingsOpen(true)}
          className="rounded-lg border border-[#334155] bg-[#162038] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#1e2c4d]"
        >
          {t('settings.title')}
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
          <GemCount gems={commander.gold} />
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#0f172a]">
          <div className="h-full bg-sky-400" style={{ width: `${expPct}%` }} />
        </div>
        <div className="mt-2 flex justify-between gap-3 text-[10px] text-slate-400">
          <p className="text-teal-100/80">{t('hub.gemsHint')}</p>
          <p className="shrink-0">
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
