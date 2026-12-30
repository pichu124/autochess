import { RARITY_ORDER } from './equipment';
import { createSeededRng } from './rng';
import type { FeastDefinition, ItemInstance, ItemTemplate, MarketConfig, MarketState, SaveState } from './types';

export const NO_MARKET: MarketState = { weekKey: '', bought: [], rolls: 0, shards: 0, offer: null, feast: null, decor: [], outfits: [] };

/** What was bought and rolled counts for one week only. */
const inWeek = (market: MarketState, weekKey: string): MarketState => (market.weekKey === weekKey ? market : { ...market, weekKey, bought: [], rolls: 0 });

/** The save after a purchase; null when the gems do not reach. */
function pay(save: SaveState, cost: number, market: MarketState): SaveState | null {
  return save.commander.gold < cost ? null : { ...save, market, commander: { ...save.commander, gold: save.commander.gold - cost } };
}

export function reforgeCost(market: MarketState, weekKey: string, { reforge: { baseCost, costStep, maxCost } }: MarketConfig): number {
  return Math.min(maxCost, baseCost + inWeek(market, weekKey).rolls * costStep);
}

export function canReforge({ rarity }: ItemInstance, { reforge: { minRarity } }: MarketConfig): boolean {
  return RARITY_ORDER.indexOf(rarity) >= RARITY_ORDER.indexOf(minRarity);
}

/** Writes a second line on a piece. One that is there already stays until the player takes the new one. */
export function reforge(save: SaveState, itemId: string, weekKey: string, config: MarketConfig, rng: () => number = Math.random): SaveState {
  const item = save.inventory.find(({ instanceId }) => instanceId === itemId);
  if (!item || !canReforge(item, config)) return save;
  const { lines, rollPct } = config.reforge;
  const { stat, value } = lines[Math.min(lines.length - 1, Math.floor(rng() * lines.length))]!;
  const pct = rollPct[0] + rng() * (rollPct[1] - rollPct[0]);
  const sub = { stat, value: Math.round((value * pct) / 10) / 10 };
  const market = inWeek(save.market, weekKey);
  const paid = pay(save, reforgeCost(market, weekKey, config), { ...market, rolls: market.rolls + 1, offer: item.sub ? { itemId, sub } : null });
  if (!paid) return save;
  return item.sub ? paid : { ...paid, inventory: paid.inventory.map((entry) => (entry === item ? { ...entry, sub } : entry)) };
}

export function answerReforge(save: SaveState, take: boolean): SaveState {
  const { offer } = save.market;
  if (!offer) return save;
  const inventory = take ? save.inventory.map((item) => (item.instanceId === offer.itemId ? { ...item, sub: offer.sub } : item)) : save.inventory;
  return { ...save, inventory, market: { ...save.market, offer: null } };
}

export type WeekGood = MarketConfig['goods'][number] & { templateId?: string };

const onSale = (templates: readonly ItemTemplate[]) => templates.filter(({ secret }) => !secret);

/** The same for everyone: the week decides which pieces lie on the counter. */
export function goodsOfWeek(weekKey: string, { goods }: MarketConfig, templates: readonly ItemTemplate[]): WeekGood[] {
  const rng = createSeededRng(Number(weekKey.replaceAll('-', '')));
  const left = onSale(templates);
  return goods.map((good) => (good.rarity ? { ...good, templateId: left.splice(Math.floor(rng() * left.length), 1)[0]!.id } : good));
}

export function buyGood(save: SaveState, goodId: string, weekKey: string, config: MarketConfig, templates: readonly ItemTemplate[], idGenerator: () => string): SaveState {
  const good = goodsOfWeek(weekKey, config, templates).find(({ id }) => id === goodId);
  const market = inWeek(save.market, weekKey);
  if (!good || market.bought.includes(goodId)) return save;
  const paid = pay(save, good.cost, { ...market, bought: [...market.bought, goodId], shards: market.shards + (good.templateId ? 0 : 1) });
  if (!paid) return save;
  if (!good.templateId || !good.rarity) return paid;
  return { ...paid, inventory: [...paid.inventory, { instanceId: idGenerator(), templateId: good.templateId, rarity: good.rarity, enhanceLevel: 0, equippedBy: null }] };
}

export function openShards(save: SaveState, { shardsForAncient }: MarketConfig, templates: readonly ItemTemplate[], idGenerator: () => string, rng: () => number = Math.random): SaveState {
  if (save.market.shards < shardsForAncient) return save;
  const pool = onSale(templates).filter(({ ancient }) => ancient);
  const { id: templateId } = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]!;
  return {
    ...save,
    market: { ...save.market, shards: save.market.shards - shardsForAncient },
    inventory: [...save.inventory, { instanceId: idGenerator(), templateId, rarity: 'ancient', enhanceLevel: 0, equippedBy: null }],
  };
}

export function buyDecor(save: SaveState, decorId: string, { decor }: MarketConfig): SaveState {
  const thing = decor.find(({ id }) => id === decorId);
  if (!thing || save.market.decor.includes(decorId) || save.highestStageCleared < thing.stage) return save;
  return pay(save, thing.cost, { ...save.market, decor: [...save.market.decor, decorId] }) ?? save;
}

export function buyOutfit(save: SaveState, outfitId: string, { outfits }: MarketConfig): SaveState {
  const outfit = outfits.find(({ id }) => id === outfitId);
  if (!outfit || save.market.outfits.includes(outfitId)) return save;
  return pay(save, outfit.cost, { ...save.market, outfits: [...save.market.outfits, outfitId] }) ?? save;
}

export function buyFeast(save: SaveState, feastId: string, { feasts }: MarketConfig): SaveState {
  const feast = feasts.find(({ id }) => id === feastId);
  if (!feast || save.market.feast) return save;
  return pay(save, feast.cost, { ...save.market, feast: feastId }) ?? save;
}

/** The feast that waits for the next run, and the save without it. */
export function takeFeast(save: SaveState, { feasts }: MarketConfig): { saveState: SaveState; feast: FeastDefinition } | null {
  const feast = feasts.find(({ id }) => id === save.market.feast);
  return feast ? { feast, saveState: { ...save, market: { ...save.market, feast: null } } } : null;
}
