import React, { useState } from 'react';
import { campfirePair } from '../../core/campfire';
import { CAMPFIRE_CONFIG, DUO_CONFIG, UNIT_MAP, WORLD_EVENT_MAP, t } from '../../data';
import { EventBus } from '../../game/EventBus';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

const nameOf = (id: string): string => t(UNIT_MAP[id]!.nameKey);
const CARD = 'w-full rounded-xl border border-orange-300/40 bg-black/30 p-2.5 text-left transition hover:border-orange-300';

function Face({ id, className }: { id: string; className: string }): React.ReactElement {
  const { visual } = UNIT_MAP[id]!;
  return <SpriteArt artKey={visual.textureKey} color={visual.primaryColor} className={className} />;
}

function Line({ id, words, isRight }: { id: string; words: string; isRight: boolean }): React.ReactElement {
  return (
    <p className={`rounded-2xl bg-black/40 px-3 py-2 text-xs leading-snug text-orange-50 ${isRight ? 'ml-8 rounded-br-sm text-right' : 'mr-8 rounded-bl-sm'}`}>
      <span className="block text-[10px] font-bold text-orange-300">{nameOf(id)}</span>
      {words}
    </p>
  );
}

/** The one evening of a run: two heroes talk, and the player picks how it is spent. */
export function CampfireModal(): React.ReactElement | null {
  const isOpen = useGameStore((s) => s.activeEventId === CAMPFIRE_CONFIG.eventId);
  const roster = useGameStore((s) => s.runState?.roster);
  const [isPicking, setPicking] = useState(false);
  if (!isOpen || !roster) return null;

  const pair = campfirePair(roster, DUO_CONFIG.duos);
  const heroes = [...new Set([...roster].sort((a, b) => Number(b.deployed) - Number(a.deployed)).map(({ definitionId }) => definitionId))];
  const { healPct, train, pals } = CAMPFIRE_CONFIG;
  const [one, other] = pair ?? [];

  return (
    <div className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-3">
      <div role="dialog" aria-modal="true" aria-labelledby="fire-title" id="campfire" className="max-h-full w-full max-w-[350px] space-y-2.5 overflow-y-auto rounded-2xl border border-orange-400/60 p-4 shadow-2xl" style={{ background: 'radial-gradient(circle at 50% 22%, #7c3a12 0%, #2b1712 46%, #120d14 100%)' }}>
        <h2 id="fire-title" className="text-center text-lg font-extrabold text-orange-200">{t(WORLD_EVENT_MAP[CAMPFIRE_CONFIG.eventId]!.nameKey)}</h2>
        <div className="flex items-end justify-center">
          {one && <Face id={one} className="h-24 w-24" />}
          <SpriteArt artKey={`event_${CAMPFIRE_CONFIG.eventId}`} color="#fb923c" className="h-20 w-20" />
          {other && <span className="-scale-x-100"><Face id={other} className="h-24 w-24" /></span>}
        </div>
        {one && other && (
          <div className="space-y-1.5">
            <Line id={one} words={t(`fire.${one}.ask`)} isRight={false} />
            <Line id={other} words={t(`fire.${other}.say`)} isRight />
          </div>
        )}

        {isPicking ? (
          <div className="space-y-2">
            <p className="text-center text-xs font-bold text-orange-100">{t('fire.train.who')}</p>
            <div className="grid grid-cols-4 gap-1.5">
              {heroes.map((id) => (
                <button key={id} type="button" id={`btn-fire-train-${id}`} onClick={() => { setPicking(false); EventBus.emit('campfire:chosen', { choice: { kind: 'train', unitId: id } }); }} className="flex flex-col items-center rounded-xl border border-orange-300/40 bg-black/30 p-1 hover:border-orange-300">
                  <Face id={id} className="h-12 w-12" />
                  <span className="line-clamp-2 text-center text-[10px] font-semibold leading-tight text-slate-100">{nameOf(id)}</span>
                </button>
              ))}
            </div>
            <button type="button" id="btn-fire-back" onClick={() => setPicking(false)} className="min-h-[40px] w-full text-xs font-semibold text-slate-200">
              {t('fire.back')}
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <p className="text-center text-[11px] text-orange-100">{t('fire.pick')}</p>
            <button type="button" id="btn-fire-rest" onClick={() => EventBus.emit('campfire:chosen', { choice: { kind: 'rest' } })} className={CARD}>
              <span className="block text-sm font-bold text-slate-50">{t('fire.rest')}</span>
              <span className="block text-[11px] text-emerald-200">{t('fire.rest.what', { pct: healPct })}</span>
            </button>
            <button type="button" id="btn-fire-train" onClick={() => setPicking(true)} className={CARD}>
              <span className="block text-sm font-bold text-slate-50">{t('fire.train')}</span>
              <span className="block text-[11px] text-emerald-200">{t('fire.train.what', { hp: train.hpPct ?? 0, atk: train.atkPct ?? 0 })}</span>
            </button>
            {one && other && (
              <button type="button" id="btn-fire-pals" onClick={() => EventBus.emit('campfire:chosen', { choice: { kind: 'pals' } })} className={CARD}>
                <span className="block text-sm font-bold text-slate-50">{t('fire.pals', { one: nameOf(one), other: nameOf(other) })}</span>
                <span className="block text-[11px] text-emerald-200">{t('fire.pals.what', { hp: pals.hpPct ?? 0, atk: pals.atkPct ?? 0, mana: pals.manaRegenPct ?? 0 })}</span>
              </button>
            )}
            <button type="button" id="btn-fire-later" onClick={() => EventBus.emit('event:choiceSelected', { choiceId: 'later' })} className="min-h-[40px] w-full text-xs font-semibold text-slate-300">
              {t('fire.later')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
