import React, { useMemo } from 'react';
import { adviseAfterLoss } from '../../core/advice';
import { dangersOf } from '../../core/scout';
import { ADVICE_CONFIG, ENEMY_MAP, SCOUTING_CONFIG, UNIT_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** Tells the player what went wrong in the last fight and what to try. */
export function LossAdvice(): React.ReactElement | null {
  const run = useGameStore((s) => s.runState);
  const report = useGameStore((s) => s.fightReport);
  const gateLost = useGameStore((s) => s.runEnded?.gateLost === true);
  const casts = useGameStore((s) => s.castsInFight);
  const talentPoints = useGameStore((s) => s.saveState.commander.talentPoints);

  const advice = useMemo(() => {
    if (!run || !report) return [];
    const squad = run.roster.filter((unit) => unit.deployed);
    const classes = new Set(squad.flatMap((unit) => UNIT_MAP[unit.definitionId]?.classes ?? []));
    const dangers = [...new Set((report.enemyIds ?? []).flatMap((id) => (ENEMY_MAP[id] ? dangersOf(ENEMY_MAP[id]!) : [])))];
    return adviseAfterLoss(
      {
        gold: run.gold,
        slots: run.maxSquadSlots,
        deployed: squad.length,
        benched: run.roster.length - squad.length,
        bagGear: run.gearBag.length,
        tanks: squad.filter((unit) => UNIT_MAP[unit.definitionId]?.classes.includes('do_don')).length,
        averageStar: squad.reduce((sum, unit) => sum + unit.star, 0) / Math.max(1, squad.length),
        casts,
        seconds: report.seconds,
        firstFallSec: report.firstFallSec ?? null,
        talentPoints,
        gateLost,
        openDangers: dangers.filter((id) => !SCOUTING_CONFIG.dangers[id].counters.some((klass) => classes.has(klass))),
      },
      ADVICE_CONFIG,
    );
  }, [run, report, gateLost, casts, talentPoints]);

  if (advice.length === 0) return null;
  const leftPct = report?.enemyHpPct ?? 100;

  return (
    <div id="loss-advice" className="space-y-1.5 rounded-xl border border-sky-400/40 bg-sky-500/10 p-3 text-left">
      <p className="text-xs font-bold text-sky-200">
        {leftPct <= ADVICE_CONFIG.closeCallPct ? t('advice.close', { pct: Math.max(1, leftPct) }) : t('advice.title')}
      </p>
      {advice.map(({ id, values, danger }) => (
        <p key={id} className="text-[11px] leading-relaxed text-slate-100">
          {danger
            ? t('advice.danger', { name: t(SCOUTING_CONFIG.dangers[danger].nameKey), tip: t(SCOUTING_CONFIG.dangers[danger].tipKey) })
            : t(`advice.${id}`, values)}
        </p>
      ))}
    </div>
  );
}
