import React from 'react';
import { EVOLUTIONS, UNIT_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { describeWay, wayName } from '../gearText';
import { useGameStore } from '../store/useGameStore';
import { UnitPortrait } from './BondPanel';

const TONES = [
  { frame: 'border-sky-400/70 bg-[#10243f] hover:bg-[#17335a]', name: 'text-sky-200', dot: 'bg-sky-300' },
  { frame: 'border-rose-400/70 bg-[#331627] hover:bg-[#472038]', name: 'text-rose-200', dot: 'bg-rose-300' },
] as const;

/** What the two ways of a unit bring. A tap chooses when `onPick` is given. */
export function EvolutionWays({ unitId, onPick }: { unitId: string; onPick?: (wayId: string) => void }): React.ReactElement {
  return (
    <div className="grid grid-cols-2 gap-2">
      {(EVOLUTIONS[unitId] ?? []).map((way, i) => {
        const tone = TONES[i % TONES.length]!;
        return (
          <button
            key={way.id}
            type="button"
            data-way={way.id}
            disabled={!onPick}
            onClick={() => onPick?.(way.id)}
            className={`flex flex-col gap-1.5 rounded-xl border p-2.5 text-left transition ${tone.frame}`}
          >
            <span className="relative mx-auto grid h-20 w-20 place-items-center">
              <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${way.color} 0%, transparent 70%)` }} />
              <UnitPortrait unit={UNIT_MAP[unitId]!} star={3} className="relative h-16 w-16" />
            </span>
            <span className={`text-sm font-extrabold leading-tight ${tone.name}`}>{wayName(unitId, way.id)}</span>
            {describeWay(unitId, way).map((line) => (
              <span key={line} className="flex gap-1.5 text-[11px] leading-snug text-slate-100">
                <span className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${tone.dot}`} />
                {line}
              </span>
            ))}
          </button>
        );
      })}
    </div>
  );
}

/** A unit has reached 3 stars; the game waits for its way. */
export function EvolutionModal(): React.ReactElement | null {
  const evolving = useGameStore((s) => s.evolving);
  const unit = evolving && UNIT_MAP[evolving.definitionId];
  if (!unit) return null;
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="evolution-title"
        className="w-full max-w-[360px] space-y-3 rounded-2xl border border-amber-300/60 bg-[#121a2d] p-4 shadow-2xl"
      >
        <div className="text-center">
          <h2 id="evolution-title" className="text-lg font-extrabold tracking-tight text-amber-200">
            {t('evolution.title')}
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">{t('evolution.subtitle', { unit: t(unit.nameKey) })}</p>
        </div>
        <EvolutionWays unitId={unit.id} onPick={(wayId) => EventBus.emit('evolution:selected', { unitId: evolving.instanceId, wayId })} />
      </div>
    </div>
  );
}
