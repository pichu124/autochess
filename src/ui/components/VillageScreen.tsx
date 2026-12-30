import { GemCount } from './Gems';
import React, { useState } from 'react';
import { canBuild, houseLevel, residents } from '../../core/village';
import type { VillageResident } from '../../core/types';
import { petLevel, petsHome } from '../../core/pets';
import { getDayKey } from '../../core/quests';
import { activeSeason } from '../../core/seasons';
import { ENEMY_MAP, MARKET_CONFIG, PET_CONFIG, SEASON_CONFIG, VILLAGE_CONFIG, t } from '../../data';
import { bakedUrl } from '../../game/art/baked';
import { useGameStore } from '../store/useGameStore';
import { MarketPanel, MarketTabs, type MarketTab } from './MarketPanel';
import { SpriteArt } from './SpriteArt';

/** What stands at one end of a path and who strolls about; also shown after some time away. */
export function VillageView({ preview, chosen, onHouse, onPet, talk }: { preview?: string | null; chosen?: string | null; onHouse?: (id: string) => void; onPet?: (id: string) => void; talk?: boolean }): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const [said, setSaid] = useState<{ id: string; line: number } | null>(null);
  const people = residents(saveState, VILLAGE_CONFIG);
  const speaker = people.find(({ id }) => id === said?.id);

  // The picture is a little taller than wide, so sizes count for less from top to bottom.
  const head = speaker ? speaker.y - speaker.size * 0.82 : 0;
  const speak = ({ id }: VillageResident) => setSaid({ id, line: said?.id === id && said.line === 1 ? 2 : 1 });
  // Whoever stands lower in the picture is nearer.
  const depth = (y: number) => ({ zIndex: Math.round(y) });
  const season = activeSeason(getDayKey(Date.now()), SEASON_CONFIG);

  return (
    <div className="relative w-full select-none" style={{ aspectRatio: '720 / 880', backgroundColor: '#4b9150' }}>
      <img src={bakedUrl('village_land') ?? ''} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
      {season?.def.village.map(({ key, x, y, size }) => (
        <img key={key} data-ornament src={bakedUrl(key) ?? ''} alt="" draggable={false} className="pointer-events-none absolute" style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, ...depth(y + size * 0.8) }} />
      ))}
      {MARKET_CONFIG.decor
        .filter(({ id }) => saveState.market.decor.includes(id) || id === preview)
        .map(({ id, key, x, y, size }) => (
          <img
            key={id}
            data-decor={id}
            src={bakedUrl(key) ?? ''}
            alt=""
            draggable={false}
            className={`pointer-events-none absolute ${saveState.market.decor.includes(id) ? '' : 'animate-pulse opacity-70'}`}
            style={{ left: `${x}%`, top: `${y}%`, width: `${size}%`, transform: 'translate(-50%, -90%)', ...depth(y) }}
          />
        ))}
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
      {petsHome(saveState, PET_CONFIG).map(({ id, x, y, color }, i) => (
        <button
          key={id}
          type="button"
          id={`btn-${id}`}
          disabled={!onPet}
          aria-label={t(`pet.${id}.name`)}
          aria-pressed={chosen === id}
          onClick={() => onPet?.(id)}
          className="village-stroll absolute"
          style={{ left: `${x - 7}%`, top: `${y}%`, width: '14%', animationDelay: `${-3 - i * 2.3}s`, animationDuration: `${5 + i}s`, ...depth(y) }}
        >
          <span className="absolute bottom-0 left-1/2 h-[14%] w-[62%] -translate-x-1/2 rounded-[50%] bg-black/30" />
          <SpriteArt artKey={`ally_${id}`} color={color} className={`relative block aspect-square w-full ${chosen === id ? 'drop-shadow-[0_0_6px_#fde68a]' : ''}`} />
          {saveState.pet.chosen === id && <Heart className="absolute -right-1 top-0 h-3.5 w-3.5 text-rose-400" />}
        </button>
      ))}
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

function Heart({ className }: { className: string }): React.ReactElement {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" stroke="#0f172a" strokeWidth="1.2" aria-hidden>
      <path d="M8 14C3.5 10.5 1.5 8.2 1.5 5.4A3.4 3.4 0 0 1 8 4a3.4 3.4 0 0 1 6.5 1.4C14.5 8.2 12.5 10.5 8 14z" />
    </svg>
  );
}

