import React from 'react';
import type { DraftOption } from '../../core/types';
import { t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';

export function LevelUpModal(): React.ReactElement | null {
  const draftOptions = useGameStore((s) => s.draftOptions);
  const runState = useGameStore((s) => s.runState);

  if (!draftOptions || draftOptions.length === 0) return null;

  const handleSelect = (option: DraftOption) => {
    EventBus.emit('draft:selected', { option });
  };

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[330px] space-y-3 rounded-2xl border border-amber-400/50 bg-[#121a2d] p-4 shadow-2xl">
        <div className="text-center">
          <h2 className="text-lg font-extrabold tracking-tight text-amber-300">
            {t('draft.title', { level: runState?.runLevel ?? 2 })}
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">{t('draft.subtitle')}</p>
        </div>

        <div className="space-y-2">
          {draftOptions.map((option, idx) => {
            const currentSkillLv =
              option.kind === 'skill_upgrade' && option.skillId
                ? runState?.skillLevels[option.skillId] ?? 1
                : null;
            const badgeColor =
              option.kind === 'skill_twist'
                ? 'bg-rose-500/20 text-rose-200 border-rose-400/40'
                : option.kind === 'max_slots'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                : option.kind === 'skill_upgrade'
                  ? 'bg-sky-500/20 text-sky-300 border-sky-400/40'
                  : option.kind === 'run_effect'
                    ? 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40'
                    : 'bg-amber-500/20 text-amber-200 border-amber-400/40';

            return (
              <button
                key={option.upgradeId}
                id={`btn-draft-option-${idx}`}
                type="button"
                onClick={() => handleSelect(option)}
                className="w-full rounded-xl border border-[#334155] bg-[#162038] p-3 text-left transition hover:border-amber-300 hover:bg-[#1e2d4f]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${badgeColor}`}>
                    {t(`draft.kind.${option.kind}`)}
                  </span>
                  {currentSkillLv !== null && (
                    <span className="text-[10px] font-semibold text-sky-300">
                      {t('draft.skillLevelArrow', { from: currentSkillLv, to: currentSkillLv + 1 })}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-bold text-slate-50">{t(option.nameKey)}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                  {t(option.descriptionKey)}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
