import { decodeArmy } from './army';
import { checkedBody, cleanCode, DIGITS, withCheck } from './codes';
import { COMBAT_GRID_COLS } from './combat';
import type { ArmyLists, ArmyUnit, CoopConfig, CoopRun, SaveState } from './types';

const ROOM_LETTERS = 4;

export function newRoom(rng: () => number): string {
  return withCheck(Array.from({ length: ROOM_LETTERS }, () => DIGITS[Math.floor(rng() * DIGITS.length)]).join(''));
}

/** The room somebody typed, or null when a letter is wrong. */
export function cleanRoom(text: string): string | null {
  const code = cleanCode(text.trim());
  return checkedBody(code)?.length === ROOM_LETTERS ? code : null;
}

interface CoopPlayer {
  /** Tells one phone from another; new for every visit. */
  from: string;
  commander: string;
  army: string;
}

/** How one side is doing, sent a few times a second. */
export interface CoopPulse {
  kind: 'pulse';
  n: number;
  x: number;
  y: number;
  hpPct: number;
  /** All the damage of this side so far. */
  dealt: number;
  boss: [number, number];
  /** Place of each hero, and 1 while they stand. */
  units: Array<[number, number, number]>;
  /** The fight is over for this side. */
  done: boolean;
  /** Whom the boss is after; only the host says so. */
  aim?: CoopRun['side'];
}

export type CoopMessage =
  | ({ kind: 'hello' } & CoopPlayer)
  | ({ kind: 'start'; to: string; bossId: string; hp: number; stages: number } & CoopPlayer)
  | CoopPulse
  | { kind: 'bye' };

export interface CoopLists {
  armies: ArmyLists;
  commanders: readonly string[];
  bosses: readonly string[];
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const isRow = (value: unknown, length: number): value is number[] => Array.isArray(value) && value.length === length && value.every(isNumber);
const MOST_UNITS = 20;

/** Anybody who knows the room can send anything, so everything is looked at first. */
export function readCoopMessage(raw: unknown, { armies, commanders, bosses }: CoopLists): CoopMessage | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { kind, from, to, commander, army, bossId, hp, stages, n, x, y, hpPct, dealt, boss, units, done, aim } = raw as Record<string, unknown>;
  if (kind === 'bye') return { kind };
  if (kind === 'pulse') {
    if (![n, x, y, hpPct, dealt].every(isNumber) || (dealt as number) < 0 || !isRow(boss, 2)) return null;
    if (!Array.isArray(units) || units.length > MOST_UNITS || !units.every((row) => isRow(row, 3))) return null;
    return { kind, n, x, y, hpPct, dealt, boss, units, done: done === true, ...((aim === 'host' || aim === 'guest') && { aim }) } as CoopPulse;
  }
  if (typeof from !== 'string' || typeof commander !== 'string' || !commanders.includes(commander)) return null;
  if (typeof army !== 'string' || !decodeArmy(army, armies)) return null;
  if (kind === 'hello') return { kind, from, commander, army };
  if (kind !== 'start' || typeof to !== 'string' || typeof bossId !== 'string' || !bosses.includes(bossId)) return null;
  if (!isNumber(hp) || hp <= 0 || !isNumber(stages)) return null;
  return { kind, from, commander, army, to, bossId, hp, stages };
}

/** What is known of the friend. */
export interface CoopMate {
  pulse: CoopPulse | null;
  at: number;
}

export const NO_MATE: CoopMate = { pulse: null, at: 0 };

/** News can overtake each other on the way. */
export function afterPulse({ pulse }: CoopMate, news: CoopPulse, now: number): CoopMate {
  if (pulse && news.n <= pulse.n) return { pulse, at: now };
  return { pulse: { ...news, dealt: Math.max(news.dealt, pulse?.dealt ?? 0) }, at: now };
}

export function isGone({ pulse, at }: CoopMate, now: number, { goneAfterMs }: Pick<CoopConfig, 'goneAfterMs'>): boolean {
  return pulse !== null && !pulse.done && now - at > goneAfterMs;
}

