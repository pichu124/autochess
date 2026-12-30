import React from 'react';
import { taleOf } from '../../core/tales';
import type { TaleStep } from '../../core/types';
import { BOND_CONFIG, TALE_CONFIG, UNIT_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { UnitPortrait } from './BondPanel';

const number = (value: number) => value.toLocaleString('vi-VN');

function goalText(unitId: string, step: TaleStep): string {
  return t(`tale.goal.${step.kind}`, {
    name: t(UNIT_MAP[unitId]!.nameKey),
    count: number(step.count),
    other: step.kind === 'beside' ? t(UNIT_MAP[step.with]!.nameKey) : '',
  });
}

/** What the hero asks for now, and how far it has come. */
function Goal({ unitId, step, count }: { unitId: string; step: TaleStep; count: number }): React.ReactElement {
  return (
    <div className="space-y-1">
      <p className="flex justify-between gap-2 font-semibold text-sky-100">
        <span>{goalText(unitId, step)}</span>
        <span className="shrink-0 tabular-nums">
          {number(count)}/{number(step.count)}
        </span>
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#24324f]">
        <div className="h-full rounded-full bg-sky-400" style={{ width: `${Math.min(100, (100 * count) / step.count)}%` }} />
      </div>
    </div>
  );
}

/** The tale of a hero in the handbook. */
export function TalePanel({ unitId }: { unitId: string }): React.ReactElement | null {
  const saveState = useGameStore((s) => s.saveState);
  const state = taleOf(saveState, unitId, TALE_CONFIG, BOND_CONFIG);
  if (!state) return null;
  const { tale, step, count, isOpen, isDone } = state;
  const skill = t(`tale.skill.${tale.skill.id}.name`);

  return (
    <div id="tale-panel" className="space-y-1.5 rounded-xl border border-sky-400/40 bg-[#0f2036] p-2.5">
      <p className="font-bold text-sky-300">{isDone ? t('tale.done') : t('tale.title', { step: step + 1, total: tale.steps.length })}</p>
      {!isOpen ? (
        <p>{t('tale.locked', { name: t(UNIT_MAP[unitId]!.nameKey), rank: TALE_CONFIG.opensAtRank })}</p>
      ) : (
        <>
          {Array.from({ length: step + 1 }, (_, i) => (
            <p key={i} className={`italic leading-relaxed ${i === step ? 'text-slate-100' : 'text-slate-400'}`}>
              {t(`tale.${unitId}.${i}`)}
            </p>
          ))}
          {!isDone && <Goal unitId={unitId} step={tale.steps[step]!} count={count} />}
        </>
      )}
      {isDone ? (
        <p id="tale-skill">
          <b className="text-amber-300">
            {t('tale.second')} · {skill}:
          </b>{' '}
          {t(`tale.skill.${tale.skill.id}.desc`)} {t('tale.second.how', { sec: tale.everySec })}
        </p>
      ) : (
        <p className="text-amber-200">{t('tale.gift', { skill, gems: TALE_CONFIG.gems })}</p>
      )}
    </div>
  );
}

/** Tells the next part once the run is over. */
export function TaleModal(): React.ReactElement | null {
  const news = useGameStore((s) => (s.runEnded && !s.hubTab ? s.taleNews[0] : undefined));
  const closeTale = useGameStore((s) => s.closeTale);
  const unit = news && UNIT_MAP[news.unitId];
  const tale = news && TALE_CONFIG.tales.find(({ unitId }) => unitId === news.unitId);
  if (!news || !unit || !tale) return null;
  const goal = tale.steps[news.step];
  const name = t(unit.nameKey);

  return (
    <div className="pointer-events-auto absolute inset-0 z-[65] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div id="tale-modal" role="dialog" aria-modal="true" aria-labelledby="tale-news" className="w-full max-w-[330px] space-y-3 rounded-2xl border border-sky-400/60 bg-gradient-to-b from-[#16294a] to-[#0d1426] p-4 text-center text-[13px] text-slate-100 shadow-2xl">
        <UnitPortrait unit={unit} star={3} className="mx-auto h-32 w-32" />
        <h2 id="tale-news" className="text-lg font-extrabold text-sky-200">
          {t(goal ? 'tale.news' : 'tale.news.end', { name })}
        </h2>
        <p className="text-[14px] italic leading-relaxed">{t(`tale.${unit.id}.${news.step}`)}</p>
        {goal ? (
          <div className="rounded-xl bg-black/25 p-2.5 text-[12px]">
            <p className="text-slate-400">{t('tale.next')}</p>
            <p className="font-semibold text-sky-100">{goalText(unit.id, goal)}</p>
          </div>
        ) : (
          <div className="rounded-xl border border-amber-300/50 bg-amber-400/10 p-2.5 text-[12px]">
            <p className="text-sm font-extrabold text-amber-300">{t(`tale.skill.${tale.skill.id}.name`)}</p>
            <p>
              {t(`tale.skill.${tale.skill.id}.desc`)} {t('tale.second.how', { sec: tale.everySec })}
            </p>
          </div>
        )}
        <button type="button" id="btn-tale-close" onClick={closeTale} className="w-full rounded-xl bg-sky-500 py-3 text-sm font-extrabold text-white">
          {t(goal ? 'tale.close' : 'tale.close.end')}
        </button>
      </div>
    </div>
  );
}
