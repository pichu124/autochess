import React from 'react';
import { nextNewFeature } from '../../core/features';
import { FEATURES, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** Introduces what has just opened. It waits for a tap but does not stop the game. Fights come first. */
export function FeatureCard(): React.ReactElement | null {
  const saveState = useGameStore((s) => s.saveState);
  const seeFeature = useGameStore((s) => s.seeFeature);
  const isFighting = useGameStore((s) => s.combatStatus.active);
  const feature = nextNewFeature(saveState, FEATURES);
  if (!feature || isFighting) return null;

  return (
    <div
      id="feature-card"
      role="status"
      className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-amber-300/70 bg-[#2a200c]/95 p-2.5 shadow-lg"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold text-amber-300">{t('feature.new', { name: t(`feature.${feature.id}.name`) })}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-100">{t(`feature.${feature.id}.text`)}</p>
      </div>
      <button
        type="button"
        id="btn-feature-ok"
        onClick={() => seeFeature(feature.id)}
        className="min-h-[40px] shrink-0 rounded-lg bg-amber-400 px-3 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
      >
        {t('feature.ok')}
      </button>
    </div>
  );
}
