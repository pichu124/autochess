import React, { useEffect, useRef, useState } from 'react';
import { plainUnitStats, statRows } from '../../core/statSheet';
import { bondRank } from '../../core/bonds';
import { BOND_CONFIG, TALE_CONFIG, ITEM_RARITIES, ITEM_TEMPLATES, STAR_SCALING, SYNERGY_MAP, UNITS, UNIT_MAP, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import type { StarLevel } from '../../core/types';
import { BestiaryPanel } from './BestiaryPanel';
import { BondPanel, UnitPortrait } from './BondPanel';
import { DuoList } from './DuoList';
import { LuckCard } from './LuckCard';
import { ReactionList } from './ReactionList';
import { EvolutionWays } from './EvolutionModal';
import { StatRows } from './StatSheet';
import { StatsPanel } from './StatsPanel';
import { StoryList } from './StoryModal';

const CELL = 'min-h-[62px] rounded-lg border px-1.5 py-2 text-center text-[11px]';
const UNKNOWN = `${CELL} border-dashed border-[#24324f] bg-[#0f172a] text-slate-500`;

const VIEWS = [
  { id: 'collection', label: 'stats.collection' },
  { id: 'foes', label: 'bestiary.tab' },
  { id: 'story', label: 'story.tab' },
  { id: 'stats', label: 'stats.title' },
] as const;
type View = (typeof VIEWS)[number]['id'];

export function CollectionTab(): React.ReactElement {
  const [view, setView] = useState<View>('collection');
  return (
    <div className="space-y-2 overflow-y-auto">
      <div className="grid grid-cols-4 gap-1 rounded-lg bg-[#0b101d] p-1">
        {VIEWS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            id={`btn-view-${id}`}
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={`min-h-[36px] rounded-md text-xs font-bold transition ${
              view === id ? 'bg-[#24324f] text-slate-50' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>
      {view === 'stats' ? <StatsPanel /> : view === 'foes' ? <BestiaryPanel /> : view === 'story' ? <StoryList /> : <Collection />}
    </div>
  );
}

function Collection(): React.ReactElement {
  const collection = useGameStore((s) => s.saveState.collection);
  const bonds = useGameStore((s) => s.saveState.bonds);
  const [openUnitId, setOpenUnitId] = useState<string | null>(null);
  const details = useRef<HTMLDivElement>(null);
  useEffect(() => {
    details.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [openUnitId]);
  const openUnit = openUnitId ? UNIT_MAP[openUnitId] : undefined;
  const openStar = Math.min(collection.units[openUnitId ?? ''] ?? 1, 3) as StarLevel;

  const seenUnits = UNITS.filter((unit) => collection.units[unit.id]).length;
  const seenItems = ITEM_TEMPLATES.filter((item) => collection.items[item.id]).length;

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-slate-50">
        {t('collection.units', { seen: seenUnits, total: UNITS.length })}
      </h3>
      <div className="grid grid-cols-4 gap-1.5">
        {UNITS.map((unit) => {
          const star = collection.units[unit.id];
          if (!star) {
            return (
              <div key={unit.id} className={UNKNOWN}>
                {t('collection.unknown')}
              </div>
            );
          }
          return (
            <button
              key={unit.id}
              type="button"
              id={`btn-collection-${unit.id}`}
              aria-pressed={openUnitId === unit.id}
              onClick={() => setOpenUnitId(openUnitId === unit.id ? null : unit.id)}
              className={`${CELL} bg-[#162038] font-semibold text-slate-100 ${
                openUnitId === unit.id ? 'border-violet-400' : 'border-[#334155]'
              }`}
            >
              <UnitPortrait unit={unit} star={Math.min(star, 3) as StarLevel} className="mx-auto mb-1 block h-12 w-12" />
              <span className="block leading-tight">{t(unit.nameKey)}</span>
              <span className="text-amber-300">{'★'.repeat(star)}</span>
              {TALE_CONFIG.tales.some(({ unitId }) => unitId === unit.id) && <span className="ml-1 text-sky-300">✎</span>}
              {bondRank(bonds[unit.id] ?? 0, BOND_CONFIG) > 0 && (
                <span className="ml-1 text-rose-300">♥{bondRank(bonds[unit.id] ?? 0, BOND_CONFIG)}</span>
              )}
            </button>
          );
        })}
      </div>

      {openUnit ? (
        <div ref={details} className="space-y-1 rounded-xl border border-violet-400/50 bg-[#121a2d] p-3 text-[11px] text-slate-300">
          <p className="text-xs font-bold text-slate-50">{t(openUnit.nameKey)}</p>
          <p>
            {[...openUnit.origins, ...openUnit.classes]
              .map((trait) => t(SYNERGY_MAP[trait].nameKey))
              .join(' · ')}
          </p>
          <p>
            <span className="font-semibold text-violet-200">{t(openUnit.ultimate.nameKey)}:</span>{' '}
            {t(openUnit.ultimate.descriptionKey)}
          </p>
          {openUnit.passive && (
            <p id="unit-passive">
              <span className="font-semibold text-orange-300">{t('unit.passive')}:</span> {t(openUnit.passive.descriptionKey)}
            </p>
          )}
          {openUnit.ultimate.mastery && (
            <p id="unit-mastery">
              <span className="font-semibold text-amber-300">
                {t('mastery.label')} · {t(openUnit.ultimate.mastery.nameKey)}:
              </span>{' '}
              {t(openUnit.ultimate.mastery.descriptionKey)}
            </p>
          )}
          <StatRows rows={statRows(plainUnitStats(openUnit, openStar, STAR_SCALING), plainUnitStats(openUnit, openStar, STAR_SCALING))} />
          <p className="text-[10px] text-slate-400">{t('sheet.plain', { star: openStar })}</p>
          <p className="font-semibold text-amber-200">{t('evolution.ways')}</p>
          <EvolutionWays unitId={openUnit.id} />
          <BondPanel unit={openUnit} star={openStar} />
        </div>
      ) : (
        <p className="text-[11px] text-slate-400">{t('collection.unitHint')}</p>
      )}

      <DuoList />
      <ReactionList />

      <LuckCard />
      <h3 className="pt-1 text-sm font-bold text-slate-50">
        {t('collection.items', { seen: seenItems, total: ITEM_TEMPLATES.length })}
      </h3>
      <div className="grid grid-cols-3 gap-1.5">
        {ITEM_TEMPLATES.map((item) => {
          const best = collection.items[item.id];
          if (!best) {
            return (
              <div key={item.id} className={UNKNOWN}>
                {t('collection.unknown')}
              </div>
            );
          }
          const rarity = ITEM_RARITIES[best];
          return (
            <div
              key={item.id}
              className={`${CELL} bg-[#162038] font-semibold`}
              style={{ borderColor: rarity.color, color: rarity.color }}
            >
              <span className="block leading-tight">{t(item.nameKey)}</span>
              <span className="text-[10px] font-normal">{t(rarity.nameKey)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
