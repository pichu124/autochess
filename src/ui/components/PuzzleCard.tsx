import React from 'react';
import { puzzleOfDay, triesLeftFor } from '../../core/puzzle';
import { getDayKey } from '../../core/quests';
import { PUZZLE_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** How each try went, one square a try. */
export function PuzzleMarks({ marks }: { marks: readonly boolean[] }): React.ReactElement {
  return (
    <span className="flex gap-1">
      {Array.from({ length: PUZZLE_CONFIG.tries }, (_, i) => (
        <span key={i} title={t('puzzle.try', { n: i + 1 })} className={`h-5 w-5 rounded ${marks[i] === undefined ? 'border border-dashed border-slate-500' : marks[i] ? 'bg-emerald-400' : 'bg-rose-500'}`} />
      ))}
    </span>
  );
}

export function PuzzleCard(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const openPuzzle = useGameStore((s) => s.openPuzzle);
  const dayKey = getDayKey(Date.now());
  const { marks, streak } = puzzleOfDay(saveState, dayKey);
  const [first = 0, second = 0, third = 0] = PUZZLE_CONFIG.gems;
  return (
    <div id="puzzle-card" className="space-y-2 rounded-xl border border-sky-400/50 bg-[#0f1f3a] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('puzzle.title')}</h3>
        <PuzzleMarks marks={marks} />
      </div>
      <p className="text-[11px] leading-relaxed text-slate-200">{t('puzzle.hint')}</p>
      <p className="text-[11px] font-semibold text-teal-300">
        {t('puzzle.prizes', { first, second, third })}
        {streak > 1 && ` · ${t('puzzle.streak', { days: streak })}`}
      </p>
      <button type="button" id="btn-puzzle-open" onClick={openPuzzle} className="min-h-[44px] w-full rounded-lg bg-sky-400 text-xs font-bold text-slate-950 transition hover:bg-sky-300">
        {t(triesLeftFor(saveState, dayKey, PUZZLE_CONFIG) > 0 ? 'puzzle.open' : 'puzzle.see')}
      </button>
    </div>
  );
}
