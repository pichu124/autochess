import React from 'react';
import { pathOf, stepsOpen } from '../../core/paths';
import { PATH_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** The two ways of one Commander. Steps open by winning with them, and count for both. */
export function PathPicker({ commanderId, color }: { commanderId: string; color: string }): React.ReactElement | null {
  const saveState = useGameStore((s) => s.saveState);
  const choose = useGameStore((s) => s.choosePath);
  const paths = PATH_CONFIG.commanders[commanderId];
  if (!paths) return null;
  const points = saveState.pathPoints[commanderId] ?? 0;
  const open = stepsOpen(saveState, commanderId, PATH_CONFIG);
  const walked = pathOf(saveState, commanderId, PATH_CONFIG);
  const next = PATH_CONFIG.points[open];
  const from = PATH_CONFIG.points[open - 1] ?? 0;

  return (
    <div id="path-picker" className="space-y-1.5">
      <p className="text-[11px] text-slate-300">
        <b className="text-slate-100">{t('path.title')}</b>{' '}
        {next !== undefined ? t('path.next', { step: open + 1, points: next - points }) : t('path.done')}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#24324f]">
        <div className="h-full rounded-full" style={{ backgroundColor: color, width: `${next === undefined ? 100 : ((points - from) / (next - from)) * 100}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {paths.map((path) => {
          const isWalked = path.id === walked?.id;
          return (
            <button
              key={path.id}
              type="button"
              id={`btn-path-${path.id}`}
              aria-pressed={isWalked}
              onClick={() => choose(commanderId, path.id)}
              className={`flex flex-col rounded-lg border p-2 text-left ${isWalked ? 'bg-[#1e2c4d]' : 'border-[#334155] bg-[#162038]'}`}
              style={isWalked ? { borderColor: color } : undefined}
            >
              <span className="text-xs font-bold text-slate-50">{t(`path.${path.id}.name`)}</span>
              <span className="text-[10px] leading-snug text-slate-400">{t(`path.${path.id}.desc`)}</span>
              <ol className="mt-1.5 space-y-1">
                {path.steps.map((_, i) => (
                  <li key={i} className={`flex gap-1.5 text-[11px] leading-snug ${i < open ? 'text-slate-100' : 'text-slate-500'}`}>
                    <span className="font-bold" style={i < open ? { color } : undefined}>{i + 1}</span>
                    {t(`path.${path.id}.${i + 1}`)}
                  </li>
                ))}
              </ol>
            </button>
          );
        })}
      </div>
    </div>
  );
}
