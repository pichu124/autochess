import { countClaimableAchievements } from '../core/achievements';
import { countClaimableQuests, getDayKey } from '../core/quests';
import { countSeasonRewards } from '../core/seasons';
import type { SaveState } from '../core/types';
import { ACHIEVEMENTS, QUEST_CONFIG, SEASON_CONFIG } from '../data';
import type { HubTab } from './store/useGameStore';

/** How much waits on each page of the camp. */
export function hubBadges(saveState: SaveState, now: number): Partial<Record<HubTab, number>> {
  return {
    talents: saveState.commander.talentPoints,
    quests: countClaimableQuests(saveState.daily, QUEST_CONFIG) + countSeasonRewards(saveState, getDayKey(now), SEASON_CONFIG) + countClaimableAchievements(saveState, ACHIEVEMENTS),
  };
}
