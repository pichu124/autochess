import React, { useState } from 'react';
import { canBuild, houseLevel, residents } from '../../core/village';
import type { VillageResident } from '../../core/types';
import { ENEMY_MAP, VILLAGE_CONFIG, t } from '../../data';
import { bakedUrl } from '../../game/art/baked';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

/** What stands at one end of a path and who strolls about; also shown after some time away. */
export function VillageView({ chosen, onHouse, talk }: { chosen?: string | null; onHouse?: (id: string) => void; talk?: boolean }): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const [said, setSaid] = useState<{ id: string; line: number } | null>(null);
  const people = residents(saveState, VILLAGE_CONFIG);
  const speaker = people.find(({ id }) => id === said?.id);

  // The picture is a little taller than wide, so sizes count for less from top to bottom.
  const head = speaker ? speaker.y - speaker.size * 0.82 : 0;
  const speak = ({ id }: VillageResident) => setSaid({ id, line: said?.id === id && said.line === 1 ? 2 : 1 });
  // Whoever stands lower in the picture is nearer.
  const depth = (y: number) => ({ zIndex: Math.round(y) });

  return (
    <div className="relative w-full select-none" style={{ aspectRatio: '720 / 880', backgroundColor: '#4b9150' }}>
      <img src={bakedUrl('village_land') ?? ''} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
      {VILLAGE_CONFIG.houses.map(({ id, x, y }) => {
        const level = houseLevel(saveState, id);
        const picture = <img src={bakedUrl(level === 0 ? 'village_plot' : `village_${id}_${level}`) ?? ''} alt="" draggable={false} className="w-full" />;
        const place = { left: `${x}%`, top: `${y}%`, width: '35%', transform: 'translate(-50%, -78%)', ...depth(y) };
        if (!onHouse) {
          return (
            <div key={id} className="absolute" style={place}>
              {picture}
            </div>
          );
        }
        return (
          <button key={id} type="button" id={`btn-house-${id}`} aria-pressed={chosen === id} onClick={() => onHouse(id)} className="absolute" style={place}>
            <span className={`block ${chosen === id ? 'drop-shadow-[0_0_8px_#fde68a]' : ''}`}>{picture}</span>
            <span
              className={`absolute bottom-[4%] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                chosen === id ? 'border-amber-300 bg-amber-300 text-slate-950' : 'border-slate-900/40 bg-[#0f172a]/85 text-slate-100'
              }`}
            >
              {t(`village.house.${id}.name`)} {level > 0 && level}
            </span>
            {canBuild(saveState, id, VILLAGE_CONFIG) === 'ready' && (
              <span className="absolute right-[12%] top-[18%] flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-900 bg-emerald-400 text-sm font-extrabold text-slate-950">
                ↑
              </span>
            )}
          </button>
        );
      })}
      {people.map((person, i) => {
        const { id, x, y, size } = person;
        return (
          <button
            key={id}
            type="button"
            id={`btn-resident-${id}`}
            disabled={!talk}
            aria-label={t(ENEMY_MAP[id]!.nameKey)}
            onClick={() => speak(person)}
            className="village-stroll absolute"
            style={{ left: `${x - size / 2}%`, top: `${y}%`, width: `${size}%`, animationDelay: `${-i * 1.7}s`, animationDuration: `${7 + (i % 4)}s`, ...depth(y) }}
          >
            <span className="absolute bottom-0 left-1/2 h-[14%] w-[62%] -translate-x-1/2 rounded-[50%] bg-black/30" />
            <SpriteArt artKey={`enemy_${id}`} color={ENEMY_MAP[id]!.color} className="relative block aspect-square w-full" />
          </button>
        );
      })}
      {speaker && said && (
        <button
          key={`${said.id}${said.line}`}
          type="button"
          id="village-bubble"
          onClick={() => setSaid(null)}
          className="story-words absolute z-[200] w-[62%] rounded-2xl border-2 border-slate-900/70 bg-[#fffbeb] px-3 py-2 text-left text-xs leading-snug text-slate-900 shadow-xl"
          style={{ left: `${Math.max(3, Math.min(35, speaker.x - 31))}%`, ...(head > 18 ? { bottom: `${101 - head}%` } : { top: `${speaker.y + 1}%` }) }}
        >
          <b className="block text-rose-700">{t(ENEMY_MAP[speaker.id]!.nameKey)}</b>
          {t(`village.${speaker.id}.${said.line}`)}
        </button>
      )}
    </div>
  );
}

/** Where the freed bosses live. Houses cost gold and each gives a small, lasting advantage. */
export function VillageScreen(): React.ReactElement | null {
  const open = useGameStore((s) => s.villageOpen);
  const saveState = useGameStore((s) => s.saveState);
  const buildHouse = useGameStore((s) => s.buildHouse);
  const close = useGameStore((s) => s.closeVillage);
  const [houseId, setHouseId] = useState(VILLAGE_CONFIG.houses[0]!.id);
  if (!open) return null;

  const house = VILLAGE_CONFIG.houses.find(({ id }) => id === houseId)!;
  const level = houseLevel(saveState, houseId);
  const state = canBuild(saveState, houseId, VILLAGE_CONFIG);
  const count = residents(saveState, VILLAGE_CONFIG).length;
  const gain = (i: number) => t(`village.house.${houseId}.gain`, { value: house.values[i]! });

  return (
    <div id="village" role="dialog" aria-modal="true" aria-labelledby="village-title" className="pointer-events-auto absolute inset-0 z-[62] flex flex-col bg-[#2f6b3c]">
      <div className="flex items-center gap-2 bg-[#0b101d] px-3 py-2.5">
        <div className="min-w-0 flex-1">
          <h2 id="village-title" className="text-base font-extrabold text-emerald-200">{t('village.title')}</h2>
          <p className="text-[11px] text-slate-300">{t('village.people', { count, total: VILLAGE_CONFIG.residents.length })}</p>
        </div>
        <span className="text-xs font-bold text-amber-300">{t('hub.savedGold', { gold: saveState.commander.gold })}</span>
        <button type="button" id="btn-village-close" onClick={close} className="rounded-lg border border-[#334155] bg-[#162038] px-3 py-2 text-xs font-semibold text-slate-200">
          {t('hub.close')}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <VillageView chosen={houseId} onHouse={setHouseId} talk />
      </div>
      <div className="space-y-2 border-t-2 border-emerald-300/50 bg-[#0f172a] p-3">
        <div>
          <p className="text-sm font-bold text-slate-50">
            {t(`village.house.${houseId}.name`)}{' '}
            <span className="text-xs font-semibold text-emerald-300">{t('village.level', { level, max: house.costs.length })}</span>
          </p>
          <p className="text-[11px] text-slate-300">{t(`village.house.${houseId}.desc`)}</p>
          {level > 0 && <p className="mt-1 text-xs font-semibold text-emerald-300">{t('village.now', { gain: gain(level - 1) })}</p>}
          {state !== 'max' && <p className="mt-0.5 text-xs text-sky-200">{t('village.next', { gain: gain(level) })}</p>}
        </div>
        <button
          type="button"
          id="btn-village-build"
          disabled={state !== 'ready'}
          onClick={() => buildHouse(houseId)}
          className="w-full rounded-xl bg-amber-400 py-2.5 text-sm font-extrabold text-slate-950 disabled:bg-[#1e293b] disabled:text-slate-400"
        >
          {state === 'max'
            ? t('village.max')
            : state === 'friends'
              ? t('village.friends', { count: house.needs[level]! })
              : t(level === 0 ? 'village.build' : 'village.grow', { cost: house.costs[level]! })}
        </button>
      </div>
    </div>
  );
}
