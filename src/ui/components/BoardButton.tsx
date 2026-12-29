import React, { useState } from 'react';
import type { BoardId } from '../../core/types';
import { CLOUD_CONFIG, t } from '../../data';
import { isCloudReady } from '../cloud/cloudStore';
import { BoardModal } from './BoardModal';

/** Opens the boards at one of them; not there while the server does not know that board. */
export function BoardButton({ board }: { board: BoardId }): React.ReactElement | null {
  const [isOpen, setOpen] = useState(false);
  if (!isCloudReady || !CLOUD_CONFIG.boards.includes(board)) return null;
  return (
    <>
      <button type="button" id={board === 'daily' ? 'btn-open-board' : `btn-open-board-${board}`} onClick={() => setOpen(true)} className="w-full rounded-lg border border-cyan-400/50 py-2 text-xs font-bold text-cyan-100">
        {t('board.open')}
      </button>
      {isOpen && <BoardModal first={board} onClose={() => setOpen(false)} />}
    </>
  );
}
