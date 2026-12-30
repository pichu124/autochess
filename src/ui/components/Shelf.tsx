import React, { useEffect, useState } from 'react';
import { t } from '../../data';

export interface ShelfItem {
  id: string;
  card: React.ReactElement;
}

/** Ways to play as short rows. One at a time unfolds into its card. */
export function Shelf({ items, shown }: { items: ShelfItem[]; shown: string | null }): React.ReactElement {
  const [open, setOpen] = useState(shown);
  useEffect(() => {
    if (!shown) return;
    setOpen(shown);
    document.getElementById(`shelf-${shown}`)?.scrollIntoView({ block: 'nearest' });
  }, [shown]);
  return (
    <>
      {items.map(({ id, card }) =>
        id === open ? (
          <div key={id} id={`shelf-${id}`}>
            {card}
          </div>
        ) : (
          <button key={id} type="button" id={`btn-shelf-${id}`} aria-expanded={false} onClick={() => setOpen(id)} className="flex min-h-[52px] w-full items-center gap-2 rounded-xl border border-[#24324f] bg-[#121a2d] px-3 py-1.5 text-left transition hover:bg-[#1e2c4d]">
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-slate-100">{t(`${id}.title`)}</span>
              <span className="block truncate text-[11px] text-slate-400">{t(`mode.line.${id}`)}</span>
            </span>
            <span aria-hidden className="shrink-0 text-slate-400">›</span>
          </button>
        ),
      )}
    </>
  );
}
