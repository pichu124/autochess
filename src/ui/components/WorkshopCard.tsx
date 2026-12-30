import React, { useEffect, useRef, useState } from 'react';
import { decodeMap, encodeMap, isPlayable, newMap } from '../../core/workshop';
import type { WorkshopMap } from '../../core/types';
import { CLOUD_CONFIG, WORKSHOP_CONFIG as config, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { MapListModal } from './MapListModal';
import { ShareMapButton } from './ShareMapButton';
import { WorkshopEditor } from './WorkshopEditor';
import { WorkshopMapView } from './WorkshopMapView';
import { nameOfMap, sumOfMap } from './workshopWords';

const RECENT = 3;

/** Plays maps made by friends, and makes new ones. */
export function WorkshopCard(): React.ReactElement {
  const { draft, maps } = useGameStore((s) => s.saveState.workshop);
  const offered = useGameStore((s) => s.mapOffer);
  const startMap = useGameStore((s) => s.startMap);
  const card = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(offered ?? '');
  const [editing, setEditing] = useState<WorkshopMap | null>(null);
  const [isListOpen, setListOpen] = useState(false);
  const decoded = decodeMap(text, config);
  const found = decoded && isPlayable(decoded) ? decoded : null;
  const record = found && maps.find(({ code }) => code === encodeMap(found, config));

  useEffect(() => {
    if (!offered) return;
    setText(offered);
    card.current?.scrollIntoView({ block: 'center' });
  }, [offered]);

  return (
    <div ref={card} id="workshop-card" className="space-y-2 rounded-xl border border-lime-300/50 bg-[#18240f] p-3">
      <h3 className="text-sm font-bold text-slate-50">{t('workshop.title')}</h3>
      <p className="text-[11px] leading-relaxed text-slate-300">{t('workshop.hint')}</p>
      {CLOUD_CONFIG.maps && (
        <button type="button" id="btn-maps-open" onClick={() => setListOpen(true)} className="min-h-[44px] w-full rounded-lg bg-lime-300 text-xs font-bold text-slate-950 transition hover:bg-lime-200">
          {t('maps.open')}
        </button>
      )}
      <button type="button" id="btn-workshop-edit" onClick={() => setEditing((draft && decodeMap(draft, config)) || newMap(config))} className={`min-h-[40px] w-full rounded-lg text-xs font-bold transition ${CLOUD_CONFIG.maps ? 'border border-lime-300/60 text-lime-100' : 'bg-lime-300 text-slate-950 hover:bg-lime-200'}`}>
        {t('workshop.edit')}
      </button>
      <input
        id="workshop-code"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t('workshop.placeholder')}
        aria-label={t('workshop.placeholder')}
        autoComplete="off"
        className="min-h-[40px] w-full rounded-lg border border-[#334155] bg-[#0b101d] px-2 font-mono text-xs text-slate-100"
      />
      {text.trim() && !found && <p id="workshop-error" className="text-[11px] font-semibold text-rose-300">{t('workshop.invalid')}</p>}
      {found && (
        <div id="workshop-found" className="flex gap-3 rounded-lg bg-black/25 p-2.5">
          <div className="w-28 shrink-0"><WorkshopMapView map={found} /></div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="text-xs font-bold text-lime-100">{nameOfMap(found)}</p>
            <p className="text-[11px] text-slate-200">{sumOfMap(found)}</p>
            <p className="text-[11px] font-semibold text-amber-300">{record ? t('workshop.record', { wins: record.wins, tries: record.tries }) : t('workshop.fresh')}</p>
            <button type="button" id="btn-workshop-play" onClick={() => startMap(text)} className="min-h-[40px] rounded-lg bg-lime-300 text-xs font-bold text-slate-950 transition hover:bg-lime-200">
              {t('workshop.play')}
            </button>
            <button type="button" id="btn-workshop-copy" onClick={() => setEditing(found)} className="min-h-[36px] rounded-lg border border-lime-300/60 text-xs font-bold text-lime-100">
              {t('workshop.copyToEdit')}
            </button>
            {record && record.wins > 0 && <ShareMapButton key={record.code} code={record.code} />}
          </div>
        </div>
      )}
      {maps.length > 0 && <p className="text-[11px] font-semibold text-slate-200">{t('workshop.recent')}</p>}
      {maps.slice(0, RECENT).map(({ code, wins, tries }) => {
        const map = decodeMap(code, config);
        return (
          map && (
            <button key={code} type="button" onClick={() => setText(code)} className="btn-workshop-recent flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg bg-black/20 px-2 text-left text-[11px] text-slate-200">
              <span className="min-w-0 truncate">{nameOfMap(map)}</span>
              <span className="shrink-0 text-amber-300">{t('workshop.record', { wins, tries })}</span>
            </button>
          )
        );
      })}
      <p className="text-[10px] text-slate-400">{t('workshop.noReward')}</p>
      {isListOpen && <MapListModal onClose={() => setListOpen(false)} />}
      {editing && <WorkshopEditor start={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
