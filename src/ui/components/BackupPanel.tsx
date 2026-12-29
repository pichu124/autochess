import React, { useMemo, useRef, useState } from 'react';
import { decodeSave, encodeSave } from '../../core/saveCode';
import { t } from '../../data';
import { isCloudReady } from '../cloud/cloudStore';
import { useGameStore } from '../store/useGameStore';
import { CloudPanel } from './CloudPanel';

/** Copies the progress as a code, and brings it back from one, for instance on a new phone. */
export function BackupPanel({ onClose }: { onClose: () => void }): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const restoreSave = useGameStore((s) => s.restoreSave);
  const pushToast = useGameStore((s) => s.pushToast);
  const code = useMemo(() => encodeSave(saveState), [saveState]);
  const codeBox = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  const found = useMemo(() => (pasted.trim() ? decodeSave(pasted, Date.now()) : null), [pasted]);

  const copy = async () => {
    codeBox.current?.select();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // No clipboard access: the code is selected, ready to be copied by hand.
      setCopied(document.execCommand('copy'));
    }
  };

  const restore = () => {
    if (restoreSave(pasted)) pushToast(t('backup.restored'), 'loot');
  };

  const box =
    'w-full resize-none break-all rounded-lg border border-[#334155] bg-[#0b101d] p-2 font-mono text-[10px] text-slate-200';

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70 p-3">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-title"
        className="flex max-h-full w-full max-w-[400px] flex-col gap-3 overflow-y-auto rounded-2xl border border-[#334155] bg-[#121a2d] p-4"
      >
        <h3 id="backup-title" className="text-base font-extrabold text-slate-50">
          {t('backup.title')}
        </h3>

        {isCloudReady && <CloudPanel />}

        <section className={`space-y-2 ${isCloudReady ? 'border-t border-[#24324f] pt-3' : ''}`}>
          <p className="text-xs text-slate-300">{t('backup.copyHint')}</p>
          <textarea ref={codeBox} id="backup-code" readOnly rows={3} value={code} className={box} aria-label={t('backup.code')} />
          <button
            type="button"
            id="btn-backup-copy"
            onClick={() => void copy()}
            className="w-full rounded-lg bg-amber-400 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-300"
          >
            {copied ? t('backup.copied') : t('backup.copy')}
          </button>
        </section>

        <section className="space-y-2 border-t border-[#24324f] pt-3">
          <p className="text-xs text-slate-300">{t('backup.pasteHint')}</p>
          <textarea
            id="backup-input"
            rows={3}
            value={pasted}
            onChange={(event) => setPasted(event.target.value)}
            placeholder={t('backup.placeholder')}
            aria-label={t('backup.placeholder')}
            className={box}
          />
          {pasted.trim() && !found && (
            <p id="backup-error" className="text-xs font-semibold text-rose-300">
              {t('backup.invalid')}
            </p>
          )}
          {found && (
            <>
              <p id="backup-found" className="rounded-lg bg-[#162038] p-2 text-xs text-slate-100">
                {t('backup.found', {
                  level: found.commander.level,
                  gold: found.commander.gold,
                  stage: found.highestStageCleared,
                  floor: found.towerBest,
                  items: found.inventory.length,
                })}
              </p>
              <button
                type="button"
                id="btn-backup-restore"
                onClick={restore}
                className="w-full rounded-lg bg-rose-600 py-2 text-sm font-bold text-white transition hover:bg-rose-500"
              >
                {t('backup.restore')}
              </button>
              <p className="text-[11px] text-rose-200">{t('backup.warning')}</p>
            </>
          )}
        </section>

        <button
          type="button"
          id="btn-backup-close"
          onClick={onClose}
          className="rounded-lg border border-[#334155] bg-[#162038] py-2 text-sm font-semibold text-slate-200 hover:bg-[#1e2c4d]"
        >
          {t('hub.close')}
        </button>
      </div>
    </div>
  );
}
