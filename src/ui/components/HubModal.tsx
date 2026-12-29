import React from 'react';
import { countClaimableAchievements } from '../../core/achievements';
import { isFeatureOpen } from '../../core/features';
import { canBuild, residents } from '../../core/village';
import type { FeatureId } from '../../core/types';
import { getCommanderExpForNextLevel } from '../../core/progression';
import { countClaimableQuests } from '../../core/quests';
import { ACHIEVEMENTS, FEATURES, PROGRESSION_CONFIG, QUEST_CONFIG, VILLAGE_CONFIG, t } from '../../data';
import { bakedUrl } from '../../game/art/baked';
import { type HubTab, useGameStore } from '../store/useGameStore';
import { CollectionTab } from './CollectionTab';
import { EquipmentTab } from './EquipmentTab';
import { QuestTab } from './QuestTab';
import { StageTab } from './StageTab';
import { TalentTab } from './TalentTab';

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
  const openVillage = useGameStore((s) => s.openVillage);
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
          <span className="text-amber-300">{t('hub.savedGold', { gold: commander.gold })}</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#0f172a]">
          <div className="h-full bg-sky-400" style={{ width: `${expPct}%` }} />
        </div>
        <div className="mt-2 flex justify-end">
          <p className="text-[10px] text-slate-400">
            {expNeeded > 0
              ? t('commander.exp', { exp: commander.exp, next: expNeeded })
              : t('commander.expMax')}
          </p>
        </div>
      </div>

      {isFeatureOpen('village', saveState, FEATURES) && (
        <button
          type="button"
          id="btn-open-village"
          onClick={openVillage}
          className="relative flex h-14 shrink-0 items-center gap-2 overflow-hidden rounded-xl border-2 border-emerald-400/60 text-left"
        >
          <img src={bakedUrl('village_land') ?? ''} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_36%]" />
          <span className="absolute inset-0 bg-gradient-to-r from-[#06281a]/95 via-[#06281a]/75 to-transparent" />
          <span className="relative px-3">
            <span className="block text-sm font-extrabold text-emerald-100">{t('village.open')}</span>
            <span className="block text-[11px] text-slate-200">
              {VILLAGE_CONFIG.houses.some(({ id }) => canBuild(saveState, id, VILLAGE_CONFIG) === 'ready')
                ? t('village.canBuild')
                : t('village.openHint', { count: residents(saveState, VILLAGE_CONFIG).length })}
            </span>
          </span>
        </button>
      )}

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
