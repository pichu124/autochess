import React from 'react';
import { huntOf, triesLeft } from '../../core/hunt';
import { getDayKey } from '../../core/quests';
import { HUNT_CONFIG, ITEM_RARITIES, ITEM_TEMPLATE_MAP, t } from '../../data';
import { ClipButton } from './ClipButton';
import { useGameStore } from '../store/useGameStore';
import { HuntBar } from './HuntCard';

/** What one fight against the boss of the week brought. */
export function HuntResult(): React.ReactElement | null {
  const runEnded = useGameStore((s) => s.runEnded);
  const saveState = useGameStore((s) => s.saveState);
  const restartRun = useGameStore((s) => s.restartRun);
  const openHub = useGameStore((s) => s.openHub);
  const setReportOpen = useGameStore((s) => s.setReportOpen);
  if (!runEnded?.hunt) return null;

  const { damage, weekKey, marks = 0, items = [] } = runEnded.hunt;
  const progress = huntOf(saveState, weekKey, HUNT_CONFIG);
  const tries = triesLeft(progress, getDayKey(Date.now()), HUNT_CONFIG);
  const next = HUNT_CONFIG.marks[progress.paid];
  const button = 'w-full rounded-xl border py-2 text-sm font-bold transition';

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div id="hunt-result" className="w-full max-w-[320px] space-y-3 rounded-2xl border border-purple-400/50 bg-[#15102a] p-4 text-center shadow-2xl">
        <h2 className="text-xl font-extrabold tracking-tight text-purple-200">{t(runEnded.victory ? 'hunt.result.won' : 'hunt.result.title')}</h2>
        <div>
          <p className="text-[11px] text-slate-300">{t('hunt.result.damage')}</p>
          <p id="hunt-damage" className="text-3xl font-extrabold text-fuchsia-200">{Math.round(damage).toLocaleString('vi-VN')}</p>
          {progress.dealt > damage && progress.best <= damage && <p className="text-[11px] font-semibold text-emerald-300">{t('hunt.result.best')}</p>}
        </div>
        <HuntBar {...progress} />
        {marks > 0 ? (
          <div className="space-y-0.5 rounded-xl bg-amber-400/15 p-2 text-sm font-bold text-amber-200">
            <p>{t('hunt.result.paid', { gold: runEnded.gold })}</p>
            {items.map(({ instanceId, templateId, rarity }) => (
              <p key={instanceId} style={{ color: ITEM_RARITIES[rarity].color }}>{t(ITEM_TEMPLATE_MAP[templateId]!.nameKey)} · {t(ITEM_RARITIES[rarity].nameKey)}</p>
            ))}
          </div>
        ) : (
          next && <p className="text-xs text-slate-300">{t('hunt.result.next', { hp: Math.max(1, Math.ceil((progress.maxHp * next.pct) / 100 - progress.dealt)).toLocaleString('vi-VN'), pct: next.pct })}</p>
        )}
        <div className="space-y-2">
          {tries > 0 && (
            <button type="button" id="btn-hunt-again" onClick={restartRun} className={`${button} border-purple-300 bg-purple-500 text-white hover:bg-purple-400`}>
              {t('hunt.again', { count: tries })}
            </button>
          )}
          <ClipButton />
          <button type="button" id="btn-run-report" onClick={() => setReportOpen(true)} className={`${button} border-[#334155] bg-[#162038] text-slate-100 hover:bg-[#1e2c4d]`}>
            {t('report.open')}
          </button>
          <button type="button" id="btn-run-hub" onClick={() => openHub('stages')} className={`${button} border-violet-400/50 bg-violet-500/15 text-violet-100 hover:bg-violet-500/25`}>
            {t('hunt.home')}
          </button>
        </div>
      </div>
    </div>
  );
}
