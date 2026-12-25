import { rollLootDrop } from './equipment';
import { addCommanderExp } from './progression';
import type {
  IdleConfig,
  IdleRewardPreview,
  ItemInstance,
  ItemTemplate,
  ProgressionConfig,
  Rarity,
  RarityConfigEntry,
  SaveState,
} from './types';

export function calculateIdleRewards(
  lastActiveTimestamp: number,
  nowTimestamp: number,
  highestStageCleared: number,
  idleConfig: IdleConfig,
  itemTemplates: readonly ItemTemplate[],
  rarities: Readonly<Record<Rarity, RarityConfigEntry>>,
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
  if (itemTemplates.length > 0) {
    for (let i = 0; i < lootChests; i += 1) {
      bonusItems.push(rollLootDrop(effectiveStage, itemTemplates, rarities, idGenerator, rng));
    }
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
  };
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
  };
}
