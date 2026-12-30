import React, { useEffect, useState } from 'react';
import type { MapSort, SharedMap } from '../../core/types';
import { decodeMap } from '../../core/workshop';
import { WORKSHOP_CONFIG as config, t } from '../../data';
import { useMapStore } from '../cloud/mapStore';
import { useGameStore } from '../store/useGameStore';
import { WorkshopMapView } from './WorkshopMapView';
import { nameOfMap, sumOfMap } from './workshopWords';

const SORTS: MapSort[] = ['new', 'top', 'mine'];

function MapRow({ map: code, name, plays, wins, likes, isMine, isLiked }: SharedMap): React.ReactElement {
  const { like, report, remove } = useMapStore.getState();
  const startMap = useGameStore((s) => s.startMap);
  const [isAsking, setAsking] = useState(false);
  const map = decodeMap(code, config)!;
  const small = 'min-h-[40px] rounded-lg px-2.5 text-xs font-semibold';
  return (
    <li className="map-row flex gap-2.5 rounded-xl bg-[#0f172a] p-2.5">
      <div className="w-24 shrink-0"><WorkshopMapView map={map} /></div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-[11px] text-slate-200">
        <p className="text-xs font-bold text-lime-100">{nameOfMap(map)}</p>
        <p className="truncate">{t('maps.by', { name })}</p>
        <p>{sumOfMap(map)}</p>
        <p className="text-amber-200">{plays > 0 ? t('maps.beaten', { pct: Math.round((wins / plays) * 100), plays }) : t('maps.unplayed')}</p>
        {isAsking ? (
          <div className="mt-auto space-y-1">
            <p className="font-semibold text-rose-200">{t(isMine ? 'maps.removeAsk' : 'maps.reportAsk')}</p>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => void (isMine ? remove(code) : report(code))} className={`btn-map-sure ${small} flex-1 bg-rose-500 text-white`}>{t(isMine ? 'maps.remove' : 'maps.report')}</button>
              <button type="button" onClick={() => setAsking(false)} className={`${small} flex-1 border border-[#334155]`}>{t('maps.no')}</button>
            </div>
          </div>
        ) : (
          <div className="mt-auto flex gap-1.5">
            <button type="button" onClick={() => startMap(code)} className={`btn-map-play ${small} flex-1 bg-lime-300 font-bold text-slate-950`}>{t('maps.play')}</button>
            <button type="button" disabled={isMine} aria-pressed={isLiked} aria-label={t('maps.like')} onClick={() => void like(code)} className={`btn-map-like ${small} border ${isLiked ? 'border-rose-300 bg-rose-400/20 text-rose-200' : 'border-[#334155] text-slate-200'}`}>
              {isLiked ? '♥' : '♡'} {likes}
            </button>
            <button type="button" aria-label={t(isMine ? 'maps.remove' : 'maps.report')} onClick={() => setAsking(true)} className={`btn-map-ask ${small} border border-[#334155] text-slate-300`}>{isMine ? '✕' : '⚑'}</button>
          </div>
        )}
      </div>
    </li>
  );
}

/** Maps other players made, to play and to like. */
export function MapListModal({ onClose }: { onClose: () => void }): React.ReactElement {
  const { sort, rows, hasMore, failed } = useMapStore();
  const { load, more } = useMapStore.getState();
  useEffect(() => void load('new'), [load]);
  return (
    <div className="pointer-events-auto fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-3">
      <div id="map-list" role="dialog" aria-modal="true" aria-labelledby="map-list-title" className="flex max-h-full w-full max-w-[400px] flex-col gap-3 rounded-2xl border border-lime-300/50 bg-[#121a2d] p-4">
        <h3 id="map-list-title" className="text-base font-extrabold text-slate-50">{t('maps.title')}</h3>
        <div role="tablist" className="flex gap-1 rounded-lg bg-[#0b101d] p-1">
          {SORTS.map((each) => (
            <button key={each} type="button" role="tab" id={`tab-maps-${each}`} aria-selected={each === sort} onClick={() => void load(each)} className={`min-h-[40px] flex-1 rounded-md text-xs font-bold ${each === sort ? 'bg-lime-300 text-slate-950' : 'text-slate-300'}`}>
              {t(`maps.sort.${each}`)}
            </button>
          ))}
        </div>
        <ol className="min-h-24 flex-1 space-y-2 overflow-y-auto">
          {rows?.map((row) => <MapRow key={row.map} {...row} />)}
          {(failed || !rows || rows.length === 0) && (
            <li role="status" className={`py-6 text-center text-xs ${failed ? 'text-rose-300' : 'text-slate-300'}`}>
              {t(failed ? 'board.failed' : !rows ? 'board.loading' : sort === 'mine' ? 'maps.noneMine' : 'maps.none')}
            </li>
          )}
          {hasMore && (
            <li>
              <button type="button" id="btn-maps-more" onClick={() => void more()} className="min-h-[44px] w-full rounded-lg border border-[#334155] text-xs font-bold text-slate-100">{t('maps.more')}</button>
            </li>
          )}
        </ol>
        <button type="button" id="btn-maps-close" onClick={onClose} className="rounded-lg border border-[#334155] bg-[#162038] py-2.5 text-sm font-semibold text-slate-200">{t('hub.close')}</button>
      </div>
    </div>
  );
}