export function isJointWin(mine: number, theirs: number, hp: number): boolean {
  return mine + theirs >= hp;
}

/** The strongest of a squad; two halves share the field. */
export function halfOf(army: readonly ArmyUnit[], { unitsEach }: Pick<CoopConfig, 'unitsEach'>): ArmyUnit[] {
  return [...army].sort((a, b) => b.star - a.star).slice(0, unitsEach);
}

/** Moves a half onto its own columns, whoever stood in front still in front. */
export function onSide(army: readonly ArmyUnit[], side: CoopRun['side']): ArmyUnit[] {
  const wide = COMBAT_GRID_COLS / 2;
  return [...army]
    .sort((a, b) => a.row - b.row || a.col - b.col)
    .map((unit, i) => ({ ...unit, row: Math.floor(i / wide), col: (i % wide) + (side === 'host' ? 0 : wide) }));
}

export function coopHp(armies: ReadonlyArray<readonly ArmyUnit[]>, { hpBase, hpPerStar }: Pick<CoopConfig, 'hpBase' | 'hpPerStar'>): number {
  return hpBase + armies.flat().reduce((sum, { star }) => sum + hpPerStar[star], 0);
}

/** Whom the boss is after at this moment of the fight. */
export function aimOf(fightSec: number, stands: Record<CoopRun['side'], boolean>, { aimSec }: Pick<CoopConfig, 'aimSec'>): CoopRun['side'] {
  if (stands.host !== stands.guest) return stands.host ? 'host' : 'guest';
  return Math.floor(fightSec / aimSec) % 2 === 0 ? 'host' : 'guest';
}

/** How hard the boss hits on this phone. */
export function bossMult(side: CoopRun['side'], aim: CoopRun['side'] | undefined, { aimedPct, sparedPct }: Pick<CoopConfig, 'aimedPct' | 'sparedPct'>): number {
  if (!aim) return 1;
  return aim === side ? 1 + aimedPct / 100 : 1 - sparedPct / 100;
}

/** A Commander on the ground. `leftSec` is null while they stand. */
export interface DownState {
  leftSec: number | null;
  helpedSec: number;
  falls: number;
  /** Was helped up just now. */
  isUp: boolean;
}

export const NOT_DOWN: DownState = { leftSec: null, helpedSec: 0, falls: 0, isUp: false };

/** Waits for help, or null when this was the end. */
export function whenFalling({ falls }: DownState, hasHelp: boolean, { bleedSec, mostHelp }: Pick<CoopConfig, 'bleedSec' | 'mostHelp'>): DownState | null {
  return hasHelp && falls < mostHelp ? { leftSec: bleedSec, helpedSec: 0, falls: falls + 1, isUp: false } : null;
}

export function stepDown(down: DownState, dtSec: number, isHelped: boolean, { helpSec }: Pick<CoopConfig, 'helpSec'>): DownState {
  if (down.leftSec === null) return down;
  const helpedSec = isHelped ? down.helpedSec + dtSec : 0;
  if (helpedSec >= helpSec) return { ...down, leftSec: null, helpedSec: 0, isUp: true };
  // Nobody bleeds out in the arms of a friend.
  return { ...down, helpedSec, leftSec: isHelped ? down.leftSec : Math.max(0, down.leftSec - dtSec) };
}

/** What the next wins of this day still pay. */
export function prizesLeft({ coop }: Pick<SaveState, 'coop'>, dayKey: string, { prizes }: Pick<CoopConfig, 'prizes'>): number[] {
  return prizes.slice(coop.dayKey === dayKey ? coop.wins : 0);
}

export function recordCoopWin(save: SaveState, dayKey: string, config: Pick<CoopConfig, 'prizes'>): { saveState: SaveState; gems: number } {
  const gems = prizesLeft(save, dayKey, config)[0] ?? 0;
  const wins = save.coop.dayKey === dayKey ? save.coop.wins : 0;
  return { gems, saveState: { ...save, coop: { dayKey, wins: wins + 1 }, commander: { ...save.commander, gold: save.commander.gold + gems } } };
}
