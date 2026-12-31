import React, { useState } from 'react';
import { decodeArmy } from '../../core/army';
import { neededUnits } from '../../core/plans';
import { allowedUnits } from '../../core/challenge';
import { priceOf, rerollPrice } from '../../core/shop';
import { canTrade, savingsOf } from '../../core/economy';
import { ARMY_LISTS, CHALLENGE_CONFIG, ECONOMY_CONFIG, SHOP_CONFIG, SYNERGY_MAP, UNITS, UNIT_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { awakeningOf, hungryOf } from '../../core/awakening';
import { marksOf } from '../marks';

/** Units of this cost bend a rule, so their card says which. */
const RAREST_COST = 5;
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';
import type { ChallengeRule, UnitInstance } from '../../core/types';

/** The units the player is collecting, and the choice of others. */
function WantedUnits({ pinned, rule }: { pinned: readonly string[]; rule: ChallengeRule | null }): React.ReactElement {
  const [choosing, setChoosing] = useState(false);
  const shown = choosing ? [...allowedUnits(UNITS, rule)].sort((a, b) => a.cost - b.cost) : pinned.flatMap((id) => UNIT_MAP[id] ?? []);
  return (
    <div className="rounded-xl border border-[#24324f] bg-[#0f172a]/70 px-2.5 py-1.5">
      <div className="flex min-h-8 items-center gap-2">
        <span className="shrink-0 text-[10px] font-semibold text-pink-200">
          {t('shop.pins', { used: pinned.length, max: SHOP_CONFIG.maxPinned })}
        </span>
        {!choosing &&
          shown.map((unit) => (
            <SpriteArt key={unit.id} artKey={unit.visual.textureKey} color={unit.visual.primaryColor} className="h-8 w-8" />
          ))}
        <button
          type="button"
          id="btn-shop-pins"
          onClick={() => setChoosing(!choosing)}
          className="ml-auto rounded-lg border border-pink-400/50 bg-pink-500/15 px-3 py-1.5 text-[11px] font-semibold text-pink-100"
        >
          {t(choosing ? 'shop.pins.done' : 'shop.pins.edit')}
        </button>
      </div>
      {choosing && (
        <>
          <p className="py-1 text-[10px] text-slate-300">{t('shop.pins.hint', { max: SHOP_CONFIG.maxPinned })}</p>
          <div className="grid grid-cols-5 gap-1.5 pb-1">
            {shown.map((unit) => {
              const isPinned = pinned.includes(unit.id);
              return (
                <button
                  key={unit.id}
                  type="button"
                  id={`btn-pin-${unit.id}`}
                  aria-pressed={isPinned}
                  disabled={!isPinned && pinned.length >= SHOP_CONFIG.maxPinned}
                  onClick={() => EventBus.emit('shop:pinToggled', { unitId: unit.id })}
                  className={`flex min-w-0 flex-col items-center rounded-lg border p-1 disabled:opacity-40 ${
                    isPinned ? 'border-pink-400 bg-pink-500/20' : 'border-[#24324f] bg-[#162038]'
                  }`}
                >
                  <SpriteArt artKey={unit.visual.textureKey} color={unit.visual.primaryColor} className="h-10 w-10" />
                  <span className="w-full truncate text-center text-[9px] text-slate-200">{t(unit.nameKey)}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function LockIcon({ closed }: { closed: boolean }): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
      <rect x="5" y="11" width="14" height="9" rx="2" fill={closed ? 'currentColor' : 'none'} />
      <path d={closed ? 'M8 11V8a4 4 0 0 1 8 0v3' : 'M8 11V8a4 4 0 0 1 7.6-1.7'} />
    </svg>
  );
}

export function ShopDrawer(): React.ReactElement | null {
  const shopOpen = useGameStore((s) => s.shopOpen);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const runState = useGameStore((s) => s.runState);
  const planCode = useGameStore((s) => s.saveState.planCode);

  if (!shopOpen || !runState) return null;

  const { gold, shop, roster, maxSquadSlots } = runState;
  const deployed = roster.filter((u) => u.deployed);
  const bench = roster.filter((u) => !u.deployed);
  const plan = planCode ? decodeArmy(planCode, ARMY_LISTS) : null;
  const planned = plan ? neededUnits(plan, roster) : [];
  const canReroll = gold >= rerollPrice(shop, SHOP_CONFIG);
  const pinned = shop.pinned ?? [];
  const rule = CHALLENGE_CONFIG.rules.find(({ id }) => id === runState.challenge?.ruleId) ?? null;

  const hasSavings = runState.trades !== undefined;
  const { per } = ECONOMY_CONFIG.interest;
  const saved = savingsOf(gold, ECONOMY_CONFIG);
  const canTradeAny = (runState.trades ?? 0) > 0;
  const tradeButton = (unit: UnitInstance) =>
    canTradeAny &&
    canTrade(unit, allowedUnits(UNITS, rule)) && (
      <button
        type="button"
        data-trade={unit.instanceId}
        onClick={() => EventBus.emit('shop:tradeRequested', { unitId: unit.instanceId })}
        className="rounded bg-sky-900/80 px-1.5 py-0.5 text-[9px] text-sky-100 hover:bg-sky-800"
      >
        {t('shop.trade')}
      </button>
    );

  const statButton = (unit: UnitInstance, tone: string) => {
    const name = t(UNIT_MAP[unit.definitionId]!.nameKey);
    return (
      <button type="button" data-stats={unit.instanceId} aria-label={t('sheet.unit', { name })} onClick={() => EventBus.emit('stats:requested', { unitId: unit.instanceId })} className="min-w-0 flex-1 text-left">
        <span className={`block truncate font-semibold underline decoration-sky-400/70 decoration-dotted underline-offset-2 ${tone}`}>{name}</span>
        <span className="text-amber-300">{marksOf(unit)}</span>
      </button>
    );
  };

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
              {shop.freeRerolls ? t('shop.rerollFree', { count: shop.freeRerolls }) : t('shop.rerollCost', { cost: rerollPrice(shop, SHOP_CONFIG) })}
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

        {hasSavings && (
          <p id="shop-savings" className="text-[11px] text-amber-100">
            {t('shop.savings', { gold, saved })}
            {saved < ECONOMY_CONFIG.interest.max && ` (${t('shop.savings.more', { more: per - (gold % per), next: saved + ECONOMY_CONFIG.interest.gold })})`}
          </p>
        )}

        <WantedUnits pinned={pinned} rule={rule} />

        {/* 5 Shop Unit Cards */}
        <div className="grid grid-cols-1 gap-1.5 overflow-y-auto pr-0.5">
          {shop.slots.map((slot) => {
            const def = slot.unitId ? UNIT_MAP[slot.unitId] : undefined;
            const ownedOneStar = slot.unitId ? oneStarCounts.get(slot.unitId) ?? 0 : 0;
            const mergeReady = !slot.sold && ownedOneStar >= 2;
            const eater = slot.unitId && hungryOf(roster, slot.unitId, UNIT_MAP, SHOP_CONFIG.awakening);
            const hungry = eater ? awakeningOf(eater, UNIT_MAP, SHOP_CONFIG.awakening) : null;
            const benchFullNonMerge = bench.length >= SHOP_CONFIG.benchCapacity && !mergeReady && !hungry;
            const isWanted = !slot.sold && slot.unitId !== null && pinned.includes(slot.unitId);
            const isPlanned = !slot.sold && slot.unitId !== null && planned.includes(slot.unitId);
            const price = slot.unitId ? priceOf(slot.unitId, roster, UNIT_MAP, SHOP_CONFIG) : 0;
            const canBuy = !slot.sold && !!def && gold >= price && !benchFullNonMerge;

            return (
              <div key={slot.slotIndex} className="flex gap-1.5">
              <button
                id={`btn-shop-slot-${slot.slotIndex}`}
                type="button"
                disabled={!canBuy}
                onClick={() => handleBuy(slot.slotIndex)}
                className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition ${
                  slot.sold
                    ? 'border-[#1e293b] bg-[#0f172a]/70 opacity-50 cursor-not-allowed'
                    : mergeReady
                      ? 'border-amber-400 bg-amber-500/15 hover:bg-amber-500/25'
                      : isWanted
                        ? `border-pink-400 bg-pink-500/15 ${canBuy ? 'hover:bg-pink-500/25' : 'opacity-75'}`
                      : isPlanned
                        ? `border-violet-400 bg-violet-500/15 ${canBuy ? 'hover:bg-violet-500/25' : 'opacity-75'}`
                      : def?.cost === RAREST_COST
                        ? `border-orange-400 bg-gradient-to-r from-orange-500/25 to-pink-500/15 ${canBuy ? '' : 'opacity-75'}`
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
                      {isWanted && (
                        <span className="shrink-0 rounded bg-pink-400 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">{t('shop.pinned')}</span>
                      )}
                      {isPlanned && !isWanted && (
                        <span className="shrink-0 rounded bg-violet-400 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">{t('plan.badge')}</span>
                      )}
                      {!slot.sold && hungry && (
                        <span className="shrink-0 rounded bg-gradient-to-r from-amber-300 to-pink-300 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-950">
                          {hungry.fed + 1 >= hungry.needed ? t('awake.last') : t('awake.badge', { fed: hungry.fed, needed: hungry.needed })}
                        </span>
                      )}
                      {!slot.sold && !hungry && ownedOneStar > 0 && (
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
                    {!slot.sold && def?.cost === RAREST_COST && (
                      <p className="mt-1 text-[10px] leading-snug text-orange-200">{t(def.passive?.descriptionKey ?? def.ultimate.descriptionKey)}</p>
                    )}
                  </div>
                </div>

                {!slot.sold && (
                  <span className="shrink-0 rounded-lg bg-amber-400/15 px-2 py-1 text-[11px] font-bold text-amber-300">
                    {price}v
                  </span>
                )}
              </button>
              {!slot.sold && (
                <button
                  type="button"
                  id={`btn-shop-lock-${slot.slotIndex}`}
                  aria-pressed={slot.locked === true}
                  aria-label={t(slot.locked ? 'shop.unlock' : 'shop.lock')}
                  onClick={() => EventBus.emit('shop:lockToggled', { slotIndex: slot.slotIndex })}
                  className={`flex w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                    slot.locked ? 'border-sky-400 bg-sky-500/25 text-sky-200' : 'border-[#24324f] bg-[#162038] text-slate-400'
                  }`}
                >
                  <LockIcon closed={slot.locked === true} />
                </button>
              )}
              </div>
            );
          })}
        </div>

        {/* Roster Deploy / Bench & Sell Strip */}
        <div className="space-y-2 border-t border-[#24324f] pt-2 overflow-y-auto max-h-48 pr-0.5">
          {canTradeAny && <p className="text-[10px] text-sky-200">{t('shop.trade.left', { count: runState.trades ?? 0 })}</p>}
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
                    {statButton(unit, 'text-slate-100')}
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleDeploy(unit.instanceId)}
                        className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-slate-200 hover:bg-slate-700"
                      >
                        {t('shop.bench')}
                      </button>
                      {tradeButton(unit)}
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
                      {statButton(unit, 'text-slate-200')}
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleDeploy(unit.instanceId)}
                          className="rounded bg-emerald-900/80 px-1.5 py-0.5 text-[9px] text-emerald-200 hover:bg-emerald-800"
                        >
                          {t('shop.deploy')}
                        </button>
                        {tradeButton(unit)}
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
