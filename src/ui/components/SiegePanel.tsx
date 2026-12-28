import React from 'react';
import { earlyGold } from '../../core/siege';
import type { SiegeConfig } from '../../core/types';
import { t } from '../../data';
import { EventBus, type GameEvents } from '../../game/EventBus';

interface SiegePanelProps {
  config: SiegeConfig;
  status: GameEvents['siege:status'];
  gold: number;
}

const BUTTON = 'pointer-events-auto flex-1 rounded-xl border px-2 py-1.5 text-center text-xs font-extrabold leading-tight shadow-lg transition disabled:opacity-40';

/** The gate, and between two waves the time left and what to do with it. */
export function SiegePanel({ config, status, gold }: SiegePanelProps): React.ReactElement {
  const { wave, waves, restSec } = status;
  const gatePct = Math.ceil(status.gatePct);
  const name = wave > waves ? t('siege.boss') : t('siege.wave', { wave, total: waves });
  const bonus = restSec === null ? 0 : earlyGold({ gatePct, restSec }, config);

  return (
    <div id="siege-panel" className="mx-auto w-full max-w-[290px] space-y-1.5 rounded-2xl border border-sky-200/40 bg-[#0d1626]/85 p-2 text-white">
      <div className="flex items-center gap-2 text-[11px] font-bold">
        <span>{t('siege.gate')}</span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
          <div className={`h-full ${gatePct < 35 ? 'bg-rose-500' : 'bg-amber-400'}`} style={{ width: `${gatePct}%` }} />
        </div>
        <span id="siege-gate" className="tabular-nums">{gatePct}%</span>
      </div>
      {restSec !== null && (
        <>
          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-sky-100">
            <p id="siege-next">{t('siege.next', { name, sec: Math.ceil(restSec) })}</p>
            <button
              type="button"
              id="btn-siege-scout"
              onClick={() => EventBus.emit('scout:requested')}
              className="pointer-events-auto rounded-lg border border-sky-300/50 bg-sky-500/20 px-2 py-1.5 text-[11px] text-sky-100"
            >
              {t('scout.wave')}
            </button>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              id="btn-siege-repair"
              disabled={gatePct >= 100 || gold < config.repair.gold}
              onClick={() => EventBus.emit('siege:repair')}
              className={`${BUTTON} border-amber-300/70 bg-amber-900/90 text-amber-100 hover:bg-amber-800`}
            >
              {t('siege.repair', { pct: config.repair.pct })}
              <span className="block text-[10px] font-semibold text-amber-200/90">{t('siege.repairCost', { gold: config.repair.gold })}</span>
            </button>
            <button
              type="button"
              id="btn-siege-call"
              onClick={() => EventBus.emit('siege:callWave')}
              className={`${BUTTON} border-rose-300/70 bg-rose-700/95 text-white hover:bg-rose-600`}
            >
              {t('siege.call')}
              <span className="block text-[10px] font-semibold text-rose-100">{t('siege.callGold', { gold: bonus })}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
