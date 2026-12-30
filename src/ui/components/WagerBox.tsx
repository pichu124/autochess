import React from 'react';
import { stakeFor, wagerPrize } from '../../core/wager';
import type { ScoutReport, WagerOffer } from '../../core/types';
import { WAGER_CONFIG, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';

const words = ({ kind, seconds = 0 }: WagerOffer) => t(`wager.${kind}`, { sec: seconds, pct: WAGER_CONFIG.unhurtPct });

/** Bets on the fight at the camp that is looked at. */
export function WagerBox({ campId, offers }: NonNullable<ScoutReport['wagers']>): React.ReactElement | null {
  const runState = useGameStore((s) => s.runState);
  if (!runState) return null;
  const { gold, wager, clearedCampIds } = runState;
  const stake = stakeFor(Infinity, clearedCampIds.length, WAGER_CONFIG)!;
  const isPoor = gold < stake;
  return (
    <div id="wager-box" className="space-y-1.5 rounded-xl border border-amber-400/60 bg-[#2a200f] px-3 py-2">
      <p className="text-[13px] font-bold text-amber-200">{t('wager.title')}</p>
      {wager ? (
        <p id="wager-placed" className="text-[11px] font-semibold leading-snug text-slate-100">
          {wager.campId === campId ? t('wager.placed', { stake: wager.stake, bet: words(wager), prize: wagerPrize(wager, WAGER_CONFIG) }) : t('wager.other')}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-1.5">
          {offers.map((offer) => (
            <button
              key={offer.kind}
              type="button"
              data-wager={offer.kind}
              disabled={isPoor}
              onClick={() => EventBus.emit('wager:requested', { ...offer, campId })}
              className="min-h-[56px] rounded-lg border border-amber-300/60 bg-amber-400/15 px-2 py-1.5 text-left disabled:opacity-45"
            >
              <span className="block text-[12px] font-bold leading-tight text-slate-50">{words(offer)}</span>
              <span className="mt-0.5 block text-[10px] font-semibold text-amber-200">{t('wager.offer', { stake, prize: wagerPrize({ ...offer, stake }, WAGER_CONFIG) })}</span>
            </button>
          ))}
        </div>
      )}
      {isPoor && !wager && <p className="text-[11px] text-slate-300">{t('wager.poor', { stake })}</p>}
    </div>
  );
}

/** Keeps the bet in sight during its fight. */
export function WagerPill(): React.ReactElement | null {
  const wager = useGameStore((s) => s.runState?.wager);
  const left = useGameStore((s) => s.wagerLeft);
  const isFighting = useGameStore((s) => s.combatStatus.active && s.combatStatus.campId === wager?.campId);
  if (!wager || !isFighting) return null;
  const isTimed = wager.kind === 'fast' && left !== null;
  return (
    <div id="wager-pill" className="rounded-full border border-amber-400/60 bg-[#2a200f]/90 px-3 py-1 text-[11px] font-bold text-amber-200 shadow">
      {isTimed ? (left > 0 ? t('wager.left', { sec: left }) : t('wager.late')) : t('wager.running', { bet: words(wager) })}
    </div>
  );
}
