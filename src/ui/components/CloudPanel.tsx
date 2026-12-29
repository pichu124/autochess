import React, { useState } from 'react';
import type { SaveState } from '../../core/types';
import { t } from '../../data';
import { useCloudStore } from '../cloud/cloudStore';
import { useGameStore } from '../store/useGameStore';

const MAIN = 'w-full rounded-lg bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 disabled:bg-[#1e293b] disabled:text-slate-400';
const PLAIN = 'w-full rounded-lg border border-[#334155] bg-[#162038] py-2.5 text-sm font-semibold text-slate-100 hover:bg-[#1e2c4d] disabled:text-slate-500';

function Progress({ title, save }: { title: string; save: SaveState }): React.ReactElement {
  return (
    <div className="rounded-lg bg-[#0f172a] p-2.5">
      <p className="text-xs font-bold text-sky-200">{title}</p>
      <p className="text-xs text-slate-200">
        {t('cloud.progress', { level: save.commander.level, stage: save.highestStageCleared, gold: save.commander.gold, items: save.inventory.length })}
      </p>
    </div>
  );
}

/** Shown wherever the player is when the network holds other progress than this device. */
export function CloudChoice(): React.ReactElement | null {
  const found = useCloudStore((s) => s.found);
  const ownCode = useCloudStore((s) => s.code);
  const { takeFound, dropFound, keepMine } = useCloudStore.getState();
  const saveState = useGameStore((s) => s.saveState);
  const pushToast = useGameStore((s) => s.pushToast);
  if (!found) return null;
  const isOther = found.code !== ownCode;

  return (
    <div className="pointer-events-auto absolute inset-0 z-[80] flex items-center justify-center bg-black/80 p-3">
      <div id="cloud-choice" role="dialog" aria-modal="true" aria-labelledby="cloud-choice-title" className="w-full max-w-[360px] space-y-3 rounded-2xl border border-sky-400/50 bg-[#121a2d] p-4">
        <h3 id="cloud-choice-title" className="text-base font-extrabold text-slate-50">{t('cloud.choose')}</h3>
        <p className="text-xs text-slate-300">{t('cloud.chooseHint')}</p>
        <Progress title={t('cloud.there')} save={found.progress} />
        <Progress title={t('cloud.here')} save={saveState} />
        <button
          type="button"
          id="btn-cloud-take"
          className={MAIN}
          onClick={() => {
            takeFound();
            pushToast(t('backup.restored'), 'loot');
          }}
        >
          {t('cloud.take')}
        </button>
        <button type="button" id="btn-cloud-keep" className={PLAIN} onClick={() => (isOther ? dropFound() : void keepMine())}>
          {t(isOther ? 'cloud.cancel' : 'cloud.keep')}
        </button>
      </div>
    </div>
  );
}

/** Turns saving on the network on and off, and brings progress over from another device. */
export function CloudPanel(): React.ReactElement {
  const { code, isOn, status } = useCloudStore();
  const { turnOn, turnOff, sync, find } = useCloudStore.getState();
  const [typed, setTyped] = useState('');
  const [missed, setMissed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sure, setSure] = useState(false);
  const isBusy = status === 'busy';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code!);
      setCopied(true);
    } catch {
      // The code is on screen, to be written down.
    }
  };

  return (
    <section id="cloud-panel" className="space-y-2">
      <p className="text-sm font-bold text-sky-200">{t('cloud.title')}</p>
      {isOn && code ? (
        <>
          <p className="text-xs text-slate-300">{t('cloud.codeHint')}</p>
          <button type="button" id="btn-cloud-copy" onClick={() => void copy()} className="w-full rounded-lg border border-sky-400/50 bg-[#0b101d] py-2.5 text-center">
            <span id="cloud-code" className="block font-mono text-sm font-bold tracking-wide text-slate-50">{code}</span>
            <span className="block text-[11px] text-sky-200">{t(copied ? 'backup.copied' : 'cloud.copy')}</span>
          </button>
          <p id="cloud-status" role="status" className={`text-xs font-semibold ${status === 'offline' ? 'text-rose-300' : 'text-emerald-300'}`}>
            {t(`cloud.status.${status}`)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" id="btn-cloud-sync" disabled={isBusy} className={PLAIN} onClick={() => void sync()}>
              {t('cloud.sync')}
            </button>
            <button type="button" id="btn-cloud-off" disabled={isBusy} className={PLAIN} onClick={() => (sure ? void turnOff() : setSure(true))}>
              {t(sure ? 'cloud.offSure' : 'cloud.off')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-xs text-slate-300">{t('cloud.hint')}</p>
          <button type="button" id="btn-cloud-on" disabled={isBusy} className={MAIN} onClick={() => void turnOn()}>
            {t('cloud.on')}
          </button>
          {status === 'offline' && <p role="status" className="text-xs font-semibold text-rose-300">{t('cloud.status.offline')}</p>}
          <label className="block space-y-1 pt-1 text-xs text-slate-300">
            {t('cloud.have')}
            <input
              id="cloud-input"
              value={typed}
              autoCapitalize="characters"
              autoComplete="off"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              onChange={(event) => {
                setTyped(event.target.value);
                setMissed(false);
              }}
              className="w-full rounded-lg border border-[#334155] bg-[#0b101d] p-2.5 font-mono text-sm uppercase text-slate-100"
            />
          </label>
          {missed && status !== 'offline' && <p id="cloud-missed" role="status" className="text-xs font-semibold text-rose-300">{t('cloud.missed')}</p>}
          <button type="button" id="btn-cloud-find" disabled={isBusy || !typed.trim()} className={PLAIN} onClick={() => void find(typed).then((ok) => setMissed(!ok))}>
            {t('cloud.find')}
          </button>
        </>
      )}
    </section>
  );
}
