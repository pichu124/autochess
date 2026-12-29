import React, { useState } from 'react';
import { BOSS_PIECE, cellsOf, clearCell, encodeMap, isPlayable, newMap, piecesOf, placePiece } from '../../core/workshop';
import type { WorkshopMap } from '../../core/types';
import { ENEMY_MAP, STAGE_MAP, WORKSHOP_CONFIG as config, t } from '../../data';
import { inviteToMap } from '../duelInvite';
import { useGameStore } from '../store/useGameStore';
import { PieceIcon, WorkshopMapView } from './WorkshopMapView';

const PIECES = [BOSS_PIECE, ...piecesOf(config)];

function Choice({ id, label, value, options, onChange }: { id: string; label: string; value: number; options: string[]; onChange: (value: number) => void }): React.ReactElement {
  return (
    <label className="min-w-0 flex-1 text-[10px] text-slate-400" htmlFor={id}>
      {label}
      <select id={id} value={value} onChange={(event) => onChange(Number(event.target.value))} className="mt-0.5 min-h-[36px] w-full rounded-lg border border-[#334155] bg-[#0b101d] px-1.5 text-xs text-slate-100">
        {options.map((option, index) => (
          <option key={option} value={index}>{option}</option>
        ))}
      </select>
    </label>
  );
}

/** Puts a map together from ready pieces. Every change is kept at once. */
export function WorkshopEditor({ start, onClose }: { start: WorkshopMap; onClose: () => void }): React.ReactElement {
  const { keepDraft, startMap, pushToast } = useGameStore.getState();
  const maps = useGameStore((s) => s.saveState.workshop.maps);
  const [map, setMap] = useState(start);
  const [picked, setPicked] = useState(PIECES[3]!);
  const code = encodeMap(map, config);
  const playable = isPlayable(map);
  const beaten = maps.some((entry) => entry.code === code && entry.wins > 0);

  const change = (next: WorkshopMap) => {
    setMap(next);
    keepDraft(encodeMap(next, config));
  };
  const tap = (cell: number) => {
    const standing = cellsOf(map)[cell];
    if (standing === BOSS_PIECE) return;
    if (standing) return change(clearCell(map, cell));
    const next = placePiece(map, picked, cell, config);
    if (next) change(next);
    else pushToast(t('workshop.blocked'), 'warning');
  };

  const button = 'min-h-[44px] flex-1 rounded-lg text-sm font-bold transition disabled:cursor-not-allowed disabled:bg-[#1e293b] disabled:text-slate-400';
  return (
    <div className="pointer-events-auto fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-2">
      <div id="workshop-editor" role="dialog" aria-modal="true" aria-labelledby="workshop-editor-title" className="flex max-h-full w-full max-w-[400px] flex-col gap-2 overflow-y-auto rounded-2xl border border-lime-300/50 bg-[#121a2d] p-3">
        <h3 id="workshop-editor-title" className="text-base font-extrabold text-slate-50">{t('workshop.title')}</h3>
        <div className="flex gap-2">
          <Choice id="workshop-look" label={t('workshop.look')} value={map.place} options={config.places.map(({ id }) => t(STAGE_MAP[id]!.nameKey))} onChange={(place) => change({ ...map, place })} />
          <Choice id="workshop-boss" label={t('workshop.boss')} value={map.boss} options={config.bosses.map((id) => t(ENEMY_MAP[id]!.nameKey))} onChange={(boss) => change({ ...map, boss })} />
          <Choice id="workshop-strength" label={t('workshop.foes')} value={map.strength} options={config.strengths.map((_, i) => t(`workshop.strength.${i}`))} onChange={(strength) => change({ ...map, strength })} />
        </div>
        <WorkshopMapView map={map} onTap={tap} />
        <p className="text-center text-[10px] font-semibold text-slate-300">{t('workshop.start')}</p>
        <div className="grid grid-cols-6 gap-1">
          {PIECES.map((piece) => (
            <button
              key={piece}
              type="button"
              data-piece={piece}
              aria-pressed={piece === picked}
              onClick={() => setPicked(piece)}
              className={`flex min-h-[44px] flex-col items-center justify-between rounded-lg p-0.5 text-[9px] font-semibold leading-tight ${piece === picked ? 'bg-lime-300 text-slate-950' : 'bg-[#0b101d] text-slate-200'}`}
            >
              <PieceIcon piece={piece} boss={map.boss} className={`h-7 w-7 ${piece === picked ? 'rounded bg-slate-900' : ''}`} />
              {t(`workshop.piece.${piece}`)}
            </button>
          ))}
        </div>
        <p id="workshop-tip" role="status" className={`text-[11px] leading-snug ${beaten ? 'text-emerald-200' : 'text-slate-300'}`}>
          {t(!playable ? 'workshop.pick' : beaten ? 'workshop.canSend' : 'workshop.needWin')}
        </p>
        <div className="flex gap-2">
          <button type="button" id="btn-workshop-test" disabled={!playable} onClick={() => startMap(code)} className={`${button} bg-lime-300 text-slate-950 hover:bg-lime-200`}>
            {t(playable ? 'workshop.test' : 'workshop.needCamp')}
          </button>
          <button type="button" id="btn-workshop-send" disabled={!beaten} onClick={() => void inviteToMap(code)} className={`${button} bg-cyan-400 text-slate-950 hover:bg-cyan-300`}>
            {t('duel.send')}
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" id="btn-workshop-clear" onClick={() => change({ ...newMap(config), place: map.place, boss: map.boss, strength: map.strength })} className={`${button} border border-[#334155] text-slate-200`}>
            {t('workshop.clear')}
          </button>
          <button type="button" id="btn-workshop-close" onClick={onClose} className={`${button} border border-[#334155] bg-[#162038] text-slate-200`}>
            {t('hub.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
