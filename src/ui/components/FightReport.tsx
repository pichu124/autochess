import React from 'react';
import { COMMANDER_ROW, COMPANION_ROWS, type FightDeed } from '../../core/fightReport';
import type { FightReportRow } from '../../core/types';
import { COMPANION_CONFIG, UNIT_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

const DEEDS: ReadonlyArray<{ key: FightDeed; text: string; bar: string }> = [
  { key: 'dealt', text: 'text-rose-200', bar: 'bg-rose-400' },
  { key: 'taken', text: 'text-sky-200', bar: 'bg-sky-400' },
  { key: 'healed', text: 'text-emerald-200', bar: 'bg-emerald-400' },
];

/** The companion a row is about, if any. */
const friendOf = (id: string) => COMPANION_CONFIG.companions.find((one) => `${COMPANION_ROWS}${one.id}` === id);

const artKey = ({ id, definitionId }: FightReportRow): string =>
  id === COMMANDER_ROW ? COMMANDER_ROW : (UNIT_MAP[friendOf(id)?.unitId ?? definitionId]?.visual.textureKey ?? '');

const short = (amount: number): string => (amount >= 10_000 ? `${(amount / 1000).toFixed(1)}k` : String(amount));

function rowName({ id, definitionId }: FightReportRow): string {
  if (id === COMMANDER_ROW) return t('report.commander');
  const friend = friendOf(id);
  if (friend) return t(`companion.${friend.id}.name`);
  const unit = UNIT_MAP[definitionId];
  return unit ? t(unit.nameKey) : definitionId;
}

/** Small button after a fight, naming whoever hit hardest. */
export function ReportChip(): React.ReactElement | null {
  const report = useGameStore((s) => s.fightReport);
  const setReportOpen = useGameStore((s) => s.setReportOpen);
  const best = report?.rows[0];
  if (!best) return null;
  return (
    <button
      type="button"
      id="btn-fight-report"
      onClick={() => setReportOpen(true)}
      className="pointer-events-auto flex items-center gap-1.5 min-h-[40px] rounded-lg border border-amber-400/50 bg-[#0b101d]/85 py-1 pl-1 pr-2.5 text-[11px] font-semibold text-amber-100 backdrop-blur-sm transition hover:bg-[#1e2c4d]"
    >
      <SpriteArt artKey={artKey(best)} color="#fbbf24" className="h-6 w-6" star={best.star} />
      {t('report.chip', { amount: short(best.dealt) })}
    </button>
  );
}

export function FightReportModal(): React.ReactElement | null {
  const report = useGameStore((s) => (s.reportOpen ? s.fightReport : null));
  const setReportOpen = useGameStore((s) => s.setReportOpen);
  if (!report) return null;

  const peak = Object.fromEntries(
    DEEDS.map(({ key }) => [key, Math.max(1, ...report.rows.map((row) => row[key]))]),
  ) as Record<FightDeed, number>;

  return (
    <div className="absolute inset-0 z-[55] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm">
      <div
        id="fight-report"
        className="flex max-h-[88%] w-full max-w-[400px] flex-col gap-3 rounded-2xl border border-[#334155] bg-[#121a2d] p-4 shadow-2xl"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-50">{t('report.title')}</h2>
          <span className="text-[11px] text-slate-300">{t('report.seconds', { sec: Math.round(report.seconds) })}</span>
        </div>

        <div className="grid grid-cols-[1.35fr_1fr_1fr_1fr] gap-x-2 text-[10px] font-semibold text-slate-300">
          <span />
          {DEEDS.map(({ key }) => (
            <span key={key} className="text-right">
              {t(`report.${key}`)}
            </span>
          ))}
        </div>

        <ul className="space-y-2 overflow-y-auto">
          {report.rows.map((row, index) => (
            <li key={row.id} className="grid grid-cols-[1.35fr_1fr_1fr_1fr] items-center gap-x-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <SpriteArt artKey={artKey(row)} color="#94a3b8" className="h-9 w-9 shrink-0" star={row.star} />
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-semibold text-slate-100">{rowName(row)}</p>
                  <p className="whitespace-nowrap text-[10px] text-amber-300">
                    {row.id !== COMMANDER_ROW && '★'.repeat(row.star)}
                    {index === 0 && row.dealt > 0 && <span className="ml-1 font-bold">{t('report.best')}</span>}
                  </p>
                </div>
              </div>
              {DEEDS.map(({ key, text, bar }) => (
                <div key={key}>
                  <p className={`text-right text-[11px] font-bold tabular-nums ${row[key] > 0 ? text : 'text-slate-500'}`}>
                    {short(row[key])}
                  </p>
                  <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-[#0b101d]">
                    <div className={`h-full rounded-full ${bar}`} style={{ width: `${(row[key] / peak[key]) * 100}%` }} />
                  </div>
                </div>
              ))}
            </li>
          ))}
        </ul>

        <button
          type="button"
          id="btn-report-close"
          onClick={() => setReportOpen(false)}
          className="rounded-xl border border-[#334155] bg-[#162038] py-2 text-sm font-bold text-slate-100 transition hover:bg-[#1e2c4d]"
        >
          {t('hud.drawer.close')}
        </button>
      </div>
    </div>
  );
}
