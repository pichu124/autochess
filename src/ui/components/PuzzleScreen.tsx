import React, { useState } from 'react';
import { decodeArmy } from '../../core/army';
import { COMBAT_GRID_COLS, COMBAT_GRID_ROWS } from '../../core/combat';
import { boardArmy, isBoardFull, movePiece, puzzleFor, puzzleOfDay, triesLeftFor, type PuzzleBoard } from '../../core/puzzle';
import { getDayKey } from '../../core/quests';
import type { ArmyUnit, GridCell } from '../../core/types';
import { ARMY_LISTS, PUZZLE_CONFIG, UNIT_MAP, t } from '../../data';
import { sharePuzzle } from '../duelInvite';
import { useGameStore } from '../store/useGameStore';
import { PuzzleMarks } from './PuzzleCard';
import { SpriteArt } from './SpriteArt';

const rowsOf = (order: readonly number[]): GridCell[] => order.flatMap((row) => Array.from({ length: COMBAT_GRID_COLS }, (_, col) => ({ col, row })));
const ROWS = Array.from({ length: COMBAT_GRID_ROWS }, (_, row) => row);
const MY_CELLS = rowsOf(ROWS);
// The foe looks back at us, so its first row is the one closest to ours.
const FOE_CELLS = rowsOf([...ROWS].reverse());
const CELL = 'flex h-[60px] flex-col items-center justify-center rounded-lg border';

function Hero({ id, star }: Pick<ArmyUnit, 'id' | 'star'>): React.ReactElement {
  const { visual, nameKey } = UNIT_MAP[id]!;
  return (
    <>
      <SpriteArt artKey={visual.textureKey} color={visual.primaryColor} star={star} className="pointer-events-none h-9 w-9" />
      <span className="w-full truncate px-0.5 text-center text-[10px] font-semibold leading-[14px] text-slate-200">{t(nameKey)}</span>
      <span className="text-[8px] leading-none text-amber-300">{'★'.repeat(star)}</span>
    </>
  );
}

const nameOf = (id: string): string => t(UNIT_MAP[id]!.nameKey);

