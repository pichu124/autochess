import React from 'react';
import { STAGE_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** Asks what to do with a run that was cut short last time. */
export function ResumeModal(): React.ReactElement | null {
  const offer = useGameStore((s) => s.resumeOffer);
  const isReady = useGameStore((s) => s.runState !== null);
  const close = useGameStore((s) => s.closeResumeOffer);
  const startStage = useGameStore((s) => s.startStage);
  const startChallenge = useGameStore((s) => s.startChallenge);
  const startDuel = useGameStore((s) => s.startDuel);
  const startMap = useGameStore((s) => s.startMap);
  const stage = offer && STAGE_MAP[offer.stageId];
  if (!offer || !stage || !isReady) return null;

  const { runLevel: level, tower, tier, challenge, workshop } = offer;
  const units = offer.roster.length;
  const place = challenge
    ? `${t(challenge.duel ? 'duel.badge' : 'challenge.badge')} · ${t(`challenge.rule.${challenge.ruleId}.name`)}`
    : workshop ? `${t('workshop.title')} · ${t(stage.nameKey)}` : tier > 0 ? `${t(stage.nameKey)} · ${t('tier.label', { tier })}` : t(stage.nameKey);

  return (
    <div className="pointer-events-auto absolute inset-0 z-[65] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-title"
        className="w-full max-w-[330px] space-y-3 rounded-2xl border border-sky-400/50 bg-[#121a2d] p-4 text-center shadow-2xl"
      >
        <h2 id="resume-title" className="text-lg font-extrabold text-sky-200">
          {t('resume.title')}
        </h2>
        <div>
          <p className="text-sm font-semibold text-slate-100">{t('resume.where', { stage: place })}</p>
          <p className="mt-1 text-xs text-slate-300">
            {tower
              ? t('resume.tower', { level, units, floor: tower.floor })
              : t('resume.camps', { level, units, camps: offer.clearedCampIds.length })}
          </p>
        </div>
        <button
          type="button"
          id="btn-resume-run"
          onClick={close}
          className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
        >
          {t('resume.continue')}
        </button>
        <button
          type="button"
          id="btn-discard-run"
          onClick={() => (challenge?.duel ? startDuel(challenge.duel) : challenge ? startChallenge() : workshop ? startMap(workshop) : startStage(offer.stageId, tier))}
          className="w-full rounded-xl border border-[#334155] bg-[#162038] py-2 text-xs font-semibold text-slate-200 transition hover:bg-[#1e2c4d]"
        >
          {t('resume.restart')}
        </button>
      </div>
    </div>
  );
}
