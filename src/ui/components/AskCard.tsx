import React, { useState } from 'react';
import { afterQuestion, questionFor } from '../../core/ask';
import { statPlace } from '../../core/stats';
import { ASK_CONFIG, CLOUD_CONFIG, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';

/** One question at the end of a run, now and then. */
export function AskCard(): React.ReactElement | null {
  const saveState = useGameStore((s) => s.saveState);
  const runState = useGameStore((s) => s.runState);
  const [isThanked, setThanked] = useState(false);
  if (!CLOUD_CONFIG.ask || !runState) return null;
  if (isThanked) return <p id="ask-thanks" className="rounded-xl bg-teal-400/10 p-2.5 text-xs font-semibold text-teal-200">{t('ask.thanks')}</p>;
  const question = questionFor(saveState, statPlace(runState), ASK_CONFIG);
  if (!question) return null;
  const close = () => useGameStore.getState().commitSave(afterQuestion(saveState));
  const answer = (choice: string) => {
    EventBus.emit('ask:answered', { answer: choice });
    setThanked(true);
    close();
  };

  return (
    <div id="ask-card" className="space-y-2 rounded-xl border border-teal-300/40 bg-teal-400/10 p-2.5 text-xs">
      <p className="font-bold text-teal-100">{t(`ask.${question.id}`)}</p>
      <div className={`grid gap-1.5 ${question.answers.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {question.answers.map((choice) => (
          <button
            key={choice}
            type="button"
            data-answer={choice}
            onClick={() => answer(choice)}
            className="min-h-[40px] rounded-lg border border-teal-300/50 bg-[#10283a] px-1 font-bold leading-tight text-teal-50"
          >
            {t(`ask.answer.${choice}`)}
          </button>
        ))}
      </div>
      <button type="button" id="btn-ask-skip" onClick={close} className="min-h-[28px] w-full text-[11px] text-slate-400 underline">
        {t('ask.skip')}
      </button>
    </div>
  );
}
