import type { PetConfig, PetDefinition, PetTalent, SaveState } from './types';

interface Point {
  x: number;
  y: number;
}

/** The pets that live in the village by now. */
export function petsHome({ highestStageCleared }: Pick<SaveState, 'highestStageCleared'>, { pets }: PetConfig): PetDefinition[] {
  return pets.filter(({ stage }) => highestStageCleared >= stage);
}

function isHome(save: SaveState, petId: string, config: PetConfig): boolean {
  return petsHome(save, config).some(({ id }) => id === petId);
}

export function petLevel(love: number, { levels }: PetConfig): number {
  return Math.max(1, levels.filter((needed) => love >= needed).length);
}

/** Takes a pet along, or leaves all at home. */
export function choosePet(save: SaveState, petId: string | null, config: PetConfig): SaveState {
  if (petId !== null && !isHome(save, petId, config)) return save;
  return { ...save, pet: { ...save.pet, chosen: petId } };
}

function withLove(save: SaveState, petId: string, more: number): SaveState {
  const { love } = save.pet;
  return { ...save, pet: { ...save.pet, love: { ...love, [petId]: (love[petId] ?? 0) + more } } };
}

/** One pat a day counts, whoever gets it. */
export function patPet(save: SaveState, petId: string, dayKey: string, config: PetConfig): SaveState {
  if (save.pet.pattedOn === dayKey || !isHome(save, petId, config)) return save;
  const next = withLove(save, petId, config.love.pat);
  return { ...next, pet: { ...next.pet, pattedOn: dayKey } };
}

/** After an expedition together. */
export function walkPet(save: SaveState, isWon: boolean, { love }: PetConfig): SaveState {
  const { chosen } = save.pet;
  return chosen === null ? save : withLove(save, chosen, love.run + (isWon ? love.win : 0));
}

/** What the pet that comes along can do, and how well. */
export function petTalent({ pet }: Pick<SaveState, 'pet'>, config: PetConfig): { id: string; talent: PetTalent; value: number } | null {
  const chosen = config.pets.find(({ id }) => id === pet.chosen);
  if (!chosen) return null;
  const { id, talent, values } = chosen;
  return { id, talent, value: values[petLevel(pet.love[id] ?? 0, config) - 1]! };
}

export function nearestWithin<T extends Point>(from: Point, spots: readonly T[], reach: number): T | null {
  let best: T | null = null;
  let bestAway = reach;
  for (const spot of spots) {
    const away = Math.hypot(spot.x - from.x, spot.y - from.y);
    if (away > bestAway) continue;
    best = spot;
    bestAway = away;
  }
  return best;
}

/** What is left of a blow the pet steps in front of, or null for one that is not worth it. */
export function blockHit(damage: number, maxHp: number, blockPct: number, { minHitPct }: PetConfig): number | null {
  return damage < (maxHp * minHitPct) / 100 ? null : Math.round(damage * (1 - blockPct / 100));
}
