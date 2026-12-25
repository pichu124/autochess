import React from 'react';
import { SHOP_CONFIG, SYNERGY_MAP, UNIT_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

export function ShopDrawer(): React.ReactElement | null {
  const shopOpen = useGameStore((s) => s.shopOpen);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const runState = useGameStore((s) => s.runState);

  if (!shopOpen || !runState) return null;

  const { gold, shop, roster, maxSquadSlots } = runState;
  const deployed = roster.filter((u) => u.deployed);
  const bench = roster.filter((u) => !u.deployed);
  const canReroll = gold >= shop.rerollCost;

  const oneStarCounts = new Map<string, number>();
  for (const unit of roster) {
    if (unit.star === 1) {
      oneStarCounts.set(unit.definitionId, (oneStarCounts.get(unit.definitionId) ?? 0) + 1);
    }
  }

  const handleBuy = (slotIndex: number) => {
    EventBus.emit('shop:buyRequested', { slotIndex });
  };

  const handleReroll = () => {
    EventBus.emit('shop:rerollRequested');
  };

  const handleToggleDeploy = (unitId: string) => {
    EventBus.emit('shop:toggleDeployRequested', { unitId });
  };

  const handleSell = (unitId: string) => {
    EventBus.emit('shop:sellRequested', { unitId });
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 flex flex-col justify-end bg-black/55 backdrop-blur-[2px]">
      <div className="flex max-h-[82%] flex-col gap-2.5 rounded-t-2xl border-t border-[#334155] bg-[#121a2d] p-3.5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-amber-300">{t('shop.title')}</h2>
            <span className="rounded-md bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold text-amber-200">
              {gold} {t('hud.gold')}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              id="btn-shop-reroll"
              disabled={!canReroll}
              onClick={handleReroll}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                canReroll
                  ? 'border-sky-400/50 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                  : 'border-[#24324f] bg-[#162038] text-slate-500 cursor-not-allowed'
              }`}
            >
              {t('shop.rerollCost', { cost: shop.rerollCost })}
            </button>
            <button
              type="button"
              id="btn-shop-close"
              onClick={() => setShopOpen(false)}
              className="rounded-lg border border-[#334155] bg-[#162038] px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-[#1e2c4d]"
            >
              {t('shop.close')}
            </button>
          </div>
        </div>

        {/* 5 Shop Unit Cards */}
        <div className="grid grid-cols-1 gap-1.5 overflow-y-auto pr-0.5">
          {shop.slots.map((slot) => {
            const def = slot.unitId ? UNIT_MAP[slot.unitId] : undefined;
            const ownedOneStar = slot.unitId ? oneStarCounts.get(slot.unitId) ?? 0 : 0;
            const mergeReady = !slot.sold && ownedOneStar >= 2;
            const benchFullNonMerge = bench.length >= SHOP_CONFIG.benchCapacity && !mergeReady;
            const canBuy = !slot.sold && !!def && gold >= slot.cost && !benchFullNonMerge;

            return (
              <button
                key={slot.slotIndex}
                id={`btn-shop-slot-${slot.slotIndex}`}
                type="button"
                disabled={!canBuy}
                onClick={() => handleBuy(slot.slotIndex)}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                  slot.sold
                    ? 'border-[#1e293b] bg-[#0f172a]/70 opacity-50 cursor-not-allowed'
                    : mergeReady
                      ? 'border-amber-400 bg-amber-500/15 hover:bg-amber-500/25'
                      : canBuy
                        ? 'border-[#24324f] bg-[#162038] hover:border-sky-400/50 hover:bg-[#1c2947]'
                        : 'border-[#24324f] bg-[#162038]/70 opacity-65 cursor-not-allowed'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <SpriteArt
                    artKey={def?.visual.textureKey ?? ''}
                    color={def?.visual.primaryColor ?? '#334155'}
                    className="h-11 w-11 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-xs font-bold text-slate-100">
                        {slot.sold ? t('shop.sold') : def ? t(def.nameKey) : '—'}
                      </span>
                      {!slot.sold && ownedOneStar > 0 && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                            mergeReady
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-amber-200'
                          }`}
                        >
                          {mergeReady ? t('shop.mergeReady') : t('shop.pairHint', { count: ownedOneStar })}
                        </span>
                      )}
                    </div>
                    {!slot.sold && def && (
                      <div className="mt-0.5 flex flex-wrap gap-1">
                        {[...def.origins, ...def.classes].map((traitId) => {
                          const syn = SYNERGY_MAP[traitId];
                          return (
                            <span
                              key={traitId}
                              className="rounded bg-[#0f172a] px-1.5 py-0.5 text-[9px] font-medium"
                              style={{ color: syn?.color ?? '#cbd5e1' }}
                            >
                              {syn ? t(syn.nameKey) : traitId}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {!slot.sold && (
                  <span className="shrink-0 rounded-lg bg-amber-400/15 px-2 py-1 text-[11px] font-bold text-amber-300">
                    {slot.cost}v
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Roster Deploy / Bench & Sell Strip */}
        <div className="space-y-2 border-t border-[#24324f] pt-2 overflow-y-auto max-h-48 pr-0.5">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
              {t('shop.deployedSection', { used: deployed.length, max: maxSquadSlots })}
            </p>
            <div className="grid grid-cols-2 gap-1">
              {deployed.map((unit) => {
                const def = UNIT_MAP[unit.definitionId];
                if (!def) return null;
                return (
                  <div
                    key={unit.instanceId}
                    className="flex items-center justify-between gap-1 rounded-lg border border-emerald-500/30 bg-[#162038] px-2 py-1.5 text-[10px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-100">{t(def.nameKey)}</div>
                      <div className="text-amber-300">{'★'.repeat(unit.star)}</div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleDeploy(unit.instanceId)}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-200 hover:bg-slate-700"
                      >
                        {t('shop.bench')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSell(unit.instanceId)}
                        className="rounded bg-rose-900/70 px-1.5 py-0.5 text-[9px] text-rose-200 hover:bg-rose-800"
                      >
                        {t('shop.sell')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {t('shop.benchSection', { used: bench.length, max: SHOP_CONFIG.benchCapacity })}
            </p>
            {bench.length === 0 ? (
              <p className="text-[10px] italic text-slate-400">{t('shop.emptyBench')}</p>
            ) : (
              <div className="grid grid-cols-2 gap-1">
                {bench.map((unit) => {
                  const def = UNIT_MAP[unit.definitionId];
                  if (!def) return null;
                  return (
                    <div
                      key={unit.instanceId}
                      className="flex items-center justify-between gap-1 rounded-lg border border-[#24324f] bg-[#0f172a] px-2 py-1.5 text-[10px]"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-200">{t(def.nameKey)}</div>
                        <div className="text-amber-300">{'★'.repeat(unit.star)}</div>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleDeploy(unit.instanceId)}
                          className="rounded bg-emerald-900/80 px-1.5 py-0.5 text-[9px] text-emerald-200 hover:bg-emerald-800"
                        >
                          {t('shop.deploy')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSell(unit.instanceId)}
                          className="rounded bg-rose-900/70 px-1.5 py-0.5 text-[9px] text-rose-200 hover:bg-rose-800"
                        >
                          {t('shop.sell')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
