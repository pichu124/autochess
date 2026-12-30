import { checkedBody, cleanCode, readDigits, withCheck, writeDigits } from './codes';
import type { BossDesign, EnemyArchetype, ForgeConfig, SaveState, StageDefinition } from './types';

export type { BossDesign } from './types';

/** Tells a boss from the code of a squad, a map or a duel. */
const MARK = 'B';
const HALF = 5;
const MAX_SECONDS = 32 ** 2 - 1;
const CODE_PATTERN = new RegExp(`(?<![0-9A-Z])${MARK}(?:-?[0-9A-Z]){10}(?![0-9A-Z])`, 'gi');

/** Mark, body, three moves, weak point, power and the seconds its maker needed. New things must be added at the end of their lists. */
export function encodeBoss({ body, moves, weak, power }: BossDesign, seconds: number, { bodies, moves: known, weaks }: ForgeConfig): string {
  const places = [bodies.indexOf(body), ...moves.map((id) => Object.keys(known).indexOf(id)), Object.keys(weaks).indexOf(weak), power];
  const code = withCheck(MARK + places.map((place) => writeDigits(place, 1)).join('') + writeDigits(Math.min(MAX_SECONDS, Math.ceil(seconds)), 2));
  return `${code.slice(0, HALF)}-${code.slice(HALF)}`;
}

function readBoss(body: string, { bodies, moves, weaks, powers }: ForgeConfig): { design: BossDesign; seconds: number } | null {
  const [shape, first, second, third, weakAt, power] = [...body.slice(1, 7)].map(readDigits) as [number, number, number, number, number, number];
  const ids = [first, second, third].map((at) => Object.keys(moves)[at]);
  const [look, weak] = [bodies[shape], Object.keys(weaks)[weakAt]];
  if (!look || !weak || ids.includes(undefined) || new Set(ids).size !== ids.length || !powers[power - 1]) return null;
  return { design: { body: look, moves: ids as string[], weak, power }, seconds: readDigits(body.slice(7)) };
}

/** Finds the first good code in a text, which may be a whole message. */
export function decodeBoss(text: string, config: ForgeConfig): { design: BossDesign; seconds: number } | null {
  for (const [found] of text.matchAll(CODE_PATTERN)) {
    const body = checkedBody(cleanCode(found));
    const boss = body && readBoss(body, config);
    if (boss) return boss;
  }
  return null;
}

/** Two bosses are the same when they fight the same. The first move only matters when it can be broken off. */
export function keyOfBoss({ body, moves, weak, power }: BossDesign, { weaks }: ForgeConfig): string {
  const held = weaks[weak]?.stopsFirst ? 1 : 0;
  return [body, ...moves.slice(0, held), ...moves.slice(held).sort(), weak, power].join('|');
}

export function toggleMove(moves: readonly string[], id: string, { moveCount }: ForgeConfig): string[] {
  return moves.includes(id) ? moves.filter((other) => other !== id) : [...moves, id].slice(-moveCount);
}

/** The bosses the player has beaten lend their bodies. */
export function bodiesFor(highestStageCleared: number, stages: readonly StageDefinition[], { bodies }: ForgeConfig): string[] {
  const beaten = new Set(stages.filter(({ index }) => index <= Math.max(1, highestStageCleared)).map(({ boss }) => boss.archetypeId));
  return bodies.filter((id) => beaten.has(id));
}

/** The boss itself: the same strength for whoever fights it, whatever its body. */
export function forgedArchetype({ body, moves, weak, power }: BossDesign, enemies: Readonly<Record<string, EnemyArchetype>>, config: ForgeConfig): EnemyArchetype {
  const base = enemies[body]!;
  const { hp, atk } = config.powers[power - 1]!;
  const { hpPct, weakPct, stopsFirst } = config.weaks[weak]!;
  const place = config.places[body]!;
  const abilities = moves.map((id) => config.moves[id]!);
  return {
    ...base,
    hp,
    atk,
    def: config.def,
    goldReward: 0,
    expReward: 0,
    parts: [{ ...place, hpPct, ...(weakPct && { weakPct }), ...(stopsFirst && { stops: [abilities[0]!.kind] }) }],
    bossConfig: { ...base.bossConfig!, phases: [{ hpPct: 100, ...config.opening, abilities }] },
  };
}

/** Keeps the best time, and pays for the first win of a day. */
export function recordForge(
  save: SaveState,
  design: BossDesign,
  seconds: number,
  dayKey: string,
  config: ForgeConfig,
): { saveState: SaveState; gems: number; best: number } {
  const { forge, commander } = save;
  const key = keyOfBoss(design, config);
  const best = Math.min(Math.ceil(seconds), forge.beaten[key] ?? Infinity);
  const gems = forge.paidDay === dayKey ? 0 : config.gemsPerPower * design.power;
  const others = Object.entries(forge.beaten).filter(([id]) => id !== key);
  return {
    gems,
    best,
    saveState: {
      ...save,
      forge: { ...forge, paidDay: dayKey, beaten: Object.fromEntries([...others, [key, best]].slice(-config.kept)) },
      commander: { ...commander, gold: commander.gold + gems },
    },
  };
}
