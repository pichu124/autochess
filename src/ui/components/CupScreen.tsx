import React, { useState } from 'react';
import { COMBAT_GRID_COLS, COMBAT_GRID_ROWS } from '../../core/combat';
import { cupArmy, cupBuy, cupLevelPrice, cupLevelUp, cupPlace, cupReroll, cupSell, cupSlots, livingRivals } from '../../core/cup';
import { priceOf } from '../../core/shop';
import { calculateSynergies } from '../../core/synergy';
import type { CupState, CupTeam, UnitInstance } from '../../core/types';
import { CUP_CONFIG, CUP_CONTENT, SHOP_CONFIG, SYNERGIES, SYNERGY_MAP, UNIT_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { Faces } from './ArmyCard';
import { SpriteArt } from './SpriteArt';

const CELLS = Array.from({ length: COMBAT_GRID_COLS * COMBAT_GRID_ROWS }, (_, i) => ({ col: i % COMBAT_GRID_COLS, row: Math.floor(i / COMBAT_GRID_COLS) }));
const FACES = Object.fromEntries(CUP_CONFIG.rivals.map(({ id, face }) => [id, face]));
const button = 'min-h-[44px] rounded-xl border px-2 text-xs font-bold transition disabled:opacity-40';

function Face({ unitId, star, className }: { unitId: string; star?: 1 | 2 | 3; className: string }): React.ReactElement {
  const { visual } = UNIT_MAP[unitId]!;
  return <SpriteArt artKey={visual.textureKey} color={visual.primaryColor} star={star} className={`${className} pointer-events-none`} />;
}

function Hero({ unit }: { unit: UnitInstance }): React.ReactElement {
  return (
    <>
      <Face unitId={unit.definitionId} star={unit.star} className="h-10 w-10" />
      <span className="-mt-1 text-[10px] leading-none text-amber-300">{'★'.repeat(unit.star)}</span>
    </>
  );
}

/** Everybody still in the cup, with the health they have left. */
function Table({ cup }: { cup: CupState }): React.ReactElement {
  const chip = (team: CupTeam, name: string, face: React.ReactNode, isFoe: boolean) => (
    <li key={team.id} title={name} className={`flex flex-col items-center rounded-lg border px-0.5 py-1 ${team.hp <= 0 ? 'border-transparent opacity-30' : isFoe ? 'border-rose-400 bg-rose-500/20' : 'border-[#24324f] bg-[#0f172a]'}`}>
      {face}
      <span className="mt-0.5 h-1 w-8 overflow-hidden rounded bg-slate-800">
        <span className={`block h-full ${team.id === 'me' ? 'bg-emerald-400' : 'bg-rose-400'}`} style={{ width: `${(100 * team.hp) / CUP_CONFIG.hp}%` }} />
      </span>
      <span className="text-[10px] font-semibold text-slate-200">{team.hp}</span>
    </li>
  );
  return (
    <ul id="cup-table" className="grid grid-cols-8 gap-1">
      {chip(cup.me, t('cup.me'), <span className="flex h-8 items-center text-[11px] font-extrabold text-emerald-300">{t('cup.me')}</span>, false)}
      {cup.rivals.map((rival) => chip(rival, t(`cup.rival.${rival.id}`), <Face unitId={FACES[rival.id]!} className="h-8 w-8" />, rival.id === cup.foe))}
    </ul>
  );
}

function Finish({ cup, place }: { cup: CupState; place: number }): React.ReactElement {
  const gems = useGameStore((s) => s.cupGems);
  const { startCup, leaveCup } = useGameStore.getState();
  return (
    <div id="cup-finish" className="m-auto flex w-full max-w-[320px] flex-col gap-3 text-center">
      <h2 className={`text-2xl font-extrabold ${place === 1 ? 'text-amber-300' : 'text-slate-100'}`}>{t(place === 1 ? 'cup.champion' : 'cup.placed', { place })}</h2>
      <p className="text-sm text-slate-300">{t('cup.rounds', { rounds: cup.round - 1 })}</p>
      <div className="flex justify-center rounded-xl border border-[#24324f] bg-[#0f172a] p-3">
        <Faces army={cupArmy(cup.me, CUP_CONTENT)} />
      </div>
      <p className="text-sm font-bold text-teal-300">{gems ? t('coop.prize', { gems }) : t('coop.prize.none')}</p>
      <button type="button" id="btn-cup-again" onClick={startCup} className={`${button} border-amber-300 bg-amber-400 text-slate-950`}>
        {t('cup.again')}
      </button>
      <button type="button" id="btn-cup-leave" onClick={leaveCup} className={`${button} border-[#334155] bg-[#162038] text-slate-100`}>
        {t('cup.leave')}
      </button>
    </div>
  );
}

/** The time between two rounds: buy, line up, look at who comes next. */
export function CupScreen(): React.ReactElement | null {
  const open = useGameStore((s) => s.cupOpen);
  const cup = useGameStore((s) => s.saveState.cup);
  const [picked, setPicked] = useState<string | null>(null);
  if (!open || !cup) return null;

  const { changeCup, fightCup, leaveCup } = useGameStore.getState();
  const { me, shop, last } = cup;
  const field = me.roster.filter(({ deployed }) => deployed);
  const bench = me.roster.filter(({ deployed }) => !deployed);
  const pickedUnit = me.roster.find(({ instanceId }) => instanceId === picked);
  const price = cupLevelPrice(me, CUP_CONFIG);
  const foe = cup.rivals.find(({ id }) => id === cup.foe);
  const traits = calculateSynergies(field, UNIT_MAP, SYNERGIES).filter(({ count }) => count > 0).sort((a, b) => b.activeThreshold - a.activeThreshold || b.count - a.count);
  const change = (next: CupState) => {
    changeCup(next);
    setPicked(null);
  };

  return (
    <div id="cup-screen" role="dialog" aria-modal="true" aria-labelledby="cup-title" className="pointer-events-auto absolute inset-0 z-[45] flex flex-col gap-2 overflow-y-auto bg-[#0b101d] p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="cup-title" className="text-base font-extrabold text-amber-200">
          {t('cup.title')} · {t('cup.round', { round: cup.round })}
        </h2>
        <button type="button" id="btn-cup-close" onClick={leaveCup} className="min-h-[40px] rounded-lg border border-[#334155] bg-[#162038] px-3 text-xs font-bold text-slate-200">
          {t('cup.pause')}
        </button>
      </div>
      <Table cup={cup} />
      {cup.place !== null ? (
        <Finish cup={cup} place={cup.place} />
      ) : (
        <>
          {last && (
            <p id="cup-last" className={`text-center text-xs font-bold ${last.won ? 'text-emerald-300' : 'text-rose-300'}`}>
              {t(last.won ? 'cup.won' : 'cup.lost', { name: t(`cup.rival.${last.foe}`), damage: last.damage })}
            </p>
          )}
          {foe && (
            <div id="cup-foe" className="flex items-center gap-2 rounded-xl border border-rose-400/50 bg-[#2a1220] px-2 py-1.5">
              <p className="w-20 shrink-0 text-[11px] font-bold leading-tight text-rose-200">{t('cup.next', { name: t(`cup.rival.${foe.id}`) })}</p>
              <Faces army={cupArmy(foe, CUP_CONTENT)} />
            </div>
          )}

          <div className="grid grid-cols-4 gap-1 border-t-2 border-rose-400/40 pt-1.5">
            {CELLS.map((cell) => {
              const unit = field.find(({ gridCol, gridRow }) => gridCol === cell.col && gridRow === cell.row);
              const isPicked = unit !== undefined && unit.instanceId === picked;
              return (
                <button
                  key={`${cell.col},${cell.row}`}
                  type="button"
                  data-cup-cell={`${cell.col},${cell.row}`}
                  aria-label={t('formation.cell', { row: cell.row + 1, col: cell.col + 1 }) + (unit ? `: ${t(UNIT_MAP[unit.definitionId]!.nameKey)}` : '')}
                  onClick={() => (picked && !isPicked ? change(cupPlace(cup, picked, cell, CUP_CONTENT)) : setPicked(isPicked ? null : (unit?.instanceId ?? null)))}
                  className={`flex h-[52px] flex-col items-center justify-center rounded-lg border ${isPicked ? 'border-amber-300 bg-amber-500/20' : unit ? 'border-emerald-500/40 bg-[#1a2642]' : picked ? 'border-dashed border-sky-400/70 bg-sky-500/10' : 'border-dashed border-[#334155] bg-[#0f172a]'}`}
                >
                  {unit && <Hero unit={unit} />}
                </button>
              );
            })}
          </div>
          <div className="flex h-[40px] shrink-0 flex-wrap content-start overflow-hidden items-center gap-1">
            <span className="text-[11px] font-bold text-slate-200">{t('formation.squad', { used: field.length, max: cupSlots(me, CUP_CONFIG) })}</span>
            {traits.map(({ id, count, activeThreshold, nextThreshold }) => (
              <span key={id} className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${activeThreshold > 0 ? 'bg-amber-400/25 text-amber-200' : 'bg-slate-700/40 text-slate-400'}`}>
                {t(SYNERGY_MAP[id].nameKey)} {count}/{nextThreshold ?? activeThreshold}
              </span>
            ))}
          </div>
          <div id="cup-bench" className="grid grid-cols-8 gap-1">
            {Array.from({ length: SHOP_CONFIG.benchCapacity }, (_, i) => bench[i]).map((unit, i) => (
              <button
                key={unit?.instanceId ?? `free${i}`}
                type="button"
                aria-label={unit ? t(UNIT_MAP[unit.definitionId]!.nameKey) : t('cup.bench')}
                onClick={() => (pickedUnit?.deployed ? change(cupPlace(cup, pickedUnit.instanceId, null, CUP_CONTENT)) : setPicked(unit && unit.instanceId !== picked ? unit.instanceId : null))}
                className={`flex h-[52px] flex-col items-center justify-center rounded-lg border ${unit && unit.instanceId === picked ? 'border-amber-300 bg-amber-500/20' : 'border-[#24324f] bg-[#0f172a]'}`}
              >
                {unit && <Hero unit={unit} />}
              </button>
            ))}
          </div>

          <div className="mt-auto grid grid-cols-5 gap-1">
            {shop.slots.map(({ slotIndex, unitId, sold }) => {
              const def = unitId ? UNIT_MAP[unitId] : undefined;
              if (!def || sold) return <span key={slotIndex} className="h-[92px] rounded-lg border border-dashed border-[#24324f]" />;
              const cost = priceOf(def.id, me.roster, UNIT_MAP, SHOP_CONFIG);
              const owned = me.roster.filter(({ definitionId }) => definitionId === def.id).length;
              return (
                <button
                  key={slotIndex}
                  type="button"
                  data-cup-slot={slotIndex}
                  disabled={me.gold < cost}
                  onClick={() => change(cupBuy(cup, slotIndex, CUP_CONTENT))}
                  className={`flex h-[92px] flex-col items-center justify-between rounded-lg border p-1 disabled:opacity-45 ${owned > 0 ? 'border-amber-300 bg-amber-500/10' : 'border-[#334155] bg-[#162038]'}`}
                >
                  <Face unitId={def.id} className="h-9 w-9" />
                  <span className="line-clamp-2 text-center text-[10px] font-semibold leading-tight text-slate-100">{t(def.nameKey)}</span>
                  <span className="text-[11px] font-bold text-amber-300">{t('cup.gold', { gold: cost })}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button type="button" id="btn-cup-reroll" disabled={me.gold < shop.rerollCost} onClick={() => change(cupReroll(cup, Math.random, CUP_CONTENT))} className={`${button} border-sky-400/60 bg-sky-500/15 text-sky-100`}>
              {t('cup.reroll', { gold: shop.rerollCost })}
            </button>
            <button type="button" id="btn-cup-level" disabled={price === null || me.gold < price} onClick={() => change(cupLevelUp(cup, CUP_CONTENT))} className={`${button} border-purple-400/60 bg-purple-500/15 text-purple-100`}>
              {price === null ? t('cup.levelMax') : t('cup.level', { gold: price })}
            </button>
            <button type="button" id="btn-cup-sell" disabled={!pickedUnit} onClick={() => pickedUnit && change(cupSell(cup, pickedUnit.instanceId, CUP_CONTENT))} className={`${button} border-rose-400/60 bg-rose-500/15 text-rose-100`}>
              {t('cup.sell')}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span id="cup-gold" className="shrink-0 rounded-xl bg-amber-400/20 px-3 py-3 text-sm font-extrabold text-amber-200">{t('cup.gold', { gold: me.gold })}</span>
            <button type="button" id="btn-cup-fight" disabled={field.length === 0} onClick={fightCup} className={`${button} flex-1 border-amber-300 bg-amber-400 text-sm text-slate-950`}>
              {t('cup.fight', { left: livingRivals(cup).length })}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
