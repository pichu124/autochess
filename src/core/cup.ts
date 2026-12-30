import { armyFrom } from './army';
import { arrangeFormation, placeUnit } from './formation';
import { buyShopUnit, rollShopSlots, sellUnit, settle } from './shop';
import { calculateSynergies } from './synergy';
import type { ArmyUnit, CupConfig, CupContent, CupState, CupTeam, GridCell, SaveState, UnitInstance } from './types';

export type { CupState, CupTeam } from './types';

const ME = 'me';

export const cupSlots = ({ level }: Pick<CupTeam, 'level'>, { levels }: CupConfig): number => levels[level - 1]!.slots;

/** What one more place on the field costs; it gets cheaper while the team waits. Null at the top. */
export function cupLevelPrice({ level, waited }: Pick<CupTeam, 'level' | 'waited'>, { levels, levelDrop }: CupConfig): number | null {
  const next = levels[level];
  return next ? Math.max(1, next.price - waited * levelDrop) : null;
}

export const livingRivals = ({ rivals }: CupState): CupTeam[] => rivals.filter(({ hp }) => hp > 0);

export const cupArmy = ({ roster }: CupTeam, { units }: CupContent): ArmyUnit[] => armyFrom(arrangeFormation(roster, units));

/** A rough measure of a squad, for the fights nobody watches. */
export function teamPower({ roster }: Pick<CupTeam, 'roster'>, { units, synergies, config: { power } }: CupContent): number {
  const field = roster.filter(({ deployed }) => deployed);
  const bare = field.reduce((sum, { definitionId, star }) => sum + (1 + power.perCost * (units[definitionId]!.cost - 1)) * power.star[star - 1]!, 0);
  const traits = calculateSynergies(field, units, synergies).filter(({ activeThreshold }) => activeThreshold > 0).length;
  return bare * (1 + (power.traitPct * traits) / 100);
}

/** Heroes with all their stars are not sold to the same team again. */
function poolFor({ roster }: CupTeam, { units }: CupContent) {
  const full = new Set(roster.filter(({ star }) => star === 3).map(({ definitionId }) => definitionId));
  return Object.values(units).filter(({ id }) => !full.has(id));
}

function rollFor(team: CupTeam, rng: () => number, content: CupContent) {
  const owned = team.roster.map(({ definitionId }) => definitionId);
  return rollShopSlots(content.config.levels[team.level - 1]!.shopLevel, poolFor(team, content), content.shop, rng, owned);
}

/** Fills empty places from the bench and gives everybody a cell. */
function lineUp(roster: readonly UnitInstance[], slots: number, { units }: CupContent): UnitInstance[] {
  let free = slots - roster.filter(({ deployed }) => deployed).length;
  const filled = roster.map((unit) => (unit.deployed || free-- <= 0 ? unit : { ...unit, deployed: true }));
  return arrangeFormation(filled, units);
}

function income({ gold }: CupTeam, won: boolean, { income: { base, win, per, mostInterest } }: CupConfig): number {
  return base + (won ? win : 0) + Math.min(mostInterest, Math.floor(gold / per));
}

