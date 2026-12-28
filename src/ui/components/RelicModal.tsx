import React from 'react';
import { RELIC_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

export function RelicIcon({ id, className }: { id: string; className: string }): React.ReactElement {
  const relic = RELIC_MAP[id];
  return <SpriteArt artKey={relic?.iconKey ?? ''} color={relic?.color ?? '#64748b'} className={className} />;
}

function RelicText({ id }: { id: string }): React.ReactElement | null {
  const relic = RELIC_MAP[id];
  if (!relic) return null;
  return (
    <span className="min-w-0 flex-1">
      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-bold" style={{ color: relic.color }}>
        {t(relic.nameKey)}
        {relic.cursed && (
          <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">{t('relic.cursed')}</span>
        )}
      </span>
      <span className="mt-0.5 block text-[12px] leading-snug text-slate-200">{t(relic.descriptionKey)}</span>
      {relic.cursed && <span className="mt-0.5 block text-[12px] font-semibold leading-snug text-rose-300">{t(`relic.${id}.price`)}</span>}
    </span>
  );
}

/** One of three relics after a camp; the game waits. */
export function RelicModal(): React.ReactElement | null {
  const options = useGameStore((s) => s.relicOptions);
  if (!options) return null;
  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="relic-title"
        className="w-full max-w-[340px] space-y-3 rounded-2xl border border-violet-400/50 bg-[#121a2d] p-4 shadow-2xl"
      >
        <div className="text-center">
          <h2 id="relic-title" className="text-lg font-extrabold tracking-tight text-violet-200">
            {t('relic.title')}
          </h2>
          <p className="mt-0.5 text-xs text-slate-300">{t('relic.subtitle')}</p>
        </div>
        <div className="space-y-2">
          {options.map((id) => (
            <button
              key={id}
              type="button"
              data-relic={id}
              onClick={() => EventBus.emit('relic:selected', { relicId: id })}
              className={`flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                RELIC_MAP[id]?.cursed ? 'border-rose-500/70 bg-[#2a1226] hover:bg-[#3a1833]' : 'border-[#334155] bg-[#162038] hover:border-violet-300 hover:bg-[#1e2d4f]'
              }`}
            >
              <RelicIcon id={id} className="h-16 w-16 shrink-0" />
              <RelicText id={id} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** What the player owns, with what each one does. */
export function RelicList({ ids }: { ids: readonly string[] }): React.ReactElement | null {
  if (ids.length === 0) return null;
  return (
    <div className="space-y-1.5 rounded-xl border border-violet-400/30 bg-[#162038] p-2.5">
      <p className="text-[11px] font-semibold text-violet-200">{t('relic.owned', { count: ids.length })}</p>
      {ids.map((id) => (
        <div key={id} className="flex items-center gap-2">
          <RelicIcon id={id} className="h-10 w-10 shrink-0" />
          <RelicText id={id} />
        </div>
      ))}
    </div>
  );
}
