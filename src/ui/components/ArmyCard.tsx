import React, { useEffect, useRef, useState } from 'react';
import { decodeArmy, encodeArmy, matchRecord } from '../../core/army';
import type { ArmyUnit } from '../../core/types';
import { ARMY_LISTS, UNIT_MAP, t } from '../../data';
import { inviteToMatch } from '../duelInvite';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

export function Faces({ army }: { army: readonly ArmyUnit[] }): React.ReactElement {
  return (
    <span className="flex min-w-0 flex-1 flex-wrap gap-0.5">
      {army.map(({ id, star, col, row }) => {
        const { nameKey, visual } = UNIT_MAP[id]!;
        return (
          <span key={`${col}${row}`} className="flex w-8 flex-col items-center" title={t(nameKey)}>
            <SpriteArt artKey={visual.textureKey} color={visual.accentColor} className="h-8 w-8" star={star} />
            <span className="-mt-1 text-[8px] leading-none text-amber-300">{'★'.repeat(star)}</span>
          </span>
        );
      })}
    </span>
  );
}

/** Lets one of the player's own squads fight the squad of a friend. */
export function ArmyCard(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const offered = useGameStore((s) => s.armyOffer);
  const startMatch = useGameStore((s) => s.startMatch);
  const card = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(offered ?? '');
  const [picked, setPicked] = useState(0);

  useEffect(() => {
    if (!offered) return;
    setText(offered);
    card.current?.scrollIntoView({ block: 'center' });
  }, [offered]);

  const foe = decodeArmy(text, ARMY_LISTS);
  const foeCode = foe && encodeArmy(foe, ARMY_LISTS);
  const record = foeCode ? matchRecord(saveState, foeCode) : null;
  const mine = saveState.armies.flatMap((code) => {
    const army = decodeArmy(code, ARMY_LISTS);
    return army ? [{ code, army }] : [];
  });
  const chosen = mine[Math.min(picked, mine.length - 1)];

  return (
    <div ref={card} id="army-card" className="space-y-2 rounded-xl border border-orange-400/50 bg-[#2c1a12] p-3">
      <h3 className="text-sm font-bold text-slate-50">{t('army.title')}</h3>
      <p className="text-[11px] leading-relaxed text-slate-300">{t('army.hint')}</p>
      <input
        id="army-code"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={t('army.placeholder')}
        aria-label={t('army.placeholder')}
        autoComplete="off"
        className="min-h-[40px] w-full rounded-lg border border-[#334155] bg-[#0b101d] px-2 font-mono text-xs text-slate-100"
      />
      {text.trim() && !foe && (
        <p id="army-error" className="text-[11px] font-semibold text-rose-300">
          {t('army.invalid')}
        </p>
      )}
      {foe && (
        <div id="army-found" className="space-y-1 rounded-lg bg-black/25 p-2.5">
          <p className="text-[11px] font-semibold text-orange-200">{t('army.foe')}</p>
          <Faces army={foe} />
          <p className="text-[11px] font-semibold text-amber-300">
            {record ? t('army.record', { wins: record.wins, tries: record.tries }) : t('army.fresh')}
          </p>
        </div>
      )}

      <p className="text-[11px] font-semibold text-slate-200">{t(mine.length > 0 ? 'army.mine' : 'army.none')}</p>
      {mine.map(({ code, army }, index) => (
        <div key={code} className={`flex items-center gap-2 rounded-lg p-1.5 ${chosen?.code === code ? 'bg-orange-400/20 ring-1 ring-orange-300' : 'bg-black/20'}`}>
          <button type="button" aria-pressed={chosen?.code === code} onClick={() => setPicked(index)} className="flex min-h-[40px] min-w-0 flex-1 text-left">
            <Faces army={army} />
          </button>
          <button
            type="button"
            onClick={() => void inviteToMatch(code)}
            className="btn-army-send min-h-[40px] shrink-0 rounded-lg border border-orange-300/60 px-3 text-xs font-bold text-orange-100 transition hover:bg-orange-400/15"
          >
            {t('duel.send')}
          </button>
        </div>
      ))}
      {foeCode && chosen && (
        <button
          type="button"
          id="btn-match-start"
          onClick={() => startMatch({ mine: chosen.code, foe: foeCode })}
          className="min-h-[40px] w-full rounded-lg bg-orange-400 text-xs font-bold text-slate-950 transition hover:bg-orange-300"
        >
          {t('army.start')}
        </button>
      )}
    </div>
  );
}