/** Everything a rival does between two rounds: grow, look for its favourite families, send the best it has. */
function rivalTurn(team: CupTeam, round: number, rng: () => number, content: CupContent): CupTeam {
  const { config, units, shop } = content;
  const { likes, saves } = config.rivals.find(({ id }) => id === team.id)!;
  const wants = (id: string) => [...units[id]!.origins, ...units[id]!.classes].filter((trait) => likes.includes(trait)).length;
  let { gold, level, waited, roster } = team;
  const price = cupLevelPrice(team, config);
  if (price !== null && gold - price >= Math.min(saves, 4) && round >= level * 2) {
    gold -= price;
    level += 1;
    waited = 0;
  }
  const slots = cupSlots({ level }, config);
  let bought = 0;
  for (let look = 0; look < 6; look += 1) {
    const offered = rollFor({ ...team, level, roster }, rng, content).filter(({ unitId }) => unitId);
    const worth = (id: string) => wants(id) + 2 * roster.filter(({ definitionId }) => definitionId === id).length;
    for (const { unitId } of offered.sort((a, b) => worth(b.unitId!) - worth(a.unitId!))) {
      const { cost } = units[unitId!]!;
      const isNeeded = roster.length < slots || (worth(unitId!) > 0 && roster.length < slots + 4);
      if (!isNeeded || cost > gold) continue;
      gold -= cost;
      bought += 1;
      const instanceId = `${team.id}_${round}_${bought}`;
      roster = settle([...roster, { instanceId, definitionId: unitId!, star: 1, deployed: false }], units, shop).roster;
    }
    if (gold - shop.rerollCost < saves) break;
    gold -= shop.rerollCost;
  }
  const value = ({ definitionId, star }: UnitInstance) => (1 + units[definitionId]!.cost * 0.35) * 2 ** (star - 1) * (1 + 0.2 * wants(definitionId));
  const ranked = [...roster].sort((a, b) => value(b) - value(a));
  // A second hero of the same kind adds nothing to the families.
  const kinds = new Set<string>();
  const [fresh, twins] = [[] as UnitInstance[], [] as UnitInstance[]];
  for (const unit of ranked) (kinds.has(unit.definitionId) ? twins : (kinds.add(unit.definitionId), fresh)).push(unit);
  const chosen = [...fresh, ...twins];
  const kept = chosen.slice(0, slots + 4);
  return { ...team, gold, level, waited, roster: arrangeFormation(kept.map((unit, i) => ({ instanceId: unit.instanceId, definitionId: unit.definitionId, star: unit.star, deployed: i < slots })), units) };
}

function nextFoe(rivals: readonly CupTeam[], last: string | null, rng: () => number): string {
  const living = rivals.filter(({ hp }) => hp > 0);
  const others = living.length > 1 ? living.filter(({ id }) => id !== last) : living;
  return others[Math.floor(rng() * others.length)]?.id ?? '';
}

export function startCup(rng: () => number, content: CupContent): CupState {
  const { config, shop } = content;
  const team = (id: string): CupTeam => ({ id, hp: config.hp, gold: config.startGold, level: 1, waited: 0, roster: [] });
  const rivals = config.rivals.map(({ id }) => rivalTurn(team(id), 1, rng, content));
  const me = team(ME);
  return { round: 1, me, rivals, shop: { slots: rollFor(me, rng, content), rerollCost: shop.rerollCost }, foe: nextFoe(rivals, null, rng), last: null, place: null, bought: 0 };
}

export function cupBuy(cup: CupState, slotIndex: number, content: CupContent): CupState {
  const { me, shop, bought } = cup;
  const result = buyShopUnit({ shop, slotIndex, gold: me.gold, roster: me.roster, unitDefs: content.units, shopConfig: content.shop, idGenerator: () => `me_${bought + 1}` });
  if (!result.ok) return cup;
  return { ...cup, bought: bought + 1, shop: result.shop, me: { ...me, gold: result.gold, roster: lineUp(result.roster, cupSlots(me, content.config), content) } };
}

export function cupReroll(cup: CupState, rng: () => number, content: CupContent): CupState {
  const { me, shop } = cup;
  if (me.gold < shop.rerollCost) return cup;
  return { ...cup, me: { ...me, gold: me.gold - shop.rerollCost }, shop: { ...shop, slots: rollFor(me, rng, content) } };
}

export function cupSell(cup: CupState, unitId: string, content: CupContent): CupState {
  const { ok, roster, refundGold } = sellUnit(cup.me.roster, unitId, content.units, content.shop);
  return ok ? { ...cup, me: { ...cup.me, roster, gold: cup.me.gold + refundGold } } : cup;
}

