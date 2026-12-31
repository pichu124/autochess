import React from 'react';
import { openTalents } from '../../core/companions';
import { COMPANION_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

/** Opens the companions; the dot says that one of them can learn something. */
export function CompanionChip(): React.ReactElement | null {
  const companions = useGameStore((s) => s.saveState.companions);
  const setOpen = useGameStore((s) => s.setCompanionsOpen);
  const ids = Object.keys(companions.known);
  if (ids.length === 0) return null;
  const isWaiting = ids.some((id) => openTalents(companions, id, COMPANION_CONFIG) !== null);
  return (
    <button
      type="button"
      id="btn-companions"
      onClick={() => setOpen(true)}
      className="pointer-events-auto relative min-h-[40px] shrink-0 rounded-full border border-emerald-300/50 bg-[#10291f]/90 px-3 text-xs font-bold text-emerald-100 shadow-lg"
    >
      {t('companion.chip')}
      {isWaiting && (
        <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-[#090d16] bg-amber-400">
          <span className="sr-only">{t('companion.chip.waiting')}</span>
        </span>
      )}
    </button>
  );
}
