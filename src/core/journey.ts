import { addStat } from './achievements';
import { dayNumber, ruleOfTurn } from './challenge';
import { createSeededRng } from './rng';
import type { ChallengeConfig, ChallengeRule, Journey, JourneyCarry, JourneyConfig, JourneyPlace, JourneyProgress, RunState, SaveState } from './types';

const DAY_MS = 86_400_000;
/** 1970 began on a Thursday. */
const MONDAY_SHIFT = 3;

const weekdayOf = (dayKey: string): number => (dayNumber(dayKey) + MONDAY_SHIFT) % 7;

/** The Monday of the week a day belongs to. */
export function weekKeyOf(dayKey: string): string {
  return new Date((dayNumber(dayKey) - weekdayOf(dayKey)) * DAY_MS).toISOString().slice(0, 10);
}

/** Days until the next journey, today included. */
export const daysLeft = (dayKey: string): number => 7 - weekdayOf(dayKey);

/** The journey follows from the week alone, so everyone gets the same one. */
export function journeyFor(weekKey: string, config: JourneyConfig, { stages }: ChallengeConfig): Journey {
  const week = Math.floor((dayNumber(weekKey) + MONDAY_SHIFT) / 7);
  const rng = createSeededRng(week * 15_485_863 + 11);
  const left = stages.map(({ id }) => id);
  const legs = config.legs.map(() => ({
    stageId: left.splice(Math.floor(rng() * left.length), 1)[0]!,
    seed: Math.floor(rng() * 0xffffffff),
  }));
  return { weekKey, ruleId: ruleOfTurn(week, config.rules), legs };
}

export function journeyRule(id: string | undefined, { rules }: JourneyConfig): ChallengeRule | null {
  return rules.find((rule) => rule.id === id) ?? null;
}

/** How far the player is this week. */
export function journeyOf({ journey }: Pick<SaveState, 'journey'>, weekKey: string): JourneyProgress {
  return journey.weekKey === weekKey ? journey : { weekKey, leg: 0, paid: 0, won: 0, carry: null };
}

/** What goes on to the next place: the squad and all it owns, and the wounds after a short rest. */
export function carriedRun(run: RunState, goldReward: number, hpPct: number, { restPct }: JourneyConfig): JourneyCarry {
  const { commanderId, gold, runLevel, runExp, maxSquadSlots, roster, gearBag, relics, shop, skillLevels, squadBuffs, draftPickCounts } = run;
  return {
    hpPct: Math.min(100, Math.round(hpPct + restPct)),
    commanderId,
    gold: gold + goldReward,
    runLevel,
    runExp,
    maxSquadSlots,
    roster,
    gearBag,
    relics,
    shop,
    skillLevels,
    squadBuffs,
    draftPickCounts,
  };
}

export function continueRun(fresh: RunState, { hpPct: _hpPct, ...kept }: JourneyCarry): RunState {
  return { ...fresh, ...kept };
}

/** Notes a place that was won. Each pays once a week. */
export function recordLeg(
  saveState: SaveState,
  { weekKey, leg }: JourneyPlace,
  carry: JourneyCarry,
  { legs }: JourneyConfig,
): { saveState: SaveState; progress: JourneyProgress; gold: number } {
  const before = journeyOf(saveState, weekKey);
  const isLast = leg === legs.length - 1;
  const gold = leg >= before.paid ? legs[leg]!.gold : 0;
  const progress: JourneyProgress = {
    weekKey,
    leg: isLast ? 0 : leg + 1,
    paid: Math.max(before.paid, leg + 1),
    won: before.won + (isLast ? 1 : 0),
    carry: isLast ? null : carry,
  };
  const paid = { ...saveState, journey: progress, commander: { ...saveState.commander, gold: saveState.commander.gold + gold } };
  return { saveState: isLast && before.won === 0 ? addStat(paid, 'journeysWon') : paid, progress, gold };
}
