import React from 'react';
import { t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** How close the lava is, or how long it still sleeps. */
export function LavaChip(): React.ReactElement | null {
  const lava = useGameStore((s) => s.lava);
  if (!lava) return null;
  const { sec, meters, isNear } = lava;
  return (
    <span
      id="lava-chip"
      aria-label={sec > 0 ? t('lava.sleeps', { sec }) : t('lava.behind', { meters })}
      className={`flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${isNear ? 'bg-red-500/40 text-red-50' : 'bg-orange-400/20 text-orange-100'}`}
    >
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M1 14 6 6h4l5 8" />
        <path d="M8 6V1.5M4.5 4 3.5 2M11.5 4l1-2" />
      </svg>
      {sec > 0 ? t('tide.sec', { sec }) : t('lava.meters', { meters })}
    </span>
  );
}
