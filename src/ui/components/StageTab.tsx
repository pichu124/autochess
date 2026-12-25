import React from 'react';
import { isStageUnlocked } from '../../core/progression';
import { STAGES, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

export function StageTab(): React.ReactElement {
  const highestStageCleared = useGameStore((s) => s.saveState.highestStageCleared);
  const currentStageId = useGameStore((s) => s.runState?.stageId);
  const startStage = useGameStore((s) => s.startStage);

  return (
    <div className="space-y-2 overflow-y-auto">
      <p className="text-[11px] text-slate-400">{t('stage.restartHint')}</p>

      {STAGES.map((stage) => {
        const unlocked = isStageUnlocked(stage.index, highestStageCleared);
        const isCurrent = stage.id === currentStageId;

        return (
          <div
            key={stage.id}
            className={`space-y-2 rounded-xl border bg-[#121a2d] p-3 ${
              isCurrent ? 'border-violet-400/60' : 'border-[#24324f]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-50">
                {stage.index}. {t(stage.nameKey)}
              </h3>
              {stage.index <= highestStageCleared && (
                <span className="shrink-0 text-[10px] font-semibold text-emerald-300">
                  {t('stage.cleared')}
                </span>
              )}
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">{t(stage.descriptionKey)}</p>
            <button
              type="button"
              id={`btn-start-${stage.id}`}
              disabled={!unlocked}
              onClick={() => startStage(stage.id)}
              className="w-full rounded-lg bg-amber-400 py-2 text-xs font-bold text-slate-950 transition enabled:hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
            >
              {!unlocked
                ? t('stage.locked', { index: stage.index - 1 })
                : isCurrent
                  ? t('stage.current')
                  : t('stage.start')}
            </button>
          </div>
        );
      })}
    </div>
  );
}
