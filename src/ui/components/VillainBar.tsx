import React from 'react';
import { ENEMY_MAP, VILLAIN_CONFIG, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { ClipButton } from './ClipButton';
import { SpriteArt } from './SpriteArt';

/** The moves of the boss the player is, in place of the Commander's skills. */
export function VillainBar(): React.ReactElement | null {
  const status = useGameStore((s) => s.villainStatus);
  const lefty = useGameStore((s) => s.saveState.settings.lefty);
  if (!status) return null;
  return (
    <div id="villain-bar" className="space-y-2">
      <p className="flex justify-between text-[11px] font-bold text-rose-100">
        <span>{t('villain.left', { alive: status.squadAlive, total: status.squadTotal })}</span>
        <span>{t('villain.commander', { pct: status.commanderPct })}</span>
      </p>
      <div className="grid gap-1.5" style={{ direction: lefty ? 'rtl' : 'ltr', gridTemplateColumns: `repeat(${status.moves.length}, minmax(0, 1fr))` }}>
        {status.moves.map(({ kind, leftSec, totalSec }) => {
          const { icon, color } = VILLAIN_CONFIG.moves[kind];
          const isCooling = leftSec > 0;
          return (
            <button
              key={kind}
              type="button"
              id={`btn-villain-${kind}`}
              disabled={isCooling}
              onClick={() => EventBus.emit('villain:castRequested', { kind })}
              className={`relative flex flex-col items-center overflow-hidden rounded-lg border px-1 py-1.5 text-center transition ${isCooling ? 'cursor-not-allowed border-[#1e293b] bg-[#0f172a]/90 opacity-75' : 'bg-[#2a1220] active:scale-95'}`}
              style={isCooling ? undefined : { backgroundImage: `radial-gradient(circle at 50% 32%, ${color}66, ${color}14 62%, transparent)`, borderColor: `${color}aa` }}
            >
              {isCooling && <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/75" style={{ height: `${Math.min(100, (leftSec / totalSec) * 100)}%` }} />}
              <SpriteArt artKey={icon} color={color} className="relative z-10 h-10 w-10" />
              <span className="relative z-10 mt-0.5 whitespace-nowrap text-[10px] font-semibold text-slate-100">{t(`villain.move.${kind}`)}</span>
              <span className="relative z-10 text-[9px] text-slate-300">{isCooling ? `${leftSec.toFixed(1)}s` : `${totalSec}s`}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function VillainResult(): React.ReactElement | null {
  const runEnded = useGameStore((s) => s.runEnded);
  const { restartRun, openMode } = useGameStore.getState();
  if (!runEnded?.villain) return null;
  const { bossId, name, gems = 0 } = runEnded.villain;
  const { victory } = runEnded;
  const boss = ENEMY_MAP[bossId]!;
  const words = { boss: t(boss.nameKey), name, gems };
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div id="villain-result" className="w-full max-w-[300px] space-y-3 rounded-2xl border border-rose-400/60 bg-[#24101a] p-5 text-center shadow-2xl">
        <SpriteArt artKey={`enemy_${bossId}`} color={boss.color} className={`mx-auto h-28 w-28 ${victory ? '' : 'opacity-50 grayscale'}`} />
        <h2 className={`text-xl font-extrabold tracking-tight ${victory ? 'text-amber-300' : 'text-rose-300'}`}>{t(victory ? 'villain.won' : 'villain.lost')}</h2>
        <p className="text-xs leading-relaxed text-slate-200">{t(victory ? 'villain.wonDesc' : 'villain.lostDesc', words)}</p>
        <button type="button" id="btn-villain-again" onClick={restartRun} className="min-h-[44px] w-full rounded-xl bg-rose-500 text-sm font-bold text-white hover:bg-rose-400">
          {t('villain.again')}
        </button>
        <ClipButton />
        <button type="button" id="btn-villain-other" onClick={() => openMode('friends')} className="min-h-[44px] w-full rounded-xl border border-[#4b2435] text-sm font-bold text-slate-100 hover:bg-white/5">
          {t('villain.other')}
        </button>
      </div>
    </div>
  );
}
