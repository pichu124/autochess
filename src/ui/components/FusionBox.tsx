import React, { useEffect, useState } from 'react';
import { fusionMates } from '../../core/fusion';
import type { UnitInstance } from '../../core/types';
import { UNION_CONFIG, UNIT_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { UnitPortrait } from './BondPanel';

const nameOf = (id: string) => t(UNIT_MAP[id]!.nameKey);
const skillOf = (id: string) => t(UNIT_MAP[id]!.ultimate.nameKey);

/** Lets the chosen hero take in another one of two stars. */
export function FusionBox({ unit }: { unit: UnitInstance }): React.ReactElement | null {
  const isOpen = useGameStore((s) => s.saveState.highestStageCleared >= UNION_CONFIG.unlockStage);
  const runState = useGameStore((s) => s.runState);
  const [mateId, setMateId] = useState<string | null>(null);
  useEffect(() => setMateId(null), [unit.instanceId]);

  const box = 'space-y-2 rounded-xl border border-fuchsia-400/60 bg-[#271636] p-2.5 text-[11px] leading-snug text-slate-200';
  if (unit.fused) {
    return (
      <p id="fused-with" className={box}>
        {t('fusion.fused', { name: nameOf(unit.fused), skill: skillOf(unit.fused) })}
      </p>
    );
  }
  const mates = isOpen && runState && !runState.hasFused ? fusionMates(runState.roster, unit.instanceId, UNION_CONFIG) : [];
  if (mates.length === 0) return null;
  const mate = mates.find(({ instanceId }) => instanceId === mateId);
  const { hpPct = 0, atkPct = 0 } = UNION_CONFIG.modifiers;
  return (
    <div id="fusion-box" className={box}>
      <p className="text-xs font-bold text-fuchsia-200">{t('fusion.title')}</p>
      <p>{t('fusion.hint', { name: nameOf(unit.definitionId) })}</p>
      <div className="flex gap-1.5">
        {mates.map(({ instanceId, definitionId, star }) => (
          <button
            key={instanceId}
            type="button"
            data-mate={instanceId}
            aria-label={nameOf(definitionId)}
            aria-pressed={instanceId === mateId}
            onClick={() => setMateId(instanceId)}
            className={`rounded-lg border p-1 ${instanceId === mateId ? 'border-fuchsia-300 bg-fuchsia-500/30' : 'border-[#334155] bg-[#0f172a]'}`}
          >
            <UnitPortrait unit={UNIT_MAP[definitionId]!} star={star} className="h-11 w-11" />
          </button>
        ))}
      </div>
      {mate && (
        <>
          <p className="font-semibold text-fuchsia-100">{t('fusion.gain', { skill: skillOf(mate.definitionId), hp: hpPct, atk: atkPct })}</p>
          <button
            type="button"
            id="btn-fuse"
            onClick={() => EventBus.emit('fusion:requested', { keepId: unit.instanceId, giveId: mate.instanceId })}
            className="min-h-[44px] w-full rounded-lg bg-fuchsia-500 text-xs font-bold text-white"
          >
            {t('fusion.go', { name: nameOf(mate.definitionId) })}
          </button>
        </>
      )}
    </div>
  );
}
