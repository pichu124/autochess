import React from 'react';
import { bondModifiers, bondRank, lookOf, lookRank } from '../../core/bonds';
import type { BondRank, StarLevel, UnitDefinition, UnitLookId } from '../../core/types';
import { BOND_CONFIG, t } from '../../data';
import { useDyedPortrait } from '../dye';
import { useGameStore } from '../store/useGameStore';
import { TalePanel } from './TalePanel';
import { SpriteArt } from './SpriteArt';

const { ranks, looks, units } = BOND_CONFIG;

function rewardText({ story, look, modifiers }: BondRank): string {
  return [
    story && t('bond.reward.story'),
    look && t('bond.reward.look'),
    modifiers && t('bond.reward.stats', { hpPct: modifiers.hpPct ?? 0 }),
  ]
    .filter(Boolean)
    .join(', ');
}

/** A unit in the colours the player gave it. */
export function UnitPortrait({ unit, star, className }: { unit: UnitDefinition; star: StarLevel; className: string }): React.ReactElement {
  const outfits = useGameStore((s) => s.saveState.outfits);
  const look = lookOf({ outfits }, unit.id, BOND_CONFIG);
  const { textureKey, primaryColor } = unit.visual;
  const dyed = useDyedPortrait({ textureKey, cloth: units[unit.id]!.cloth }, look ?? { id: 'plain', dye: null }, star);
  if (dyed) return <img src={dyed} alt="" draggable={false} className={`${className} object-contain`} />;
  return <SpriteArt artKey={textureKey} color={primaryColor} star={star} className={className} />;
}

/** How close the player and a unit are, and what came of it. */
export function BondPanel({ unit, star }: { unit: UnitDefinition; star: StarLevel }): React.ReactElement {
  const saveState = useGameStore((s) => s.saveState);
  const chooseLook = useGameStore((s) => s.chooseLook);
  const points = saveState.bonds[unit.id] ?? 0;
  const rank = bondRank(points, BOND_CONFIG);
  const next = ranks[rank];
  const from = ranks[rank - 1]?.points ?? 0;
  const share = next ? (points - from) / (next.points - from) : 1;
  const { hpPct = 0 } = bondModifiers(points, BOND_CONFIG);
  const worn = lookOf(saveState, unit.id, BOND_CONFIG)?.id ?? null;
  const swatches: Array<{ id: UnitLookId | null; color: string }> = [
    { id: null, color: unit.visual.primaryColor },
    { id: 'fresh', color: `hsl(${units[unit.id]!.fresh.hue} 65% 52%)` },
    { id: 'gold', color: `hsl(${looks.gold.hue} 85% 55%)` },
  ];

  return (
    <div id="bond-panel" className="space-y-2 border-t border-[#24324f] pt-2">
      <div className="flex items-center gap-3">
        <UnitPortrait unit={unit} star={star} className="h-20 w-20 shrink-0" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-bold text-rose-300">{t('bond.title', { rank, max: ranks.length })}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#24324f]">
            <div className="h-full rounded-full bg-rose-400" style={{ width: `${share * 100}%` }} />
          </div>
          <p>{next ? t('bond.next', { points: next.points - points, rank: rank + 1, reward: rewardText(next) }) : t('bond.max')}</p>
          {hpPct > 0 && <p className="font-semibold text-emerald-300">{t('bond.bonus', { hpPct })}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span>{t('bond.look.title')}</span>
        {swatches.map(({ id, color }) => {
          const needed = id ? lookRank(id, BOND_CONFIG) : 0;
          const locked = rank < needed;
          return (
            <button
              key={id ?? 'plain'}
              type="button"
              id={`btn-look-${id ?? 'plain'}`}
              aria-pressed={worn === id}
              disabled={locked}
              onClick={() => chooseLook(unit.id, id)}
              className={`flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-1 text-[10px] font-semibold ${
                worn === id ? 'border-white text-white' : 'border-[#334155] text-slate-300'
              } ${locked ? 'opacity-55' : ''}`}
            >
              <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
              {locked ? t('bond.look.locked', { rank: needed }) : t(`bond.look.${id ?? 'plain'}`)}
            </button>
          );
        })}
      </div>
      {worn && <p className="text-slate-400">{t('bond.look.when')}</p>}
      {ranks.slice(0, rank).map(({ story }) => story && (
        <p key={story} className="italic leading-relaxed text-slate-200">
          {t(`bond.${unit.id}.${story}`)}
        </p>
      ))}
      <p className="text-slate-400">{t('bond.how')}</p>
      <TalePanel unitId={unit.id} />
    </div>
  );
}
