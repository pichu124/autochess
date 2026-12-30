import React from 'react';
import { isFeatureOpen } from '../../core/features';
import { getDayKey } from '../../core/quests';
import { type TodayId, type TodayRow, todayList } from '../../core/today';
import { CHALLENGE_CONFIG, FEATURES, HUNT_CONFIG, JOURNEY_CONFIG, PUZZLE_CONFIG, VILLAGE_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

const CONFIG = { challenge: CHALLENGE_CONFIG, hunt: HUNT_CONFIG, journey: JOURNEY_CONFIG, village: VILLAGE_CONFIG, puzzle: PUZZLE_CONFIG };

const EDGE: Record<TodayId, string> = {
  challenge: 'border-l-cyan-400',
  puzzle: 'border-l-sky-400',
  hunt: 'border-l-purple-400',
  journey: 'border-l-emerald-400',
  village: 'border-l-amber-300',
};

function status({ id, isDone, left }: TodayRow): string {
  if (isDone) return t(`today.${id}.done`);
  return t(`today.${id}.open`, { left: left ?? 0 });
}

/** One look at what is still worth doing today; a tap goes straight there. */
export function TodayPanel(): React.ReactElement | null {
  const saveState = useGameStore((s) => s.saveState);
  const openMode = useGameStore((s) => s.openMode);
  const openVillage = useGameStore((s) => s.openVillage);
  const rows = todayList(saveState, getDayKey(Date.now()), CONFIG).filter(({ id }) => isFeatureOpen(id, saveState, FEATURES));
  if (rows.length === 0) return null;

  return (
    <section id="today-panel" className="space-y-1.5">
      <h3 className="text-sm font-bold text-slate-50">{t('today.title')}</h3>
      {[...rows].sort((a, b) => Number(a.isDone) - Number(b.isDone)).map((row) => (
        <button
          key={row.id}
          type="button"
          id={`btn-today-${row.id}`}
          onClick={() => (row.id === 'village' ? openVillage() : openMode(row.id))}
          className={`flex min-h-[48px] w-full items-center gap-2 rounded-lg border border-l-4 border-[#24324f] ${EDGE[row.id]} bg-[#121a2d] px-3 py-1.5 text-left transition hover:bg-[#1e2c4d]`}
        >
          <span className="min-w-0 flex-1">
            <span className={`block text-xs font-bold ${row.isDone ? 'text-slate-400' : 'text-slate-50'}`}>{t(`today.${row.id}`)}</span>
            <span className={`block text-[11px] ${row.isDone ? 'text-slate-500' : 'text-slate-300'}`}>{status(row)}</span>
          </span>
          {!row.isDone && row.gold !== undefined && <span className="shrink-0 text-[11px] font-semibold text-teal-300">{t('today.gold', { gold: row.gold })}</span>}
          <span aria-hidden className={`shrink-0 text-base ${row.isDone ? 'text-emerald-400' : 'text-slate-400'}`}>
            {row.isDone ? '✓' : '›'}
          </span>
        </button>
      ))}
    </section>
  );
}
