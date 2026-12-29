import React from 'react';
import { BOSS_PIECE, cellsOf } from '../../core/workshop';
import type { WorkshopMap } from '../../core/types';
import { ENEMY_MAP, STAGE_MAP, WORKSHOP_CONFIG as config, t } from '../../data';
import { SpriteArt } from './SpriteArt';

const CHEST = <path d="M3 8a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v8H3zM3 9.5h14M10 8v4" />;
const SHRINE = <path d="M10 3v14M4 8.5h12M6 17h8" />;

/** Small picture of a camp, a boss, a chest or a shrine. */
export function PieceIcon({ piece, boss, className }: { piece: string; boss: number; className: string }): React.ReactElement {
  if (piece === 'chest' || piece === 'shrine') {
    return (
      <svg viewBox="0 0 20 20" className={`${className} ${piece === 'chest' ? 'text-amber-300' : 'text-emerald-300'}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {piece === 'chest' ? CHEST : SHRINE}
      </svg>
    );
  }
  const id = piece === BOSS_PIECE ? config.bosses[boss]! : config.packs.find((pack) => pack.id === piece)!.enemies[0]!.archetypeId;
  return <SpriteArt artKey={`enemy_${id}`} color={ENEMY_MAP[id]!.color} className={className} />;
}

interface WorkshopMapViewProps {
  map: WorkshopMap;
  /** Leave out to only show the map. */
  onTap?: (cell: number) => void;
}

/** The map from above, start at the bottom. */
export function WorkshopMapView({ map, onTap }: WorkshopMapViewProps): React.ReactElement {
  const cells = cellsOf(map);
  const color = STAGE_MAP[config.places[map.place]!.id]!.themeColor;
  return (
    <div className="grid gap-0.5 rounded-lg p-1" style={{ gridTemplateColumns: `repeat(${config.cols}, minmax(0, 1fr))`, backgroundColor: `${color}55` }}>
      {Array.from({ length: config.cols * config.rows }, (_, cell) => {
        const piece = cells[cell];
        const icon = piece && <PieceIcon piece={piece} boss={map.boss} className={piece === BOSS_PIECE ? 'h-full w-full' : 'h-4/5 w-4/5'} />;
        const look = `flex aspect-[3/2] items-center justify-center rounded ${piece === BOSS_PIECE ? 'bg-rose-500/45' : piece ? 'bg-black/45' : 'bg-black/20'}`;
        if (!onTap) return <span key={cell} className={look}>{icon}</span>;
        const label = t('workshop.cell', { row: Math.floor(cell / config.cols) + 1, col: (cell % config.cols) + 1, piece: t(piece ? `workshop.piece.${piece}` : 'workshop.empty') });
        return (
          <button key={cell} type="button" data-cell={cell} aria-label={label} onClick={() => onTap(cell)} className={`${look} hover:ring-1 hover:ring-white/50`}>
            {icon}
          </button>
        );
      })}
    </div>
  );
}
