import React from 'react';
import { daysLeft, journeyFor, journeyOf, weekKeyOf } from '../../core/journey';
import { getDayKey } from '../../core/quests';
import { CHALLENGE_CONFIG, JOURNEY_CONFIG, STAGE_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** Three places in a row, with one rule for the week. */
export function JourneyCard(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const current = useGameStore((s) => s.runState?.journey);
  const startJourney = useGameStore((s) => s.startJourney);
  const today = getDayKey(Date.now());
  const journey = journeyFor(weekKeyOf(today), JOURNEY_CONFIG, CHALLENGE_CONFIG);
  const { leg, paid, won, carry } = journeyOf(saveState, journey.weekKey);
  const unlocked = saveState.highestStageCleared >= JOURNEY_CONFIG.unlockStage;

  return (
    <div id="journey-card" className="space-y-2 rounded-xl border border-emerald-400/50 bg-[#0f2a22] p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-50">{t('journey.title')}</h3>
        <span className="shrink-0 text-[10px] font-semibold text-emerald-200">{t('journey.days', { days: daysLeft(today) })}</span>
      </div>
      <p className="text-xs font-bold text-emerald-100">{t(`journey.rule.${journey.ruleId}.name`)}</p>
      <p className="text-[11px] leading-relaxed text-slate-200">{t(`journey.rule.${journey.ruleId}.desc`)}</p>
      <ol className="flex items-stretch gap-1">
        {journey.legs.map(({ stageId }, index) => {
          const isNext = index === leg;
          return (
            <li
              key={stageId}
              className={`flex-1 rounded-lg border p-1.5 text-center text-[10px] leading-snug ${
                index < leg ? 'border-emerald-400/50 bg-emerald-400/15 text-emerald-100' : isNext ? 'border-amber-300 bg-amber-300/10 text-amber-100' : 'border-[#334155] text-slate-300'
              }`}
            >
              <span className="block font-bold">{index < leg ? '✓' : index + 1}</span>
              {t(STAGE_MAP[stageId]!.nameKey)}
              {index >= paid && <span className="mt-0.5 block font-semibold text-amber-300">{t('journey.gold', { gold: JOURNEY_CONFIG.legs[index]!.gold })}</span>}
            </li>
          );
        })}
      </ol>
      <p className="text-[11px] leading-relaxed text-slate-400">{carry ? t('journey.carry', { hp: carry.hpPct, level: carry.runLevel, units: carry.roster.length }) : t('journey.hint')}</p>
      {won > 0 && <p className="text-[11px] font-semibold text-emerald-300">{t('journey.done')}</p>}
      <button
        type="button"
        id="btn-start-journey"
        disabled={!unlocked}
        onClick={() => startJourney()}
        className="w-full rounded-lg bg-emerald-500 py-2 text-xs font-bold text-slate-950 transition enabled:hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400"
      >
        {!unlocked ? t('challenge.locked', { index: JOURNEY_CONFIG.unlockStage }) : t(current?.leg === leg ? 'journey.again' : leg > 0 ? 'journey.next' : 'journey.start', { stage: t(STAGE_MAP[journey.legs[leg]!.stageId]!.nameKey) })}
      </button>
    </div>
  );
}
