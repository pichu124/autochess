import React, { useEffect, useState } from 'react';
import type { BoardId, CloudRow } from '../../core/types';
import { CLOUD_CONFIG, t } from '../../data';
import { boardEntry } from '../../core/boards';
import { getDayKey } from '../../core/quests';
import { useCloudStore } from '../cloud/cloudStore';
import { useGameStore } from '../store/useGameStore';

const MEDALS = ['bg-amber-300 text-amber-950', 'bg-slate-300 text-slate-900', 'bg-orange-400 text-orange-950'];

function Row({ rank, name, score, isMe }: CloudRow): React.ReactElement {
  return (
    <li className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm ${isMe ? 'bg-cyan-400/25 font-bold text-cyan-50' : 'bg-[#0f172a] text-slate-100'}`}>
      <span className={`flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1 text-xs font-bold tabular-nums ${MEDALS[rank - 1] ?? 'text-slate-300'}`}>{rank}</span>
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <span className="shrink-0 tabular-nums">{score.toLocaleString('vi-VN')}</span>
    </li>
  );
}

/** Everyone's best scores: today's challenge, the tower, and this week's boss. */
export function BoardModal({ first, onClose }: { first: BoardId; onClose: () => void }): React.ReactElement {
  const { name, board: held, boardFailed } = useCloudStore();
  const { loadBoard, setName } = useCloudStore.getState();
  const [id, setId] = useState(first);
  const best = useGameStore((s) => boardEntry(id, s.saveState, getDayKey(Date.now())).score);
  const [typed, setTyped] = useState(name ?? '');
  const [editing, setEditing] = useState(name === null);
  const board = held?.id === id ? held : null;
  useEffect(() => void loadBoard(id), [loadBoard, id, best]);

  const join = (event: React.FormEvent) => {
    event.preventDefault();
    if (!setName(typed)) return;
    setEditing(false);
    void loadBoard(id);
  };

  return (
    <div className="pointer-events-auto fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-3">
      <div id="board" role="dialog" aria-modal="true" aria-labelledby="board-title" className="flex max-h-full w-full max-w-[380px] flex-col gap-3 rounded-2xl border border-cyan-400/50 bg-[#121a2d] p-4">
        <div>
          <h3 id="board-title" className="text-base font-extrabold text-slate-50">{t(`board.title.${id}`)}</h3>
          <p className="text-xs text-slate-300">{t('board.people', { total: board?.total ?? 0 })}</p>
        </div>
        {CLOUD_CONFIG.boards.length > 1 && (
          <div role="tablist" className="flex gap-1 rounded-lg bg-[#0b101d] p-1">
            {CLOUD_CONFIG.boards.map((each) => (
              <button
                key={each}
                type="button"
                role="tab"
                id={`tab-board-${each}`}
                aria-selected={each === id}
                onClick={() => setId(each)}
                className={`min-h-[36px] flex-1 rounded-md text-xs font-bold ${each === id ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'}`}
              >
                {t(`board.tab.${each}`)}
              </button>
            ))}
          </div>
        )}
        <ol className="min-h-24 flex-1 space-y-1 overflow-y-auto">
          {board?.rows.map((row) => <Row key={row.rank} {...row} />)}
          {board?.mine && board.mine.rank > board.rows.length && (
            <>
              <li className="text-center text-slate-500" aria-hidden>···</li>
              <Row {...board.mine} />
            </>
          )}
          {(boardFailed || !board || board.total === 0) && (
            <li role="status" className={`py-6 text-center text-xs ${boardFailed ? 'text-rose-300' : 'text-slate-400'}`}>
              {t(boardFailed ? 'board.failed' : board ? 'board.empty' : 'board.loading')}
            </li>
          )}
        </ol>
        {editing ? (
          <form onSubmit={join} className="space-y-1.5">
            <label className="block text-xs text-slate-300" htmlFor="board-name">{t('board.nameHint')}</label>
            <div className="flex gap-2">
              <input id="board-name" value={typed} maxLength={16} autoComplete="off" onChange={(event) => setTyped(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#334155] bg-[#0b101d] px-2.5 py-2 text-sm text-slate-100" />
              <button type="submit" id="btn-board-join" disabled={typed.trim().length < 2} className="shrink-0 rounded-lg bg-cyan-400 px-3 text-sm font-bold text-slate-950 disabled:bg-[#1e293b] disabled:text-slate-400">
                {t('board.join')}
              </button>
            </div>
          </form>
        ) : (
          <p className="flex items-center justify-between gap-2 text-xs text-slate-300">
            <span className="min-w-0 truncate">{t(best > 0 ? 'board.as' : `board.noScore.${id}`, { name: name ?? '' })}</span>
            <button type="button" id="btn-board-rename" onClick={() => setEditing(true)} className="shrink-0 px-2 py-1.5 font-semibold text-cyan-200 underline">
              {t('board.rename')}
            </button>
          </p>
        )}
        <button type="button" id="btn-board-close" onClick={onClose} className="rounded-lg border border-[#334155] bg-[#162038] py-2.5 text-sm font-semibold text-slate-200">
          {t('hub.close')}
        </button>
      </div>
    </div>
  );
}