/** One small fight a day where only the places are up to the player. */
export function PuzzleScreen(): React.ReactElement | null {
  const open = useGameStore((s) => s.puzzleOpen);
  const saveState = useGameStore((s) => s.saveState);
  const gems = useGameStore((s) => s.puzzleGems);
  const [setup, setSetup] = useState<{ dayKey: string; board: PuzzleBoard }>({ dayKey: '', board: [] });
  const [picked, setPicked] = useState<number | null>(null);
  if (!open) return null;

  const { closePuzzle, tryPuzzle } = useGameStore.getState();
  const dayKey = getDayKey(Date.now());
  const puzzle = puzzleFor(dayKey, PUZZLE_CONFIG, ARMY_LISTS);
  const { marks } = puzzleOfDay(saveState, dayKey);
  const left = triesLeftFor(saveState, dayKey, PUZZLE_CONFIG);
  const isSolved = marks.includes(true);
  const board: PuzzleBoard = setup.dayKey === dayKey ? setup.board : puzzle.pieces.map(() => null);
  const foe = decodeArmy(puzzle.foe, ARMY_LISTS)!;
  const mine = left === 0 && (!isSolved || !isBoardFull(board)) ? decodeArmy(puzzle.answer, ARMY_LISTS)! : boardArmy(puzzle, board);
  const hand = puzzle.pieces.flatMap((piece, index) => (board[index] ? [] : [{ ...piece, index }]));
  const move = (index: number, cell: GridCell | null) => {
    setSetup({ dayKey, board: movePiece(board, index, cell) });
    setPicked(null);
  };
  const tapCell = (cell: GridCell) => {
    if (left === 0) return;
    const there = board.findIndex((at) => at?.col === cell.col && at.row === cell.row);
    if (picked !== null && picked !== there) move(picked, cell);
    else setPicked(there >= 0 && picked === null ? there : null);
  };
  const word = isSolved ? (gems > 0 ? t('puzzle.solved', { gems }) : t('puzzle.solvedBefore')) : left === 0 ? t('puzzle.failed') : marks.length > 0 ? t('puzzle.lost') : t('puzzle.how');

  return (
    <div id="puzzle-screen" role="dialog" aria-modal="true" aria-labelledby="puzzle-title" className="pointer-events-auto absolute inset-0 z-[45] flex flex-col gap-2 overflow-y-auto bg-[#0b101d] p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="puzzle-title" className="text-base font-extrabold text-sky-200">{t('puzzle.title')}</h2>
        <PuzzleMarks marks={marks} />
        <button type="button" id="btn-puzzle-close" onClick={closePuzzle} className="min-h-[40px] rounded-lg border border-[#334155] bg-[#162038] px-3 text-xs font-bold text-slate-200">
          {t('puzzle.close')}
        </button>
      </div>

      <p className="text-[11px] font-bold text-rose-200">{t('puzzle.foe')}</p>
      <div id="puzzle-foe" className="grid grid-cols-4 gap-1">
        {FOE_CELLS.map((cell) => {
          const unit = foe.find(({ col, row }) => col === cell.col && row === cell.row);
          return (
            <div key={`${cell.col},${cell.row}`} className={`${CELL} ${unit ? 'border-rose-400/50 bg-[#2a1220]' : 'border-[#24324f]/60 bg-[#0f172a]/60'}`}>
              {unit && <Hero {...unit} />}
            </div>
          );
        })}
      </div>
      <div className="h-px shrink-0 bg-amber-300/60" />
      <p className="text-[11px] font-bold text-emerald-200">{t('puzzle.mine')}</p>
      <div id="puzzle-mine" className="grid grid-cols-4 gap-1">
        {MY_CELLS.map((cell) => {
          const unit = mine.find(({ col, row }) => col === cell.col && row === cell.row);
          const at = picked === null ? null : board[picked];
          const isPicked = at?.col === cell.col && at.row === cell.row;
          return (
            <button
              key={`${cell.col},${cell.row}`}
              type="button"
              data-puzzle-cell={`${cell.col},${cell.row}`}
              disabled={left === 0}
              aria-label={t('formation.cell', { row: cell.row + 1, col: cell.col + 1 }) + (unit ? `: ${nameOf(unit.id)}` : '')}
              onClick={() => tapCell(cell)}
              className={`${CELL} ${isPicked ? 'border-amber-300 bg-amber-500/20' : unit ? 'border-emerald-500/50 bg-[#1a2642]' : picked !== null ? 'border-dashed border-sky-400/80 bg-sky-500/10' : 'border-dashed border-[#334155] bg-[#0f172a]'}`}
            >
              {unit && <Hero {...unit} />}
            </button>
          );
        })}
      </div>

      {left > 0 && hand.length > 0 && (
        <div id="puzzle-hand" className="grid grid-cols-6 gap-1">
          {hand.map(({ id, star, index }) => (
            <button key={index} type="button" data-piece={index} aria-label={nameOf(id)} aria-pressed={picked === index} onClick={() => setPicked(picked === index ? null : index)} className={`${CELL} ${picked === index ? 'border-amber-300 bg-amber-500/20' : 'border-sky-400/50 bg-[#162038]'}`}>
              <Hero id={id} star={star} />
            </button>
          ))}
        </div>
      )}

      <p id="puzzle-word" className={`text-center text-xs font-semibold ${isSolved ? 'text-emerald-300' : marks.length > 0 ? 'text-rose-200' : 'text-slate-300'}`}>{word}</p>
      {left > 0 ? (
        <button type="button" id="btn-puzzle-fight" disabled={!isBoardFull(board)} onClick={() => tryPuzzle(dayKey, boardArmy(puzzle, board))} className="mt-auto min-h-[48px] shrink-0 rounded-xl border border-amber-300 bg-amber-400 text-sm font-bold text-slate-950 disabled:border-[#334155] disabled:bg-[#1e293b] disabled:text-slate-300">
          {hand.length > 0 ? t('puzzle.fill', { left: hand.length }) : t('puzzle.fight', { left })}
        </button>
      ) : (
        <div className="mt-auto space-y-2">
          <p className="text-center text-[11px] text-slate-300">{t('puzzle.tomorrow')}</p>
          <button type="button" id="btn-puzzle-send" onClick={() => void sharePuzzle(dayKey, marks)} className="min-h-[48px] w-full rounded-xl border border-sky-300 bg-sky-400 text-sm font-bold text-slate-950">
            {t('puzzle.send')}
          </button>
        </div>
      )}
    </div>
  );
}
