import { createSeededRng } from './rng';
import type { ChallengeConfig, ChallengeRule, DailyChallenge, SaveState, StageDefinition, UnitDefinition } from './types';

const DAY_MS = 86_400_000;

/** Days since 1970 of a calendar day such as "2026-12-28". */
export function dayNumber(dayKey: string): number {
  return Math.round((Date.parse(`${dayKey}T00:00:00Z`) || 0) / DAY_MS);
}

/** Order in which one round goes through all rules; each round is shuffled anew. */
export function ruleOfTurn(day: number, rules: readonly ChallengeRule[]): string {
  const shuffled = (round: number): string[] => {
    const rng = createSeededRng(round * 7919 + 17);
    const left = rules.map((rule) => rule.id);
    const order: string[] = [];
    while (left.length > 0) order.push(...left.splice(Math.floor(rng() * left.length), 1));
    return order;
  };
  const round = Math.floor(day / rules.length);
  const order = shuffled(round);
  // A round must not start with the rule the last one ended with.
  if (order[0] === shuffled(round - 1).at(-1)) order.push(order.shift()!);
  return order[day % rules.length]!;
}

/** The challenge follows from the date alone, so everyone gets the same one. */
export function challengeFor(dayKey: string, config: ChallengeConfig): DailyChallenge {
  const day = dayNumber(dayKey);
  const rng = createSeededRng(day * 104_729 + 3);
  const seed = Math.floor(rng() * 0xffffffff);
  return { dayKey, seed, stageId: config.stages[Math.floor(rng() * config.stages.length)]!.id, ruleId: ruleOfTurn(day, config.rules) };
}

export function challengeRule(id: string | undefined, config: ChallengeConfig): ChallengeRule | null {
  return config.rules.find((rule) => rule.id === id) ?? null;
}

/** The map without its place in the campaign: the challenge decides how strong everyone is. */
export function challengeStage(stage: StageDefinition, config: ChallengeConfig): StageDefinition {
  const statScale = config.stages.find((entry) => entry.id === stage.id)?.statScale ?? 1;
  return { ...stage, enemyStatScale: statScale, campRamp: config.campRamp, bossStatMult: config.bossStatMult };
}

export function allowedUnits(units: readonly UnitDefinition[], rule: ChallengeRule | null): UnitDefinition[] {
  return units.filter(
    ({ cost, classes }) =>
      cost <= (rule?.maxUnitCost ?? Infinity) && (!rule?.classes || classes.some((id) => rule.classes!.includes(id))),
  );
}

/** The units a run begins with; whoever the rule forbids makes room for the cheapest ones allowed. */
export function starterUnits(starters: readonly string[], units: readonly UnitDefinition[], rule: ChallengeRule | null): string[] {
  const allowed = allowedUnits(units, rule).sort((a, b) => a.cost - b.cost);
  const kept = starters.filter((id) => allowed.some((unit) => unit.id === id));
  const others = allowed.map((unit) => unit.id).filter((id) => !kept.includes(id));
  return [...kept, ...others].slice(0, Math.min(starters.length, rule?.maxSlots ?? Infinity));
}

export interface ChallengeResult {
  camps: number;
  victory: boolean;
  /** Health the Commander has left. */
  hpPct: number;
  seconds: number;
}

export function challengeScore({ camps, victory, hpPct, seconds }: ChallengeResult, score: ChallengeConfig['score']): number {
  const progress = camps * score.camp;
  if (!victory) return progress;
  const speed = Math.max(0, score.parSec - seconds) * score.perSec;
  return Math.round(progress + score.boss + hpPct * score.perHpPct + speed);
}

/** Notes a finished try. `gold` is what the first win of the day paid. */
export function recordChallenge(
  saveState: SaveState,
  dayKey: string,
  score: number,
  victory: boolean,
  { firstWinGold }: ChallengeConfig,
): { saveState: SaveState; gold: number; isRecord: boolean } {
  const bestEver = Math.max(saveState.challenge.bestEver, score);
  // A try that began yesterday no longer counts for today's list.
  if (dayKey < saveState.challenge.dayKey) {
    return { saveState: { ...saveState, challenge: { ...saveState.challenge, bestEver } }, gold: 0, isRecord: false };
  }
  const today = saveState.challenge.dayKey === dayKey ? saveState.challenge : { best: 0, tries: 0, won: false };
  const gold = victory && !today.won ? firstWinGold : 0;
  return {
    saveState: {
      ...saveState,
      challenge: { dayKey, best: Math.max(today.best, score), tries: today.tries + 1, won: today.won || victory, bestEver },
      commander: { ...saveState.commander, gold: saveState.commander.gold + gold },
    },
    gold,
    isRecord: score > today.best,
  };
}
