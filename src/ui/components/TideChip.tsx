import React from 'react';
import { t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** Whether the sea is in, and for how long. */
export function TideChip(): React.ReactElement | null {
  const tide = useGameStore((s) => s.tide);
  if (!tide) return null;
  const { isHigh, sec } = tide;
  return (
    <span
      id="tide-chip"
      aria-label={sec > 0 ? t(isHigh ? 'tide.high' : 'tide.low', { sec }) : t('tide.stays')}
      className={`flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${isHigh ? 'bg-cyan-400/25 text-cyan-100' : 'bg-amber-200/20 text-amber-100'}`}
    >
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M1 13c2-2 3 1.5 5 0s3 1.5 5 0 3 1 4 0" />
        <path d={isHigh ? 'M8 8V2M5 5l3-3 3 3' : 'M8 2v6M5 5l3 3 3-3'} />
      </svg>
      {sec > 0 && t('tide.sec', { sec })}
    </span>
  );
}
