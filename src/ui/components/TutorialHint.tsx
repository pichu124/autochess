import React, { useEffect } from 'react';
import { getTutorialStep } from '../../core/tutorial';
import { TUTORIAL_STEPS, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** One hint at a time; it moves on when the player does the thing, so it never blocks play. */
export function TutorialHint(): React.ReactElement | null {
  const done = useGameStore((s) => s.saveState.tutorialDone);
  const seen = useGameStore((s) => s.tutorialSeen);
  const fighting = useGameStore((s) => s.combatStatus.active);
  const skipTutorial = useGameStore((s) => s.knowEverything);

  const step = done ? null : getTutorialStep(TUTORIAL_STEPS, seen);
  // The squad board stays closed during a fight.
  const lesson = !step || (step.signal === 'arranged' && fighting) ? undefined : step.signal;
  // The button the lesson is about lights up, see index.css.
  useEffect(() => {
    if (lesson) document.body.dataset['lesson'] = lesson;
    return () => void delete document.body.dataset['lesson'];
  }, [lesson]);
  if (!step || !lesson) return null;

  return (
    <div
      id="tutorial-hint"
      role="status"
      className="pointer-events-auto rounded-xl border border-sky-400/60 bg-[#0c1a30]/95 p-2.5 shadow-lg"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold text-sky-300">
          {t('tutorial.step', {
            step: TUTORIAL_STEPS.indexOf(step) + 1,
            total: TUTORIAL_STEPS.length,
          })}
        </span>
        <button
          type="button"
          id="btn-tutorial-skip"
          onClick={skipTutorial}
          className="-my-1 rounded px-2 py-1 text-[11px] font-semibold text-slate-300 hover:text-slate-50"
        >
          {t('tutorial.skip')}
        </button>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-100">{t(step.textKey)}</p>
    </div>
  );
}
