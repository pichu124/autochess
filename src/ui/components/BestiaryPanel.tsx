import React, { useEffect, useRef, useState } from 'react';
import { foeDamagePct, foeRank, nextRankAt, whereabouts } from '../../core/bestiary';
import { dangersOf } from '../../core/scout';
import type { EnemyArchetype } from '../../core/types';
import { ANSWER_CONFIG, BESTIARY_CONFIG, ENEMY_ARCHETYPES, SCOUTING_CONFIG, STAGES, SYNERGY_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { PartList } from './PartList';
import { SpriteArt } from './SpriteArt';

const RANKS = BESTIARY_CONFIG.ranks.crowd.length;

function FoeCard({ foe, kills }: { foe: EnemyArchetype; kills: number }): React.ReactElement {
  const dangers = dangersOf(foe);
  const places = whereabouts(foe.id, STAGES, ANSWER_CONFIG);
  const next = nextRankAt(foe, kills, BESTIARY_CONFIG);
  const bonus = foeDamagePct(foe, kills, BESTIARY_CONFIG);
  return (
    <div id="foe-card" className="space-y-2 rounded-xl border border-rose-400/50 bg-[#121a2d] p-3 text-[11px] text-slate-300">
      <div className="flex items-center gap-3">
        <SpriteArt artKey={`enemy_${foe.id}`} color={foe.color} className="h-20 w-20 shrink-0" />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-bold text-slate-50">{t(foe.nameKey)}</p>
          <p className="leading-snug">{t(`bestiary.${foe.id}`)}</p>
        </div>
      </div>
      <p>
        {t('bestiary.kills', { count: kills })}
        {next !== null && ` · ${t('bestiary.next', { count: next - kills })}`}
        {bonus > 0 && <span className="font-semibold text-emerald-300"> · {t('bestiary.bonus', { pct: bonus })}</span>}
      </p>
      <p>
        {t('bestiary.where')} {places.length > 0 ? places.map((id) => t(`stage.${id}.name`)).join(', ') : t('bestiary.elsewhere')}
      </p>
      <PartList bossId={foe.id} />
      {dangers.map((id) => {
        const { nameKey, tipKey, counters } = SCOUTING_CONFIG.dangers[id];
        return (
          <div key={id} className="rounded-lg bg-[#162038] px-2.5 py-1.5">
            <p className="font-bold text-rose-200">{t(nameKey)}</p>
            <p className="leading-snug">{t(tipKey)}</p>
            <p className="text-sky-200">
              {t('scout.counter')} {counters.map((id) => t(SYNERGY_MAP[id].nameKey)).join(', ')}
            </p>
          </div>
        );
      })}
      {dangers.length === 0 && <p>{t('scout.none')}</p>}
    </div>
  );
}

/** Who has been beaten, what they can do and what helps against them. */
export function BestiaryPanel(): React.ReactElement {
  const foes = useGameStore((s) => s.saveState.foes);
  const [openId, setOpenId] = useState<string | null>(null);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [openId]);

  const groups = [
    { id: 'boss', list: ENEMY_ARCHETYPES.filter(({ role }) => role === 'boss') },
    { id: 'crowd', list: ENEMY_ARCHETYPES.filter(({ role }) => role !== 'boss') },
  ];
  return (
    <div className="space-y-2">
      <p className="text-[11px] text-slate-400">{t('bestiary.hint')}</p>
      {groups.map(({ id, list }) => {
        const open = list.find((foe) => foe.id === openId);
        return (
          <section key={id} className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-50">
              {t(`bestiary.group.${id}`, { seen: list.filter((foe) => foes[foe.id]).length, total: list.length })}
            </h3>
            <div className="grid grid-cols-4 gap-1.5">
              {list.map((foe) => {
                const kills = foes[foe.id] ?? 0;
                const rank = foeRank(foe, kills, BESTIARY_CONFIG);
                return (
                  <button
                    key={foe.id}
                    type="button"
                    id={`btn-foe-${foe.id}`}
                    disabled={kills === 0}
                    aria-pressed={openId === foe.id}
                    onClick={() => setOpenId(openId === foe.id ? null : foe.id)}
                    className={`min-h-[86px] rounded-lg border px-1 py-1.5 text-center text-[11px] leading-tight ${
                      kills === 0
                        ? 'border-dashed border-[#24324f] bg-[#0f172a] text-slate-500'
                        : `bg-[#162038] font-semibold text-slate-100 ${openId === foe.id ? 'border-rose-400' : 'border-[#334155]'}`
                    }`}
                  >
                    <span className={kills === 0 ? 'block opacity-60 brightness-0' : 'block'}>
                      <SpriteArt artKey={`enemy_${foe.id}`} color={foe.color} className="mx-auto h-12 w-12" />
                    </span>
                    <span className="block">{kills === 0 ? t('collection.unknown') : t(foe.nameKey)}</span>
                    {rank > 0 && (
                      <span className="text-emerald-300">{'◆'.repeat(rank)}{'◇'.repeat(RANKS - rank)}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {open && (
              <div ref={card}>
                <FoeCard foe={open} kills={foes[open.id] ?? 0} />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
