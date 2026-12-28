import { checkedBody, cleanCode, readDigits, withCheck, writeDigits } from './codes';
import type { ChallengeConfig, Duel, DuelRecord, SaveState } from './types';

const SEED_DIGITS = 7;
const SCORE_DIGITS = 3;
/** Added to the place of the stage for a fair duel. */
const FAIR_MARK = 16;
const MAX_SCORE = 32 ** SCORE_DIGITS - 1;
const CODE_PATTERN = /(?<![0-9A-Z])[0-9A-Z]{4}-?[0-9A-Z]{5}-?[0-9A-Z]{5}(?![0-9A-Z])/g;

/** Stages and rules are written as their place in the lists, so new ones must be added at the end. */
export function encodeDuel({ seed, stageId, ruleId, target, fair }: Duel, { stages, rules }: ChallengeConfig): string {
  const body =
    writeDigits(seed, SEED_DIGITS) +
    writeDigits(stages.findIndex(({ id }) => id === stageId) + (fair ? FAIR_MARK : 0), 1) +
    writeDigits(rules.findIndex(({ id }) => id === ruleId), 1) +
    writeDigits(Math.min(MAX_SCORE, Math.max(0, Math.round(target))), SCORE_DIGITS);
  const code = withCheck(body);
  return `${code.slice(0, 4)}-${code.slice(4, 9)}-${code.slice(9)}`;
}

function decode(code: string, { stages, rules }: ChallengeConfig): Duel | null {
  const body = checkedBody(code);
  if (!body) return null;
  const place = readDigits(body[SEED_DIGITS]!);
  const stage = stages[place % FAIR_MARK];
  const rule = rules[readDigits(body[SEED_DIGITS + 1]!)];
  if (!stage || !rule) return null;
  const duel = { seed: readDigits(body.slice(0, SEED_DIGITS)), stageId: stage.id, ruleId: rule.id, target: readDigits(body.slice(-SCORE_DIGITS)) };
  return place >= FAIR_MARK ? { ...duel, fair: true } : duel;
}

/** Finds the first good code in a text, which may be a whole message. */
export function decodeDuel(text: string, config: ChallengeConfig): Duel | null {
  for (const [found] of text.toUpperCase().matchAll(CODE_PATTERN)) {
    const duel = decode(cleanCode(found), config);
    if (duel) return duel;
  }
  return null;
}

/** A new map; the rule too is left to chance unless one is given. */
export function createDuel(rng: () => number, { stages, rules }: ChallengeConfig, ruleId?: string): Duel {
  return {
    seed: Math.floor(rng() * 0xffffffff),
    stageId: stages[Math.floor(rng() * stages.length)]!.id,
    ruleId: ruleId ?? rules[Math.floor(rng() * rules.length)]!.id,
    target: 0,
  };
}

/** The same map and rule, whatever the score that came with the code. */
const isSame = (a: Duel, b: Duel): boolean =>
  a.seed === b.seed && a.stageId === b.stageId && a.ruleId === b.ruleId && Boolean(a.fair) === Boolean(b.fair);

export function duelRecord({ duels }: Pick<SaveState, 'duels'>, duel: Duel): DuelRecord | null {
  return duels.find((entry) => isSame(entry, duel)) ?? null;
}

/** Notes a finished try. The one played last comes first. */
export function recordDuel(saveState: SaveState, duel: Duel, score: number, { duelsKept }: ChallengeConfig): SaveState {
  const known = duelRecord(saveState, duel);
  const entry: DuelRecord = {
    seed: duel.seed,
    stageId: duel.stageId,
    ruleId: duel.ruleId,
    target: Math.max(duel.target, known?.target ?? 0),
    best: Math.max(score, known?.best ?? 0),
    tries: (known?.tries ?? 0) + 1,
    ...(duel.fair && { fair: true }),
  };
  return { ...saveState, duels: [entry, ...saveState.duels.filter((other) => other !== known)].slice(0, duelsKept) };
}
