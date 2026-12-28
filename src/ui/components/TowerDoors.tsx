import React from 'react';
import { prizeGold } from '../../core/tower';
import type { TowerDoor } from '../../core/types';
import { TOWER_CONFIG, t } from '../../data';
import { EventBus } from '../../game/EventBus';

const DOOR =
  'pointer-events-auto flex flex-1 flex-col items-center gap-0.5 rounded-t-[40px] rounded-b-xl border-2 px-2 pb-2 pt-3 text-center shadow-lg transition';

/** Two ways into the next floor: the usual fight, or a harder one with a prize. */
export function TowerDoors({ floor, door }: { floor: number; door: TowerDoor }): React.ReactElement {
  const prize = TOWER_CONFIG.doors.prizes.find((entry) => entry.id === door.prizeId);
  const gold = prize ? prizeGold(prize, floor) : 0;

  return (
    <div className="mx-auto flex max-w-[330px] items-stretch gap-2.5">
      <button
        type="button"
        id="btn-tower-enter"
        onClick={() => EventBus.emit('tower:enterFloor', {})}
        className={`${DOOR} border-indigo-200 bg-indigo-600/95 text-white hover:bg-indigo-500`}
      >
        <span className="text-sm font-extrabold">{t('tower.door.easy')}</span>
        <span className="text-[11px] font-semibold text-indigo-100">{t('tower.floor', { floor })}</span>
        <span className="text-[11px] text-indigo-100">{t('tower.door.easyDesc')}</span>
      </button>
      <button
        type="button"
        id="btn-tower-hard"
        onClick={() => EventBus.emit('tower:enterFloor', { hard: true })}
        className={`${DOOR} border-amber-300 bg-rose-800/95 text-white hover:bg-rose-700`}
      >
        <span className="text-sm font-extrabold">{t('tower.door.hard')}</span>
        <span className="text-[11px] font-semibold text-rose-100">{t(`tower.risk.${door.riskId}`)}</span>
        <span id="tower-prize" className="text-[11px] font-bold text-amber-200">
          {t('tower.door.prize', { prize: t(`tower.prize.${door.prizeId}`, { gold }) })}
        </span>
      </button>
    </div>
  );
}
