import React, { useState } from 'react';
import type { PerfReport } from '../../core/perf';
import { t } from '../../data';
import { sendText } from '../sendText';
import { useGameStore } from '../store/useGameStore';

const TONE: Record<PerfReport['verdict'], string> = { smooth: 'text-emerald-300', fair: 'text-amber-300', slow: 'text-rose-300' };

/** Counts down while the game is measured, then shows what came out. */
export function PerfPanel(): React.ReactElement | null {
  const perf = useGameStore((s) => s.perf);
  const closePerf = useGameStore((s) => s.closePerf);
  const isSharp = useGameStore((s) => s.saveState.settings.sharp);
  const toggleSetting = useGameStore((s) => s.toggleSetting);
  const [sent, setSent] = useState(false);
  if (!perf) return null;

  if (!perf.report) {
    return (
      <p id="perf-running" role="status" className="pointer-events-none absolute left-1/2 top-[30%] z-[58] -translate-x-1/2 rounded-full bg-black/75 px-3 py-1.5 text-xs font-bold text-sky-100">
        {t('perf.running', { sec: perf.secondsLeft })}
      </p>
    );
  }

  const { report, device } = perf;
  const none = t('perf.none');
  const rows: Array<[string, string]> = [
    [t('perf.fps'), String(report.fps)],
    [t('perf.fight'), report.fightFps === null ? none : String(report.fightFps)],
    [t('perf.walk'), report.walkFps === null ? none : String(report.walkFps)],
    [t('perf.low'), String(report.lowFps)],
    [t('perf.hitches'), String(report.hitches)],
    [t('perf.cost'), t('perf.costValue', { logic: report.logicMs, draw: report.drawMs })],
  ];
  const text = [t('perf.title'), ...rows.map(([name, value]) => `${name}: ${value}`), device].join('\n');
  const copy = async () => setSent((await sendText(text)) !== 'failed');
  const canDropSharp = isSharp && report.heaviest !== null && report.heaviest !== 'logic';

  return (
    <div className="pointer-events-auto absolute inset-0 z-[63] flex items-center justify-center bg-black/75 p-3">
      <div role="dialog" aria-modal="true" aria-labelledby="perf-title" className="w-full max-w-[340px] space-y-3 rounded-2xl border border-[#334155] bg-[#121a2d] p-4">
        <h2 id="perf-title" className="text-base font-extrabold text-slate-50">
          {t('perf.title')}
        </h2>
        <p id="perf-verdict" className={`text-sm font-bold ${TONE[report.verdict]}`}>
          {t(`perf.verdict.${report.verdict}`)}
        </p>
        {report.heaviest && <p className="text-xs leading-relaxed text-slate-200">{t(`perf.heaviest.${report.heaviest}`)}</p>}
        <dl className="space-y-1 text-xs">
          {rows.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-3">
              <dt className="text-slate-400">{name}</dt>
              <dd className="font-bold tabular-nums text-slate-100">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="break-words text-[10px] leading-snug text-slate-500">{device}</p>
        {canDropSharp && (
          <button type="button" id="btn-perf-sharp" onClick={() => toggleSetting('sharp')} className="w-full rounded-lg bg-sky-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400">
            {t('perf.dropSharp')}
          </button>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" id="btn-perf-copy" onClick={() => void copy()} className="rounded-lg border border-[#334155] bg-[#162038] py-2.5 text-sm font-semibold text-slate-100 hover:bg-[#1e2c4d]">
            {t(sent ? 'perf.sent' : 'perf.send')}
          </button>
          <button type="button" id="btn-perf-close" onClick={closePerf} className="rounded-lg bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300">
            {t('settings.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