export function cupLevelUp(cup: CupState, content: CupContent): CupState {
  const { me } = cup;
  const price = cupLevelPrice(me, content.config);
  if (price === null || me.gold < price) return cup;
  const grown = { ...me, gold: me.gold - price, level: me.level + 1, waited: 0 };
  return { ...cup, me: { ...grown, roster: lineUp(me.roster, cupSlots(grown, content.config), content) } };
}

/** To a cell of the field, or to the bench when there is none. */
export function cupPlace(cup: CupState, unitId: string, cell: GridCell | null, { config, shop }: CupContent): CupState {
  const { me } = cup;
  if (cell) {
    const { ok, roster } = placeUnit(me.roster, unitId, cell, cupSlots(me, config));
    return ok ? { ...cup, me: { ...me, roster } } : cup;
  }
  if (me.roster.filter(({ deployed }) => !deployed).length >= shop.benchCapacity) return cup;
  return { ...cup, me: { ...me, roster: me.roster.map((unit) => (unit.instanceId === unitId ? { ...unit, deployed: false, gridCol: undefined, gridRow: undefined } : unit)) } };
}

/** Settles the round: the player's own fight was seen, the others are drawn by strength. */
export function finishRound(cup: CupState, won: boolean, survivors: number, rng: () => number, content: CupContent): CupState {
  const { config } = content;
  const { base, perRound, perSurvivor } = config.damage;
  const hurt = (standing: number) => base + perRound * cup.round + perSurvivor * standing;
  const lostBy = new Map<string, number>([won ? [cup.foe, hurt(cup.me.roster.filter(({ deployed }) => deployed).length / 2)] : [ME, hurt(survivors)]]);

  const waiting = livingRivals(cup).filter(({ id }) => id !== cup.foe);
  while (waiting.length > 1) {
    const [one] = waiting.splice(0, 1);
    const [other] = waiting.splice(Math.floor(rng() * waiting.length), 1);
    const [a, b] = [teamPower(one!, content) ** config.power.exponent, teamPower(other!, content) ** config.power.exponent];
    const [winner, loser] = rng() * (a + b) < a ? [one!, other!] : [other!, one!];
    lostBy.set(loser.id, hurt(cupSlots(winner, config) / 2));
  }

  const after = (team: CupTeam): CupTeam =>
    team.hp <= 0 ? team : { ...team, hp: Math.max(0, Math.round(team.hp - (lostBy.get(team.id) ?? 0))), gold: team.gold + income(team, !lostBy.has(team.id), config), waited: team.waited + 1 };
  const round = cup.round + 1;
  const me = after(cup.me);
  const rivals = cup.rivals.map(after).map((team) => (team.hp > 0 ? rivalTurn(team, round, rng, content) : team));
  const left = rivals.filter(({ hp }) => hp > 0).length;
  const place = me.hp <= 0 ? left + 1 : left === 0 ? 1 : null;
  return {
    ...cup,
    round,
    me,
    rivals,
    shop: { ...cup.shop, slots: rollFor(me, rng, content) },
    foe: nextFoe(rivals, cup.foe, rng),
    last: { foe: cup.foe, won, damage: Math.round(lostBy.get(won ? cup.foe : ME)!) },
    place,
  };
}

/** Pays the first cups of a day and notes the best place. */
export function cupPrize(save: SaveState, place: number, dayKey: string, { prizes, paidPerDay }: CupConfig): { gems: number; saveState: SaveState } {
  const { cups, commander } = save;
  const paid = cups.dayKey === dayKey ? cups.paid : 0;
  const gems = paid < paidPerDay ? (prizes[place - 1] ?? 0) : 0;
  return {
    gems,
    saveState: {
      ...save,
      cups: { dayKey, paid: paid + 1, best: cups.best === 0 ? place : Math.min(cups.best, place), wins: cups.wins + (place === 1 ? 1 : 0) },
      commander: { ...commander, gold: commander.gold + gems },
    },
  };
}
