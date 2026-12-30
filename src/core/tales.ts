import { bondRank } from './bonds';
import type { BondConfig, HeroTale, SaveState, TaleConfig, TaleStep } from './types';

export interface TaleHero {
  unitId: string;
  isStanding: boolean;
  dealt: number;
  taken: number;
  healed: number;
}

/** A fight that was won. */
export interface TaleFight {
  isBoss: boolean;
  heroes: TaleHero[];
}

export interface TaleNews {
  unitId: string;
  /** Steps done so far. */
  step: number;
}

const talesFor = (unitId: string, { tales }: TaleConfig) => tales.find((tale) => tale.unitId === unitId);

/** How far a hero has told their tale; null when they have none. */
export function taleOf(
  { tales, bonds }: Pick<SaveState, 'tales' | 'bonds'>,
  unitId: string,
  config: TaleConfig,
  bondConfig: BondConfig,
): { tale: HeroTale; step: number; count: number; isOpen: boolean; isDone: boolean } | null {
  const tale = talesFor(unitId, config);
  if (!tale) return null;
  const { step, count } = tales[unitId] ?? { step: 0, count: 0 };
  return { tale, step, count, isOpen: bondRank(bonds[unitId] ?? 0, bondConfig) >= config.opensAtRank, isDone: step >= tale.steps.length };
}

function gain(step: TaleStep, unitId: string, { isBoss, heroes }: TaleFight): number {
  const own = heroes.filter((hero) => hero.unitId === unitId);
  const total = (key: 'dealt' | 'taken' | 'healed') => Math.round(own.reduce((sum, hero) => sum + hero[key], 0));
  switch (step.kind) {
    case 'win':
      return 1;
    case 'boss':
      return Number(isBoss);
    case 'stand':
      return Number(own.some(({ isStanding }) => isStanding));
    case 'flawless':
      return Number(heroes.every(({ isStanding }) => isStanding));
    case 'beside':
      return Number(heroes.some((hero) => hero.unitId === step.with));
    case 'best':
      return Number(Math.max(...own.map(({ dealt }) => dealt)) >= Math.max(...heroes.map(({ dealt }) => dealt)));
    default:
      return total(step.kind);
  }
}

/** Everyone who won the fight goes on with their tale. The last step pays gems. */
export function afterTaleFight(saveState: SaveState, fight: TaleFight, config: TaleConfig, bondConfig: BondConfig): { saveState: SaveState; news: TaleNews[] } {
  let next = saveState;
  const news: TaleNews[] = [];
  for (const unitId of new Set(fight.heroes.map((hero) => hero.unitId))) {
    const now = taleOf(next, unitId, config, bondConfig);
    if (!now || !now.isOpen || now.isDone) continue;
    const goal = now.tale.steps[now.step]!;
    const count = now.count + gain(goal, unitId, fight);
    if (count === now.count) continue;
    const isReached = count >= goal.count;
    const step = now.step + Number(isReached);
    next = { ...next, tales: { ...next.tales, [unitId]: { step, count: isReached ? 0 : count } } };
    if (isReached) news.push({ unitId, step });
    if (step === now.tale.steps.length) next = { ...next, commander: { ...next.commander, gold: next.commander.gold + config.gems } };
  }
  return { saveState: next, news };
}

/** The second skill, once the tale is told to the end. */
export function openedSkill({ tales }: Pick<SaveState, 'tales'>, unitId: string, config: TaleConfig): HeroTale | null {
  const tale = talesFor(unitId, config);
  return tale && (tales[unitId]?.step ?? 0) >= tale.steps.length ? tale : null;
}