/** How close a pet is, what that gives, and the two things to do with it. */
function PetCard({ petId }: { petId: string }): React.ReactElement {
  const { pet } = useGameStore((s) => s.saveState);
  const takePet = useGameStore((s) => s.takePet);
  const pat = useGameStore((s) => s.pat);
  const [isHappy, setHappy] = useState(false);
  const { talent, values, color } = PET_CONFIG.pets.find(({ id }) => id === petId)!;
  const { levels, love: earns } = PET_CONFIG;
  const love = pet.love[petId] ?? 0;
  const level = petLevel(love, PET_CONFIG);
  const next = levels[level];
  const start = levels[level - 1]!;
  const isPatted = pet.pattedOn === getDayKey(Date.now());
  const isTaken = pet.chosen === petId;
  const talentText = (i: number) => t(`pet.talent.${talent}`, { value: values[i]! });

  return (
    <div id="pet-card" className="space-y-2">
      <div className="flex items-center gap-3">
        <SpriteArt artKey={`ally_${petId}`} color={color} className={`h-14 w-14 shrink-0 ${isHappy ? 'animate-bounce' : ''}`} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-50">{t(`pet.${petId}.name`)}</p>
          <p className="text-[11px] text-slate-300">{t(`pet.${petId}.${isHappy ? 'pat' : 'desc'}`)}</p>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-200">
            <Heart className="h-3.5 w-3.5 shrink-0 text-rose-400" />
            <span className="shrink-0">{t('pet.level', { level, max: levels.length })}</span>
            <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-700">
              <span className="block h-full bg-rose-400" style={{ width: `${next === undefined ? 100 : ((love - start) / (next - start)) * 100}%` }} />
            </span>
            <span className="shrink-0 tabular-nums">{next === undefined ? t('pet.loveMax') : t('pet.love', { love, next })}</span>
          </div>
        </div>
      </div>
      <p className="text-xs font-semibold text-emerald-300">{talentText(level - 1)}</p>
      {next !== undefined && <p className="text-xs text-sky-200">{t('village.next', { gain: talentText(level) })}</p>}
      <p className="text-[11px] text-slate-400">{t('pet.how', earns)}</p>
      <div className="flex gap-2">
        <button
          type="button"
          id="btn-pet-pat"
          disabled={isPatted}
          onClick={() => {
            pat(petId);
            setHappy(true);
          }}
          className="flex-1 rounded-xl border border-rose-300/60 bg-rose-500/20 py-2.5 text-sm font-bold text-rose-100 disabled:border-slate-600 disabled:bg-[#1e293b] disabled:text-slate-400"
        >
          {t(isPatted ? 'pet.patDone' : 'pet.patDo')}
        </button>
        <button
          type="button"
          id="btn-pet-take"
          aria-pressed={isTaken}
          onClick={() => takePet(petId)}
          className={`flex-1 rounded-xl py-2.5 text-sm font-extrabold ${isTaken ? 'bg-emerald-400 text-slate-950' : 'bg-amber-400 text-slate-950'}`}
        >
          {t(isTaken ? 'pet.taken' : 'pet.take')}
        </button>
      </div>
    </div>
  );
}

/** Where the freed bosses live. Houses cost gems and each gives a small, lasting advantage. */
export function VillageScreen(): React.ReactElement | null {
  const open = useGameStore((s) => s.villageOpen);
  const saveState = useGameStore((s) => s.saveState);
  const buildHouse = useGameStore((s) => s.buildHouse);
  const close = useGameStore((s) => s.closeVillage);
  const [houseId, setHouseId] = useState(VILLAGE_CONFIG.houses[0]!.id);
  const [petId, setPetId] = useState<string | null>(null);
  const [tab, setTab] = useState<MarketTab>('houses');
  const [preview, setPreview] = useState<string | null>(null);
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
        <GemCount gems={saveState.commander.gold} className="shrink-0 text-xs" />
        <button type="button" id="btn-village-close" onClick={close} className="rounded-lg border border-[#334155] bg-[#162038] px-3 py-2 text-xs font-semibold text-slate-200">
          {t('hub.close')}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <VillageView
          chosen={tab === 'houses' ? (petId ?? houseId) : null}
          preview={tab === 'decor' ? preview : null}
          onHouse={(id) => {
            setTab('houses');
            setPetId(null);
            setHouseId(id);
          }}
          onPet={(id) => {
            setTab('houses');
            setPetId(id);
          }}
          talk
        />
      </div>
      <div className="space-y-2 border-t-2 border-emerald-300/50 bg-[#0f172a] p-3">
        <MarketTabs tab={tab} onTab={setTab} />
        {tab !== 'houses' ? <MarketPanel tab={tab} preview={preview} onPreview={setPreview} /> : petId !== null ? <PetCard key={petId} petId={petId} /> : <>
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
        </>}
      </div>
    </div>
  );
}
