import React, { useState } from 'react';
import { decodeArmy } from '../../core/army';
import { pickFoes } from '../../core/ladder';
import { beatenBosses } from '../../core/villain';
import { ARMY_LISTS, ENEMY_MAP, LADDER_CONFIG, STAGES, VILLAIN_CONFIG, t } from '../../data';
import { pointsOf, useLadderStore } from '../cloud/ladderStore';
import { useGameStore } from '../store/useGameStore';
import { Faces } from './ArmyCard';
import { SpriteArt } from './SpriteArt';

/** Plays a beaten boss against the squads of other players. */
export function VillainCard(): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const startVillain = useGameStore((s) => s.startVillain);
  const { view, foes } = useLadderStore();
  const bosses = beatenBosses(saveState, STAGES);
  const last = useGameStore((s) => s.runState?.villain?.bossId);
  const [chosen, setChosen] = useState<string | undefined>(last);
  const bossId = chosen && bosses.includes(chosen) ? chosen : bosses.at(-1);
  // Squads of the game stand in until the table of players has come.
  const squads = foes.length > 0 ? foes : pickFoes([], pointsOf(view), LADDER_CONFIG, ARMY_LISTS);
  const wins = (bossId && saveState.villain.wins[bossId]) || 0;

  return (
    <div id="villain-card" className="space-y-2 rounded-xl border border-rose-400/60 bg-[#24101a] p-3">
      <h3 className="text-sm font-bold text-slate-50">{t('villain.title')}</h3>
      <p className="text-[11px] leading-relaxed text-slate-300">{t('villain.hint')}</p>
      {!bossId ? (
        <p className="text-xs font-semibold text-slate-400">{t('villain.locked')}</p>
      ) : (
        <>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {bosses.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === bossId}
                aria-label={t(ENEMY_MAP[id]!.nameKey)}
                onClick={() => setChosen(id)}
                className={`btn-villain-boss h-16 w-16 shrink-0 rounded-xl border ${id === bossId ? 'border-rose-300 bg-rose-500/30' : 'border-[#4b2435] bg-black/25'}`}
              >
                <SpriteArt artKey={`enemy_${id}`} color={ENEMY_MAP[id]!.color} className="h-full w-full" />
              </button>
            ))}
          </div>
          <p className="flex justify-between gap-2 text-[11px] font-bold text-rose-100">
            <span>{t('villain.pick', { name: t(ENEMY_MAP[bossId]!.nameKey) })}</span>
            {wins > 0 && <span className="shrink-0 text-amber-200">{t('villain.wins', { count: wins })}</span>}
          </p>
          <p className="text-[11px] leading-relaxed text-slate-300">{t('villain.prize', { gems: VILLAIN_CONFIG.prizes[Math.min(wins, VILLAIN_CONFIG.prizes.length - 1)]! })}</p>
          <p className="text-[11px] font-semibold text-slate-200">{t('villain.squads')}</p>
          {squads.map((foe) => {
            const name = foe.name.startsWith('ladder.house.') ? t(foe.name) : foe.name;
            return (
              <div key={foe.id} className="flex items-center gap-2 rounded-lg bg-black/25 p-1.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold text-slate-50">{t('villain.squadOf', { name })}</p>
                  <Faces army={decodeArmy(foe.army, ARMY_LISTS)!} />
                </div>
                <button type="button" onClick={() => startVillain({ bossId, army: foe.army, name })} className="btn-start-villain min-h-[44px] shrink-0 rounded-lg bg-rose-500 px-3 text-xs font-bold text-white hover:bg-rose-400">
                  {t('villain.start')}
                </button>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
