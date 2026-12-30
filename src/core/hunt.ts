import { dayNumber } from './challenge';
import { decodeArmy } from './army';
import type { ArmyLists, ArmyUnit, BossAbility, EnemyArchetype, HuntBoss, HuntConfig, HuntPlace, HuntProgress, ItemInstance, Rarity, SaveState } from './types';

/** Mondays are day 4 of the week that 1970 began with. */
const MONDAY_SHIFT = 3;
const FULL_HEALTH = 100;

/** Everyone hunts the same boss; each comes back after all the others had their week. */
export function huntFor(weekKey: string, { bosses }: HuntConfig): HuntBoss {
  const week = Math.floor((dayNumber(weekKey) + MONDAY_SHIFT) / 7);
  return bosses[week % bosses.length]!;
}

type Strength = Pick<SaveState, 'highestStageCleared' | 'highestTierCleared'>;

const grown = (base: number, perStage: number, perTier: number, { highestStageCleared, highestTierCleared }: Strength, { unlockStage }: HuntConfig) =>
  Math.round(base * (1 + (Math.max(0, highestStageCleared - unlockStage) * perStage + highestTierCleared * perTier) / 100));

/** The wounds of the boss this week. Its health is settled by the first fight. */
export function huntOf(save: Strength & Pick<SaveState, 'hunt'>, weekKey: string, config: HuntConfig): HuntProgress {
  if (save.hunt.weekKey === weekKey && save.hunt.maxHp > 0) return save.hunt;
  return { weekKey, maxHp: grown(config.baseHp, config.hpPctPerStage, config.hpPctPerTier, save, config), dealt: 0, best: 0, paid: 0, dayKey: '', tries: 0 };
}

/** None are left once the boss is beaten. */
export function triesLeft({ maxHp, dealt, dayKey, tries }: HuntProgress, today: string, { triesPerDay }: HuntConfig): number {
  if (dealt >= maxHp) return 0;
  return Math.max(0, triesPerDay - (dayKey === today ? tries : 0));
}

/** The boss with its two new moves in every phase, awake from the start. */
export function huntArchetype(boss: EnemyArchetype, { moves }: HuntBoss, stages: number, tier: number, config: HuntConfig, maxHp = boss.hp): EnemyArchetype {
  const extra: BossAbility[] = moves.map((move) => config.moves[move]);
  const usual = boss.bossConfig!.phases ?? [];
  const later = usual.filter(({ hpPct }) => hpPct < FULL_HEALTH);
  const atOnce = usual.find(({ hpPct }) => hpPct >= FULL_HEALTH)?.abilities ?? [];
  const strength = { highestStageCleared: stages, highestTierCleared: tier };
  return {
    ...boss,
    hp: maxHp,
    partsHp: Math.round((maxHp * config.partsHpPct) / 100),
    atk: grown(config.baseAtk, config.atkPctPerStage, config.atkPctPerTier, strength, config),
    def: config.def,
    goldReward: 0,
    expReward: 0,
    bossConfig: {
      ...boss.bossConfig!,
      phases: [
        { hpPct: FULL_HEALTH, ...config.opening, abilities: [...extra, ...atOnce] },
        ...later.map((phase) => ({ ...phase, abilities: [...extra, ...phase.abilities] })),
      ],
    },
  };
}

/** Adds one fight to the week and pays every mark it reached. */
export function recordHunt(
  save: SaveState,
  { weekKey, dayKey }: HuntPlace,
  damage: number,
  config: HuntConfig,
  rollItem: (minRarity: Rarity) => ItemInstance,
): { saveState: SaveState; gold: number; marks: number; items: ItemInstance[] } {
  const before = huntOf(save, weekKey, config);
  const dealt = Math.min(before.maxHp, before.dealt + Math.max(0, Math.round(damage)));
  const reached = config.marks.filter(({ pct }) => (dealt / before.maxHp) * 100 >= pct).length;
  const news = config.marks.slice(before.paid, reached);
  const gold = news.reduce((sum, mark) => sum + mark.gold, 0);
  const items = news.flatMap(({ minRarity }) => (minRarity ? [rollItem(minRarity)] : []));
  const hunt: HuntProgress = {
    ...before,
    dealt,
    best: Math.max(before.best, Math.round(damage)),
    paid: Math.max(before.paid, reached),
    dayKey,
    tries: (before.dayKey === dayKey ? before.tries : 0) + 1,
  };
  return {
    saveState: { ...save, hunt, commander: { ...save.commander, gold: save.commander.gold + gold }, inventory: [...save.inventory, ...items] },
    gold,
    marks: news.length,
    items,
  };
}

/** The squads the player may bring: their own, or a borrowed one. */
export function huntArmies(codes: readonly string[], { beginners }: HuntConfig, lists: ArmyLists): ArmyUnit[][] {
  const mine = codes.flatMap((code) => {
    const army = decodeArmy(code, lists);
    return army ? [army] : [];
  });
  return mine.length > 0 ? mine : [beginners];
}
