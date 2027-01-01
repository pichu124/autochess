import React, { useEffect } from 'react';
import { getTutorialStep } from '../../core/tutorial';
import { TUTORIAL_STEPS, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** One hint at a time; it moves on when the player does the thing, so it never blocks play. */
export function TutorialHint(): React.ReactElement | null {
  const done = useGameStore((s) => s.saveState.tutorialDone);
  const seen = useGameStore((s) => s.saveState.tutorialSeen);
  const moment = useGameStore(({ combatStatus, bossIntro }) => (bossIntro !== null || (combatStatus.active && combatStatus.isBoss) ? 'boss' : combatStatus.active ? 'fight' : 'walk'));
  const skipTutorial = useGameStore((s) => s.knowEverything);

  const step = done ? null : getTutorialStep(TUTORIAL_STEPS, seen, moment);
  const lesson = step?.signal;
  // The button the lesson is about lights up, see index.css.
  useEffect(() => {
    if (lesson) document.body.dataset['lesson'] = lesson;
    return () => void delete document.body.dataset['lesson'];
  }, [lesson]);
  if (!step || !lesson) return null;

  const hasKeys = window.matchMedia('(pointer: fine)').matches;
  return (
    <>
    {lesson === 'moved' && !hasKeys && (
      <svg id="tutorial-hand" viewBox="0 0 48 48" aria-hidden="true" className="lesson-hand pointer-events-none fixed bottom-[24%] left-1/2 z-20 h-16 w-16">
        <circle cx="20" cy="10" r="9" fill="none" stroke="#fde68a" strokeWidth="2.5" />
        <path d="M17 10a3 3 0 0 1 6 0v13l2-1a3 3 0 0 1 4 1l1 1a3 3 0 0 1 4 1l1 1c3 0 5 2 5 5v4c0 6-4 10-10 10h-3c-4 0-7-2-9-5l-7-10c-2-3 1-6 4-4l2 2z" fill="#fff" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    )}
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
      <p className="mt-1 text-xs leading-relaxed text-slate-100">{t(lesson === 'moved' && hasKeys ? 'tutorial.movedKeys' : step.textKey)}</p>
    </div>
    </>
  );
}
