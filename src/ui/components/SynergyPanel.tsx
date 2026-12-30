import React from 'react';
import { PROGRESSION_CONFIG, SHOP_CONFIG, SYNERGIES, UNIT_MAP, t } from '../../data';
import { RelicList } from './RelicModal';
import { formatStatBadges } from '../formatStats';
import { marksOf } from '../marks';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

export function SynergyPanel(): React.ReactElement {
  const synergies = useGameStore((s) => s.synergies);
  const runState = useGameStore((s) => s.runState);

  const statusById = new Map(synergies.map((s) => [s.id, s]));
  const deployedUnits = runState ? runState.roster.filter((u) => u.deployed) : [];
  const benchCount = runState ? runState.roster.filter((u) => !u.deployed).length : 0;
  const pickCounts = runState?.draftPickCounts ?? {};
  const buffBadges = [
    ...PROGRESSION_CONFIG.draftUpgrades
      .filter((upgrade) => upgrade.kind === 'run_effect' && pickCounts[upgrade.id])
      .map((upgrade) => {
        const picks = pickCounts[upgrade.id] ?? 0;
        return picks > 1 ? `${t(upgrade.nameKey)} ×${picks}` : t(upgrade.nameKey);
      }),
    ...formatStatBadges(runState?.squadBuffs ?? {}),
  ];

  const sortedSynergies = [...SYNERGIES].sort((a, b) => {
    const sa = statusById.get(a.id);
    const sb = statusById.get(b.id);
    const activeDiff = Number((sb?.activeThreshold ?? 0) > 0) - Number((sa?.activeThreshold ?? 0) > 0);
    if (activeDiff !== 0) return activeDiff;
    return (sb?.count ?? 0) - (sa?.count ?? 0);
  });

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-amber-300">
          {t('panel.synergy.title')}
        </h2>
        <span className="rounded bg-[#162038] px-2 py-0.5 text-[10px] font-medium text-slate-300">
          {synergies.filter((s) => s.activeThreshold > 0).length} {t('panel.synergy.active')}
        </span>
      </div>

      <RelicList ids={runState?.relics ?? []} />

      <div className="space-y-2">
        {sortedSynergies.map((def) => {
          const status = statusById.get(def.id);
          const count = status?.count ?? 0;
          const active = (status?.activeThreshold ?? 0) > 0;
          const nextThreshold = status?.nextThreshold ?? def.thresholds[0]?.count ?? 2;

          return (
            <div
              key={def.id}
              className={`rounded-xl border p-2.5 text-xs transition ${
                active
                  ? 'border-amber-400/50 bg-[#1a2642] shadow-sm'
                  : 'border-[#24324f] bg-[#162038]/80 opacity-85'
              }`}
            >
              <div className="flex items-center justify-between font-semibold">
                <span style={{ color: def.color }}>{t(def.nameKey)}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] ${
                    active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {status && status.nextThreshold === null && active
                    ? t('panel.synergy.maxed', { count })
                    : t('panel.synergy.count', { count, next: nextThreshold })}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-300">{t(def.descriptionKey)}</p>
              <div className="mt-1.5 space-y-0.5 border-t border-[#24324f] pt-1 text-[10px]">
                {def.thresholds.map((th) => {
                  const unlocked = count >= th.count;
                  return (
                    <div
                      key={th.count}
                      className={unlocked ? 'font-semibold text-amber-200' : 'text-slate-400'}
                    >
                      ({th.count}) {t(th.labelKey)}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {buffBadges.length > 0 && (
        <div className="space-y-1 rounded-xl border border-amber-400/30 bg-[#162038] p-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
            {t('panel.synergy.runBuffs')}
          </p>
          <div className="flex flex-wrap gap-1">
            {buffBadges.map((badge) => (
              <span
                key={badge}
                className="rounded bg-[#0f172a] px-1.5 py-0.5 text-[10px] font-medium text-emerald-300"
              >
                {badge}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="h-px bg-[#24324f]" />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {t('panel.synergy.squad')} ({deployedUnits.length})
          </h3>
          <span className="text-[10px] text-slate-400">
            {t('panel.synergy.benchCount', { count: benchCount, max: SHOP_CONFIG.benchCapacity })}
          </span>
        </div>
        <div className="space-y-1.5">
          {deployedUnits.map((unit) => {
            const def = UNIT_MAP[unit.definitionId];
            if (!def) return null;
            return (
              <div
                key={unit.instanceId}
                className="flex items-center justify-between rounded-lg border border-[#24324f] bg-[#162038] px-2.5 py-2 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <SpriteArt
                    artKey={def.visual.textureKey}
                    color={def.visual.primaryColor}
                    star={unit.star}
                    className="h-8 w-8 shrink-0"
                  />
                  <span className="truncate font-medium text-slate-100">{t(def.nameKey)}</span>
                </div>
                <span className="ml-1 shrink-0 text-[11px] text-amber-300">
                  {marksOf(unit)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
