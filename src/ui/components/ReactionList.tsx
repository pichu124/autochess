import React from 'react';
import type { MarkElement } from '../../core/types';
import { REACTION_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

function Mark({ element, hidden }: { element: MarkElement; hidden: boolean }): React.ReactElement {
  if (hidden) return <span className="flex h-7 min-w-[44px] items-center justify-center rounded-full bg-[#0b101d] text-sm font-bold text-slate-500">?</span>;
  return (
    <span
      className="flex h-7 min-w-[44px] items-center justify-center rounded-full border bg-[#0b101d] px-2 text-[11px] font-bold"
      style={{ borderColor: REACTION_CONFIG.elements[element], color: REACTION_CONFIG.elements[element] }}
    >
      {t(`element.${element}`)}
    </span>
  );
}

/** What two elements do together. Those not seen yet only show one of the two. */
export function ReactionList(): React.ReactElement {
  const found = useGameStore((s) => s.saveState.reactionsFound);
  const { reactions, foundGold } = REACTION_CONFIG;
  return (
    <section id="reaction-list" className="space-y-1.5">
      <h3 className="pt-1 text-sm font-bold text-slate-50">{t('reaction.title', { found: found.length, total: reactions.length })}</h3>
      <p className="text-[11px] text-slate-400">{t('reaction.how', { gold: foundGold })}</p>
      {reactions.map(({ id, of: [first, second], color }) => {
        const isFound = found.includes(id);
        return (
          <div
            key={id}
            className={`flex items-center gap-2 rounded-lg border p-2 ${isFound ? 'bg-[#162038]' : 'border-dashed border-[#24324f] bg-[#0f172a]'}`}
            style={isFound ? { borderColor: color } : undefined}
          >
            <span className="flex shrink-0 items-center gap-1 text-slate-400">
              <Mark element={first} hidden={false} />+<Mark element={second} hidden={!isFound} />
            </span>
            <span className="min-w-0 flex-1 text-[11px] leading-snug">
              <span className={`block text-xs font-bold ${isFound ? 'text-slate-50' : 'text-slate-400'}`}>{isFound ? t(`reaction.${id}.name`) : '???'}</span>
              <span className={isFound ? 'text-slate-300' : 'text-slate-400'}>
                {isFound ? t(`reaction.${id}.desc`) : t('reaction.hint', { element: t(`element.${first}`) })}
              </span>
            </span>
          </div>
        );
      })}
    </section>
  );
}
