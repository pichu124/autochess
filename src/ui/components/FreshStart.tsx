import React, { useState } from 'react';
import { t } from '../../data';
import { useCloudStore } from '../cloud/cloudStore';
import { useFreshStart } from '../freshStart';
import { useGameStore } from '../store/useGameStore';

type Asking = 'start' | 'back' | null;

/** Lets someone else play from the beginning, and gives the owner their progress back. */
export function FreshStart(): React.ReactElement {
  const kept = useFreshStart((s) => s.kept);
  const startOver = useFreshStart((s) => s.startOver);
  const takeBack = useFreshStart((s) => s.takeBack);
  const code = useCloudStore((s) => (s.isOn ? s.code : null));
  const [asking, setAsking] = useState<Asking>(null);

  const go = () => {
    const { pushToast, setSettingsOpen } = useGameStore.getState();
    if (asking === 'back') {
      takeBack();
      pushToast(t('fresh.back.done'), 'loot');
    } else if (!startOver()) {
      pushToast(t('fresh.failed'), 'info');
      return;
    }
    setAsking(null);
    setSettingsOpen(false);
  };

  return (
    <>
      <button type="button" id="btn-fresh-start" onClick={() => setAsking('start')} className="w-full rounded-lg bg-[#0f172a] px-3 py-2 text-left hover:bg-[#1e2c4d]">
        <span className="block text-sm font-semibold text-slate-100">{t('fresh.start')}</span>
        <span className="block text-[11px] leading-snug text-slate-400">{t('fresh.startHint')}</span>
      </button>
      {kept && (
        <button type="button" id="btn-fresh-back" onClick={() => setAsking('back')} className="w-full rounded-lg bg-sky-900/60 px-3 py-2 text-left hover:bg-sky-900">
          <span className="block text-sm font-semibold text-sky-100">{t('fresh.back')}</span>
          <span className="block text-[11px] leading-snug text-sky-200">{t('fresh.backHint', { level: kept.level })}</span>
        </button>
      )}
      {asking && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/80 p-4">
          <div role="alertdialog" aria-modal="true" aria-labelledby="fresh-title" className="w-full max-w-[320px] space-y-3 rounded-2xl border border-[#334155] bg-[#121a2d] p-4">
            <h3 id="fresh-title" className="text-base font-extrabold text-slate-50">
              {t(asking === 'back' ? 'fresh.back' : 'fresh.start')}
            </h3>
            <p className="text-sm text-slate-200">{t(asking === 'back' ? 'fresh.back.ask' : kept ? 'fresh.start.askAgain' : 'fresh.start.ask', { level: kept?.level ?? 0 })}</p>
            {asking === 'start' && code && <p className="text-xs text-slate-300">{t('fresh.start.cloud', { code })}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button type="button" id="btn-fresh-cancel" onClick={() => setAsking(null)} className="rounded-lg border border-[#334155] bg-[#162038] py-2.5 text-sm font-semibold text-slate-100">
                {t('fresh.cancel')}
              </button>
              <button type="button" id="btn-fresh-go" onClick={go} className="rounded-lg bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300">
                {t(asking === 'back' ? 'fresh.back.go' : 'fresh.start.go')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
