import React from 'react';
import { RARITY_ORDER } from '../../core/equipment';
import { itemsUntilSure, rarityChances } from '../../core/loot';
import type { PityRarity } from '../../core/types';
import { ITEM_RARITIES, LOOT_CONFIG, LOOT_RULES, STAGES, SURPRISE_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';

const PITIED: readonly PityRarity[] = ['legendary', 'ancient'];

const SURPRISES: ReadonlyArray<[string, number]> = [
  ['chest', SURPRISE_CONFIG.chest.steps[0]!.chancePct],
  ['runner', SURPRISE_CONFIG.runner.chancePct],
  ['part', SURPRISE_CONFIG.bossParts.chancePct],
];

const percent = (chance: number): string => `${(chance * 100).toFixed(chance > 0 && chance < 0.1 ? 1 : 0).replace('.', ',')}%`;

/** The open odds: what the next item can be, and when bad luck ends. */
export function LuckCard(): React.ReactElement {
  const luck = useGameStore((s) => s.saveState.luck);
  const cleared = useGameStore((s) => s.saveState.highestStageCleared);
  const stage = Math.min(STAGES.length, cleared + 1);
  const chances = rarityChances(luck, stage, LOOT_RULES);

  return (
    <section id="luck-card" className="space-y-2 rounded-xl border border-[#334155] bg-[#121a2d] p-2.5">
      <h3 className="text-sm font-bold text-slate-50">{t('loot.title')}</h3>
      {PITIED.map((rarity) => {
        const { color, nameKey, dropMinStage = 1 } = ITEM_RARITIES[rarity];
        const { softFrom, sureAt } = LOOT_CONFIG.pity[rarity];
        const isOpen = stage >= dropMinStage;
        return (
          <div key={rarity} id={`luck-${rarity}`} className="text-[11px]">
            <div className="flex justify-between gap-2">
              <b style={{ color }}>{t(nameKey)}</b>
              <span className="text-slate-300">
                {isOpen ? t('loot.until', { n: itemsUntilSure(luck, rarity, LOOT_CONFIG.pity) }) : t('loot.ancientFrom', { stage: dropMinStage })}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#0b101d]">
              <div className="h-full rounded-full" style={{ width: `${Math.min(100, (luck[rarity] / sureAt) * 100)}%`, backgroundColor: color }} />
            </div>
            {isOpen && luck[rarity] > softFrom && <p className="mt-0.5 text-[10px] text-amber-200">{t('loot.rising')}</p>}
          </div>
        );
      })}
      <div>
        <p className="mb-1 text-[10px] text-slate-400">{t('loot.stage', { stage })}</p>
        <div className="grid grid-cols-3 gap-x-2 gap-y-0.5 text-[11px]">
          {RARITY_ORDER.map((rarity) => (
            <span key={rarity} className="flex justify-between gap-1" style={{ color: ITEM_RARITIES[rarity].color }}>
              {t(ITEM_RARITIES[rarity].nameKey)} <b>{percent(chances[rarity])}</b>
            </span>
          ))}
        </div>
      </div>
      <div id="surprise-odds" className="space-y-0.5 border-t border-[#24324f] pt-2 text-[11px] text-slate-300">
        <p className="font-semibold text-slate-100">{t('surprise.title')}</p>
        {SURPRISES.map(([key, pct]) => (
          <p key={key} className="flex justify-between gap-3">
            {t(`surprise.odds.${key}`)} <b className="shrink-0 text-amber-200">{pct}%</b>
          </p>
        ))}
      </div>
    </section>
  );
}
