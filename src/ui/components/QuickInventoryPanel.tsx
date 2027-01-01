import React from 'react';
import { computeItemStats } from '../../core/equipment';
import { ENHANCE_CONFIG, ITEM_RARITIES, ITEM_TEMPLATE_MAP, STAGE_MAP, t } from '../../data';
import { formatStatBadges } from '../formatStats';
import { useGameStore } from '../store/useGameStore';

export function QuickInventoryPanel(): React.ReactElement {
  const inventory = useGameStore((s) => s.saveState.inventory);
  const runState = useGameStore((s) => s.runState);
  const telemetry = useGameStore((s) => s.telemetry);
  const combatStatus = useGameStore((s) => s.combatStatus);
  const towerBest = useGameStore((s) => s.saveState.towerBest);
  const openHub = useGameStore((s) => s.openHub);

  const stageId = runState?.stageId ?? 'stage_1';
  const stage = STAGE_MAP[stageId] ?? STAGE_MAP['stage_1']!;
  const bossLabel = runState?.bossDefeated
    ? t('panel.inventory.bossDefeated')
    : combatStatus.active && combatStatus.isBoss
      ? t('panel.inventory.bossActive')
      : t('panel.inventory.bossWaiting');

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-sky-300">
        {t('panel.inventory.title')}
      </h2>

      {/* Exploration Progress */}
      <div className="space-y-2 rounded-xl border border-[#24324f] bg-[#162038] p-3 text-xs">
        <p className="font-semibold text-slate-100">
          {t('panel.inventory.progress', { stage: t(stage.nameKey) })}
        </p>
        {runState?.tower ? (
          <div className="flex justify-between text-slate-300">
            <span>{t('tower.floor', { floor: runState.tower.floor })}</span>
            <span className="font-semibold text-indigo-200">{t('tower.best', { floor: towerBest })}</span>
          </div>
        ) : (
          <>
            <div className="flex justify-between text-slate-300">
              <span>{t('panel.inventory.fog')}</span>
              <span className="font-semibold text-sky-300">{telemetry.fogExploredPct}%</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>{t('panel.inventory.chests')}</span>
              <span className="font-semibold text-amber-300">
                {telemetry.clearedChests}/{telemetry.totalChests}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>{t('panel.inventory.camps')}</span>
              <span className="font-semibold text-rose-300">
                {runState?.clearedCampIds.length ?? 0}/{telemetry.totalCamps}
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>{t('panel.inventory.boss')}</span>
              <span
                className={`font-semibold ${
                  runState?.bossDefeated
                    ? 'text-emerald-300'
                    : combatStatus.active && combatStatus.isBoss
                      ? 'text-red-300'
                      : 'text-amber-200'
                }`}
              >
                {bossLabel}
              </span>
            </div>
          </>
        )}
      </div>

      {/* Controls Quick Guide */}
      <div className="rounded-xl border border-[#24324f] bg-[#162038]/80 p-3 text-xs">
        <p className="font-semibold text-emerald-300">{t('panel.inventory.controls')}</p>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
          {t(window.matchMedia('(pointer: fine)').matches ? 'panel.inventory.controlsHintM3' : 'panel.inventory.touchHint')}
        </p>
      </div>

      {/* Collected Equipment */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          {t('panel.inventory.items', { count: inventory.length })}
        </h3>

        {inventory.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#24324f] bg-[#162038]/50 p-3 text-[11px] leading-relaxed text-slate-400">
            {t('panel.inventory.empty')}
          </div>
        ) : (
          <div className="space-y-2">
            {inventory.map((item) => {
              const tpl = ITEM_TEMPLATE_MAP[item.templateId];
              const rarity = ITEM_RARITIES[item.rarity];
              const stats = tpl ? computeItemStats(item, tpl, ITEM_RARITIES, ENHANCE_CONFIG) : {};
              const badges = formatStatBadges(stats);
              return (
                <button
                  key={item.instanceId}
                  type="button"
                  onClick={() => openHub('equipment', item.instanceId)}
                  className="block w-full rounded-xl border border-[#24324f] bg-[#162038] p-2.5 text-left text-xs transition hover:border-sky-400/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold" style={{ color: rarity.color }}>
                      {tpl ? t(tpl.nameKey) : item.templateId}
                      {item.enhanceLevel > 0 ? ` +${item.enhanceLevel}` : ''}
                    </span>
                    <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {tpl ? t(`app.itemSlot.${tpl.slot}`) : ''}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                      style={{ color: rarity.color, backgroundColor: '#0f172a' }}
                    >
                      {t(rarity.nameKey)}
                    </span>
                    {badges.map((badge) => (
                      <span
                        key={badge}
                        className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-200"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
