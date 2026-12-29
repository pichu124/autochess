import React from 'react';
import { favouriteUnits, winRates } from '../../core/history';
import type { RunRecord } from '../../core/types';
import { COMMANDERS, STAGE_MAP, UNIT_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { UnitPortrait } from './BondPanel';

const FAVOURITES = 5;

const two = (value: number): string => String(value).padStart(2, '0');
const whenText = (at: number): string => {
  const date = new Date(at);
  return `${two(date.getDate())}/${two(date.getMonth() + 1)} ${two(date.getHours())}:${two(date.getMinutes())}`;
};
const placeText = ({ kind, stageId, tier }: RunRecord): string => {
  if (kind === 'tower') return t('stage.tower.name');
  const stage = t(STAGE_MAP[stageId]?.nameKey ?? '');
  if (kind === 'quick') return `${t('quick.title')} · ${stage}`;
  if (kind === 'workshop') return `${t('workshop.title')} · ${stage}`;
  if (kind !== 'stage') return `${t(kind === 'duel' ? 'duel.badge' : 'challenge.badge')} · ${stage}`;
  return tier > 0 ? `${stage} · ${t('tier.label', { tier })}` : stage;
};
const resultText = ({ kind, result, total }: RunRecord): string =>
  kind === 'tower' ? t('stats.floors', { floors: result }) : kind === 'stage' || kind === 'quick' || kind === 'workshop' ? t('stats.camps', { result, total }) : t('challenge.score', { score: result });

function Bar({ share, color }: { share: number; color: string }): React.ReactElement {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-[#24324f]">
      <div className="h-full rounded-full" style={{ width: `${share * 100}%`, backgroundColor: color }} />
    </div>
  );
}

const CARD = 'space-y-2 rounded-xl border border-[#24324f] bg-[#121a2d] p-3';

export function StatsPanel(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const { history } = saveState;
  const rates = winRates(saveState);
  const favourites = favouriteUnits(saveState, FAVOURITES).filter(({ id }) => UNIT_MAP[id]);
  const all = Object.values(rates).reduce((sum, { runs, wins }) => ({ runs: sum.runs + runs, wins: sum.wins + wins }), { runs: 0, wins: 0 });
  const percent = (wins: number, runs: number) => (runs > 0 ? Math.round((wins / runs) * 100) : 0);

  if (history.length === 0) {
    return <p className="rounded-xl border border-dashed border-[#24324f] p-6 text-center text-xs text-slate-400">{t('stats.empty')}</p>;
  }

  return (
    <div id="stats-panel" className="space-y-2">
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [t('stats.runs'), all.runs],
          [t('stats.wins'), `${percent(all.wins, all.runs)}%`],
          [t('stats.tower'), saveState.towerBest],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-[#24324f] bg-[#121a2d] p-2">
            <div className="text-lg font-extrabold tabular-nums text-slate-50">{value}</div>
            <div className="text-[10px] text-slate-400">{label}</div>
          </div>
        ))}
      </div>

      <section className={CARD}>
        <h3 className="text-sm font-bold text-slate-50">{t('stats.commanders')}</h3>
        {COMMANDERS.map(({ id, nameKey, color }) => {
          const { runs, wins } = rates[id] ?? { runs: 0, wins: 0 };
          return (
            <div key={id} className="space-y-1 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="font-semibold text-slate-100">{t(nameKey)}</span>
                <span className="tabular-nums text-slate-300">
                  {runs > 0 ? t('stats.rate', { percent: percent(wins, runs), wins, runs }) : t('stats.unused')}
                </span>
              </div>
              <Bar share={runs > 0 ? wins / runs : 0} color={color} />
            </div>
          );
        })}
      </section>

      {favourites.length > 0 && (
        <section className={CARD}>
          <h3 className="text-sm font-bold text-slate-50">{t('stats.units')}</h3>
          {favourites.map(({ id, runs }) => (
            <div key={id} className="flex items-center gap-2 text-[11px]">
              <UnitPortrait unit={UNIT_MAP[id]!} star={1} className="h-9 w-9 shrink-0" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="truncate font-semibold text-slate-100">{t(UNIT_MAP[id]!.nameKey)}</span>
                  <span className="shrink-0 tabular-nums text-slate-300">{t('stats.times', { runs })}</span>
                </div>
                <Bar share={runs / favourites[0]!.runs} color="#a78bfa" />
              </div>
            </div>
          ))}
        </section>
      )}

      <section className={CARD}>
        <h3 className="text-sm font-bold text-slate-50">{t('stats.history', { count: history.length })}</h3>
        {history.map((run) => {
          const isLost = run.kind === 'stage' && !run.victory;
          const leader = COMMANDERS.find(({ id }) => id === run.commanderId);
          return (
            <div key={run.at} className="space-y-1 border-t border-[#24324f] pt-2 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="min-w-0 truncate font-semibold text-slate-100">{placeText(run)}</span>
                <span className={`shrink-0 font-semibold ${run.victory ? 'text-emerald-300' : isLost ? 'text-rose-300' : 'text-amber-300'}`}>
                  {run.kind === 'tower' ? '' : `${t(run.victory ? 'stats.won' : 'stats.lost')} · `}
                  {resultText(run)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 flex-wrap">
                  {run.units.map(({ id, star }, index) => UNIT_MAP[id] && <UnitPortrait key={index} unit={UNIT_MAP[id]!} star={star} className="h-7 w-7" />)}
                </div>
                <span className="shrink-0 text-right text-[10px] text-slate-400">
                  {leader && t(leader.nameKey)}
                  <br />
                  {whenText(run.at)}
                </span>
              </div>
            </div>
          );
        })}
        <p className="text-[10px] text-slate-500">{t('stats.note')}</p>
      </section>
    </div>
  );
}
