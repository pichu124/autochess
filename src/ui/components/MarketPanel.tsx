import React from 'react';
import { weekKeyOf } from '../../core/journey';
import { goodsOfWeek } from '../../core/market';
import { getDayKey } from '../../core/quests';
import { ITEM_RARITIES, ITEM_TEMPLATES, ITEM_TEMPLATE_MAP, MARKET_CONFIG, OUTFITS, t } from '../../data';
import { bakedUrl } from '../../game/art/baked';
import { useGameStore } from '../store/useGameStore';
import { GemIcon } from './Gems';

const TABS = ['houses', 'goods', 'decor', 'feast'] as const;
export type MarketTab = (typeof TABS)[number];

export function MarketTabs({ tab, onTab }: { tab: MarketTab; onTab: (tab: MarketTab) => void }): React.ReactElement {
  return (
    <div className="grid grid-cols-4 gap-1">
      {TABS.map((id) => (
        <button
          key={id}
          type="button"
          id={`btn-market-${id}`}
          aria-pressed={tab === id}
          onClick={() => onTab(id)}
          className={`rounded-lg border px-1 py-2 text-[11px] font-bold ${tab === id ? 'border-emerald-300 bg-emerald-500/25 text-emerald-50' : 'border-[#334155] bg-[#162038] text-slate-300'}`}
        >
          {t(`market.tab.${id}`)}
        </button>
      ))}
    </div>
  );
}

function Price({ cost, isSold, id, onBuy, locked }: { cost: number; isSold: boolean; id: string; onBuy: () => void; locked?: string }): React.ReactElement {
  const gems = useGameStore((s) => s.saveState.commander.gold);
  return (
    <button
      type="button"
      id={id}
      disabled={isSold || locked !== undefined || gems < cost}
      onClick={(event) => {
        event.stopPropagation();
        onBuy();
      }}
      aria-label={isSold ? t('market.sold') : (locked ?? t('market.price', { cost }))}
      className="flex min-h-[34px] w-full items-center justify-center gap-1 rounded-lg bg-amber-400 px-1 text-[11px] font-extrabold text-slate-950 disabled:bg-[#1e293b] disabled:text-slate-400"
    >
      {isSold ? t('market.sold') : (locked ?? <>{cost} <GemIcon /></>)}
    </button>
  );
}

/** What the merchant and the cooks of the village take gems for. */
export function MarketPanel({ tab, preview, onPreview }: { tab: Exclude<MarketTab, 'houses'>; preview: string | null; onPreview: (id: string | null) => void }): React.ReactElement {
  const { market, highestStageCleared } = useGameStore((s) => s.saveState);
  const { buyGood, openShards, buyDecor, buyOutfit, buyFeast } = useGameStore.getState();
  const weekKey = weekKeyOf(getDayKey(Date.now()));
  const need = MARKET_CONFIG.shardsForAncient;

  if (tab === 'goods') {
    return (
      <div id="market-goods" className="space-y-2">
        <div className="flex items-center gap-2">
          <img src={bakedUrl('event_merchant') ?? ''} alt="" className="h-12 w-12 shrink-0 object-contain" />
          <p className="text-[11px] text-slate-300">
            {t('market.goods.hint')} {t('market.shard.hint', { need })}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {goodsOfWeek(weekKey, MARKET_CONFIG, ITEM_TEMPLATES).map(({ id, rarity, templateId, cost }) => (
            <div key={id} className="flex flex-col justify-between gap-1.5 rounded-xl border bg-[#121a2d] p-2" style={{ borderColor: ITEM_RARITIES[rarity ?? 'ancient'].color }}>
              <p className="text-[11px] font-bold leading-tight" style={{ color: ITEM_RARITIES[rarity ?? 'ancient'].color }}>
                {templateId ? t(ITEM_TEMPLATE_MAP[templateId]!.nameKey) : t('market.shard')}
                <span className="block text-[10px] font-normal text-slate-300">{rarity ? t(ITEM_RARITIES[rarity].nameKey) : `${market.shards}/${need}`}</span>
              </p>
              <Price id={`btn-good-${id}`} cost={cost} isSold={market.weekKey === weekKey && market.bought.includes(id)} onBuy={() => buyGood(id)} />
            </div>
          ))}
        </div>
        {market.shards >= need && (
          <button type="button" id="btn-shards" onClick={openShards} className="w-full rounded-xl bg-rose-500 py-2.5 text-sm font-extrabold text-white">
            {t('market.shard.open', { have: market.shards, need })}
          </button>
        )}
      </div>
    );
  }

  if (tab === 'decor') {
    return (
      <div id="market-decor" className="space-y-2">
        <p className="text-[11px] text-slate-300">{t('market.decor.hint')}</p>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {MARKET_CONFIG.decor.map(({ id, key, stage, cost }) => (
            <div key={id} className={`flex w-[92px] shrink-0 flex-col justify-between gap-1 rounded-xl border bg-[#121a2d] p-1.5 ${preview === id ? 'border-amber-300' : 'border-[#24324f]'}`}>
              <button type="button" id={`btn-look-${id}`} onClick={() => onPreview(preview === id ? null : id)} className="text-center text-[11px] font-semibold leading-tight text-slate-100">
                <img src={bakedUrl(key) ?? ''} alt="" className="mx-auto h-12 w-12 object-contain" />
                {t(`decor.${id}`)}
              </button>
              <Price id={`btn-decor-${id}`} cost={cost} isSold={market.decor.includes(id)} onBuy={() => buyDecor(id)} {...(highestStageCleared < stage && { locked: t('market.decor.locked', { stage }) })} />
            </div>
          ))}
          {MARKET_CONFIG.outfits.map(({ id, cost }) => (
            <div key={id} className="flex w-[92px] shrink-0 flex-col justify-between gap-1 rounded-xl border border-[#24324f] bg-[#121a2d] p-1.5 text-center text-[11px] font-semibold leading-tight text-slate-100">
              <span className="mx-auto my-1 h-10 w-10 rounded-full border-2 border-white/60" style={{ backgroundColor: OUTFITS.find((outfit) => outfit.id === id)!.color }} />
              {t(`outfit.${id}`)}
              <Price id={`btn-outfit-buy-${id}`} cost={cost} isSold={market.outfits.includes(id)} onBuy={() => buyOutfit(id)} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div id="market-feast" className="space-y-2">
      <p className="text-[11px] text-slate-300">{t(market.feast ? 'market.feast.ready' : 'market.feast.hint')}</p>
      <div className="grid grid-cols-3 gap-1.5">
        {MARKET_CONFIG.feasts.map(({ id, cost }) => (
          <div key={id} className={`flex flex-col justify-between gap-1.5 rounded-xl border bg-[#121a2d] p-2 ${market.feast === id ? 'border-emerald-300' : 'border-[#24324f]'}`}>
            <p className="text-[11px] font-bold leading-tight text-slate-50">
              {t(`feast.${id}`)}
              <span className="mt-0.5 block text-[10px] font-normal text-emerald-200">{t(`feast.${id}.gain`)}</span>
            </p>
            <Price id={`btn-feast-${id}`} cost={cost} isSold={market.feast === id} onBuy={() => buyFeast(id)} {...(market.feast && market.feast !== id && { locked: '–' })} />
          </div>
        ))}
      </div>
    </div>
  );
}
