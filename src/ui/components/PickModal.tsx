import React from 'react';
import { ECONOMY_CONFIG, SHOP_CONFIG, SYNERGY_MAP, UNIT_MAP, t } from '../../data';
import { hungryOf } from '../../core/awakening';
import { EventBus } from '../../game/EventBus';
import { gearName } from '../gearText';
import { useGameStore } from '../store/useGameStore';
import { GearIcon } from './GearTray';
import { SpriteArt } from './SpriteArt';

/** Heroes that offer to join for free; the game waits. */
export function PickModal(): React.ReactElement | null {
  const offers = useGameStore((s) => s.pickOffers);
  const roster = useGameStore((s) => s.runState?.roster);
  if (!offers || !roster) return null;
  const isFull = roster.filter(({ deployed }) => !deployed).length >= SHOP_CONFIG.benchCapacity;

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="pick-title" className="w-full max-w-[350px] space-y-3 rounded-2xl border border-emerald-400/50 bg-[#121a2d] p-4 shadow-2xl">
        <div className="text-center">
          <h2 id="pick-title" className="text-lg font-extrabold tracking-tight text-emerald-200">
            {t('pick.title')}
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">{t(isFull ? 'pick.full' : 'pick.subtitle')}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {offers.map(({ unitId, gearId }) => {
            const def = UNIT_MAP[unitId];
            if (!def) return null;
            const owned = roster.filter((unit) => unit.definitionId === unitId && unit.star === 1).length;
            const merges = owned >= 2 || hungryOf(roster, unitId, UNIT_MAP, SHOP_CONFIG.awakening) !== null;
            return (
              <button
                key={unitId}
                type="button"
                data-pick={unitId}
                disabled={isFull && !merges}
                onClick={() => EventBus.emit('pick:selected', { unitId })}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border p-2 transition disabled:opacity-40 ${
                  merges ? 'border-amber-400 bg-amber-500/15' : 'border-[#334155] bg-[#162038] hover:border-emerald-300 hover:bg-[#1e2d4f]'
                }`}
              >
                <SpriteArt artKey={def.visual.textureKey} color={def.visual.primaryColor} className="h-16 w-16" />
                <span className="w-full truncate text-center text-[13px] font-bold text-slate-50">{t(def.nameKey)}</span>
                <span className="flex flex-wrap justify-center gap-1">
                  {[...def.origins, ...def.classes].map((id) => (
                    <span key={id} className="rounded bg-[#0f172a] px-1.5 py-0.5 text-[9px] font-medium" style={{ color: SYNERGY_MAP[id]?.color }}>
                      {t(SYNERGY_MAP[id]?.nameKey ?? id)}
                    </span>
                  ))}
                </span>
                <span className="flex items-center gap-1 text-[10px] text-sky-100">
                  <GearIcon id={gearId} className="h-5 w-5" />
                  {gearName(gearId)}
                </span>
                {(merges || owned > 0) && <span className="text-[10px] font-bold text-amber-200">{merges ? t('pick.merge') : t('pick.owned', { count: owned })}</span>}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          id="btn-pick-gold"
          onClick={() => EventBus.emit('pick:selected', { unitId: null })}
          className="w-full rounded-xl border border-amber-400/50 bg-amber-500/15 py-2.5 text-[13px] font-bold text-amber-100"
        >
          {t('pick.gold', { gold: ECONOMY_CONFIG.pick.goldInstead })}
        </button>
      </div>
    </div>
  );
}
