import { rollLoot, type LootRules } from './loot';
import { addCommanderExp } from './progression';
import type {
  IdleConfig,
  IdleRewardPreview,
  ItemInstance,
  LuckState,
  ProgressionConfig,
  SaveState,
} from './types';

export function calculateIdleRewards(
  lastActiveTimestamp: number,
  nowTimestamp: number,
  highestStageCleared: number,
  idleConfig: IdleConfig,
  loot: { rules: LootRules; luck: LuckState },
  idGenerator: () => string,
  rng: () => number = Math.random,
): IdleRewardPreview {
  const elapsedMs = Math.max(0, nowTimestamp - lastActiveTimestamp);
  const elapsedMinutes = Math.floor(elapsedMs / 60_000);
  const effectiveStage = Math.max(1, highestStageCleared);

  if (elapsedMinutes < idleConfig.minMinutes) {
    return {
      eligible: false,
      elapsedMinutes,
      clampedMinutes: 0,
      effectiveStage,
      gold: 0,
      commanderExp: 0,
      lootChests: 0,
      bonusItems: [],
      luck: loot.luck,
    };
  }

  const maxMinutes = idleConfig.maxHours * 60;
  const clampedMinutes = Math.min(elapsedMinutes, maxMinutes);

  const stageBonusIndex = effectiveStage - 1;
  const goldRate =
    idleConfig.baseGoldPerMinute * (1 + stageBonusIndex * idleConfig.goldStageMultiplier);
  const expRate =
    idleConfig.baseExpPerMinute * (1 + stageBonusIndex * idleConfig.expStageMultiplier);

  const gold = Math.floor(clampedMinutes * goldRate);
  const commanderExp = Math.floor(clampedMinutes * expRate);
  const lootChests = Math.min(
    idleConfig.maxLootChests,
    Math.floor(clampedMinutes / Math.max(1, idleConfig.minutesPerLootChest)),
  );

  const bonusItems: ItemInstance[] = [];
  let { luck } = loot;
  for (let i = 0; i < lootChests; i += 1) {
    const drop = rollLoot(luck, effectiveStage, loot.rules, idGenerator, rng);
    bonusItems.push(drop.item);
    luck = drop.luck;
  }

  return {
    eligible: true,
    elapsedMinutes,
    clampedMinutes,
    effectiveStage,
    gold,
    commanderExp,
    lootChests,
    bonusItems,
    luck,
  };
}

/** Whether the gains deserve a window of their own. */
export function isIdleWorthShowing(
  { eligible, clampedMinutes, gold, commanderExp, lootChests }: Pick<IdleRewardPreview, 'eligible' | 'clampedMinutes' | 'gold' | 'commanderExp' | 'lootChests'>,
  { showMinutes }: Pick<IdleConfig, 'showMinutes'>,
): boolean {
  return eligible && clampedMinutes >= showMinutes && gold + commanderExp + lootChests > 0;
}

export function claimIdleRewards(
  saveState: SaveState,
  rewards: IdleRewardPreview,
  progressionConfig: ProgressionConfig,
  nowTimestamp: number,
): SaveState {
  if (!rewards.eligible) {
    return {
      ...saveState,
      lastActiveTimestamp: Math.max(saveState.lastActiveTimestamp, nowTimestamp),
    };
  }

  const expResult = addCommanderExp(
    saveState.commander.level,
    saveState.commander.exp,
    rewards.commanderExp,
    progressionConfig,
  );

  return {
    ...saveState,
    lastActiveTimestamp: nowTimestamp,
    commander: {
      ...saveState.commander,
      level: expResult.level,
      exp: expResult.exp,
      gold: saveState.commander.gold + rewards.gold,
      talentPoints: saveState.commander.talentPoints + expResult.levelsGained,
    },
    inventory: [...saveState.inventory, ...rewards.bonusItems],
    luck: rewards.luck,
  };
}
