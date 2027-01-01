import React, { useEffect, useState } from 'react';
import type { GameSettings } from '../../core/types';
import { t } from '../../data';
import { useInstall } from '../install';
import { useUpdate } from '../update';
import { askToRemind, canRemind } from '../reminder';
import { useGameStore } from '../store/useGameStore';
import { FreshStart } from './FreshStart';
import { BackupPanel } from './BackupPanel';

type Key = keyof GameSettings;
const GROUPS: ReadonlyArray<{ id: string; keys: readonly Key[] }> = [
  { id: 'sound', keys: ['sound', 'voices', 'music'] },
  { id: 'play', keys: ['epic', 'rpg'] },
  { id: 'comfort', keys: ['large', 'clear', 'calm', 'lefty', 'numbers'] },
  { id: 'device', keys: ['shake', 'buzz', 'remind', 'saver', 'sharp', 'clips'] },
  { id: 'privacy', keys: ['count'] },
];

/** The pause screen: settings, starting over, and a copy of the progress. */
export function SettingsPanel(): React.ReactElement | null {
  const isOpen = useGameStore((s) => s.settingsOpen);
  const setOpen = useGameStore((s) => s.setSettingsOpen);
  const settings = useGameStore((s) => s.saveState.settings);
  const toggleSetting = useGameStore((s) => s.toggleSetting);
  const startPerf = useGameStore((s) => s.startPerf);
  const restartRun = useGameStore((s) => s.restartRun);
  const canInstall = useInstall((s) => s.prompt !== null || s.manual);
  const install = useInstall((s) => s.install);
  const updateStatus = useUpdate((s) => s.status);
  const openUpdate = useUpdate((s) => s.openNow);
  const inRegion = useGameStore((s) => Boolean(s.runState?.region));
  const [backupOpen, setBackupOpen] = useState(false);
  const [isSure, setSure] = useState(false);
  useEffect(() => {
    setSure(false);
    if (!isOpen) setBackupOpen(false);
  }, [isOpen]);
  if (!isOpen) return null;

  const flip = async (key: Key) => {
    if (key === 'remind' && !settings.remind && !(await askToRemind())) {
      useGameStore.getState().pushToast(t('reminder.refused'), 'warning');
      return;
    }
    toggleSetting(key);
  };

  const plain = 'w-full rounded-lg border border-[#334155] bg-[#162038] py-2.5 text-sm font-semibold text-slate-100 hover:bg-[#1e2c4d]';
  return (
    <div className="pointer-events-auto absolute inset-0 z-[62] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      {backupOpen && <BackupPanel onClose={() => setBackupOpen(false)} />}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="flex max-h-full w-full max-w-[360px] flex-col gap-3 rounded-2xl border border-[#334155] bg-[#121a2d] p-4 shadow-2xl"
      >
        <h2 id="settings-title" className="text-base font-extrabold text-slate-50">
          {t('settings.title')}
        </h2>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
        {GROUPS.map(({ id, keys }) => (
          <section key={id} className="space-y-1">
            <h3 className="text-[11px] font-bold text-slate-400">{t(`settings.group.${id}`)}</h3>
            {keys.filter((key) => key !== 'remind' || canRemind()).map((key) => (
              <button
                key={key}
                type="button"
                role="switch"
                id={`btn-setting-${key}`}
                aria-checked={settings[key]}
                onClick={() => void flip(key)}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-lg bg-[#0f172a] px-3 py-1.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-100">{t(`settings.${key}`)}</span>
                  <span className="block text-[11px] leading-snug text-slate-400">{t(`settings.${key}.desc`)}</span>
                </span>
                <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${settings[key] ? 'bg-sky-500' : 'bg-slate-600'}`}>
                  <span className={`h-5 w-5 rounded-full bg-white transition ${settings[key] ? 'translate-x-5' : ''}`} />
                </span>
              </button>
            ))}
          </section>
        ))}
          <FreshStart />
          <button type="button" id="btn-perf-start" onClick={startPerf} className="w-full rounded-lg bg-[#0f172a] px-3 py-2 text-left hover:bg-[#1e2c4d]">
            <span className="block text-sm font-semibold text-slate-100">{t('perf.start')}</span>
            <span className="block text-[11px] leading-snug text-slate-400">{t('perf.startHint')}</span>
          </button>
          <p id="build-date" className="text-center text-[11px] text-slate-500">
            {t('update.build', { date: new Date(__BUILD__ * 1000).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) })}
          </p>
          <p className="text-center text-[11px] text-slate-500">{t('settings.credit')}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" id="btn-reset-stage" onClick={() => (inRegion && !isSure ? setSure(true) : restartRun())} className={`${plain} ${isSure ? 'border-rose-400 px-2 leading-tight text-rose-200' : ''}`}>
            {t(isSure ? 'region.restart.sure' : inRegion ? 'region.restart' : 'hud.resetStage')}
          </button>
          <button type="button" id="btn-open-backup" onClick={() => setBackupOpen(true)} className={plain}>
            {t('backup.open')}
          </button>
        </div>
        {updateStatus === 'app' && <p className="text-center text-xs text-amber-200">{t('update.app')}</p>}
        {updateStatus === 'ready' && (
          <button type="button" id="btn-update" onClick={openUpdate} className="w-full rounded-lg bg-emerald-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400">
            {t('update.open')}
          </button>
        )}
        {canInstall && (
          <button type="button" id="btn-install" onClick={install} className={plain}>
            {t('install.open')}
          </button>
        )}
        <button
          type="button"
          id="btn-settings-close"
          onClick={() => setOpen(false)}
          className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
        >
          {t('settings.close')}
        </button>
      </div>
    </div>
  );
}
