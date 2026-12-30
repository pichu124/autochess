import React from 'react';
import { nemesisGems } from '../../core/nemesis';
import { ENEMY_MAP, NEMESIS_CONFIG, UNIT_MAP, nemesisName, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { SpriteArt } from './SpriteArt';

/** The foe that beat the player: in the hub it waits, after a lost run it gloats. */
export function NemesisCard({ after = false }: { after?: boolean }): React.ReactElement | null {
  const nemesis = useGameStore((s) => s.saveState.nemesis);
  const felledBy = useGameStore((s) => s.runEnded?.felledBy);
  const foe = nemesis && ENEMY_MAP[nemesis.archetypeId];
  const isNew = nemesis?.wins === 1;
  if (!nemesis || !foe || (after && !(felledBy && (isNew || felledBy.isNemesis)))) return null;
  const { level, wins, scar } = nemesis;
  const story = after ? (isNew ? 'nemesis.born' : 'nemesis.grown') : 'nemesis.waits';
  const hero = scar && UNIT_MAP[scar];

  return (
    <section id="nemesis-card" className="flex items-center gap-3 rounded-xl border border-red-500/60 bg-[#2a1018] p-3 text-left">
      <SpriteArt artKey={`enemy_${foe.id}`} color={foe.color} className="h-16 w-16 shrink-0" />
      <div className="min-w-0 space-y-0.5">
        <p className="text-[11px] font-semibold text-red-300">
          {t('nemesis.title')} · {t('nemesis.level', { level })}
        </p>
        <h3 id="nemesis-name" className="text-sm font-extrabold text-slate-50">{nemesisName(nemesis)}</h3>
        <p className="text-[11px] leading-snug text-slate-200">{t(story, { wins, stage: NEMESIS_CONFIG.fromStage })}</p>
        {hero && <p className="text-[11px] leading-snug text-sky-200">{t('nemesis.scar', { hero: t(hero.nameKey), pct: NEMESIS_CONFIG.scarPct })}</p>}
        <p className="text-[11px] font-semibold leading-snug text-teal-300">{t('nemesis.prize', { gems: nemesisGems(level, NEMESIS_CONFIG) })}</p>
      </div>
    </section>
  );
}
