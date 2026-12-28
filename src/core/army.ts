import { checkedBody, cleanCode, readDigits, withCheck, writeDigits } from './codes';
import { COMBAT_GRID_COLS, COMBAT_GRID_ROWS } from './combat';
import type {
  ArmyConfig,
  ArmyLists,
  ArmyUnit,
  EnemyArchetype,
  MatchRecord,
  SaveState,
  StarLevel,
  UnitDefinition,
  UnitEffectiveStats,
  UnitInstance,
} from './types';

/** Tells a squad from the code of a duel. */
const MARK = 'D';
const MAX_GEAR = 2;
const CELLS = COMBAT_GRID_COLS * COMBAT_GRID_ROWS;
const STARS = 3;
const GROUP = 5;
const CODE_PATTERN = new RegExp(`(?<![0-9A-Z])${MARK}[0-9A-Z](?:-?[0-9A-Z]){5,80}(?![0-9A-Z])`, 'gi');

/** Everyone on the field, front row first. */
export function armyFrom(roster: readonly UnitInstance[]): ArmyUnit[] {
  return roster
    .filter((unit) => unit.deployed)
    .map(({ definitionId, star, gridCol = 0, gridRow = 0, gear = [], evolution }) => ({
      id: definitionId,
      star,
      col: gridCol,
      row: gridRow,
      gear: [...gear],
      ...(evolution && { evolution }),
    }))
    .sort((a, b) => a.row - b.row || a.col - b.col);
}

export function rosterOf(army: readonly ArmyUnit[], prefix: string): UnitInstance[] {
  return army.map(({ id, star, col, row, gear, evolution }, index) => ({
    instanceId: `${prefix}_${index + 1}`,
    definitionId: id,
    star,
    deployed: true,
    gridCol: col,
    gridRow: row,
    gear: [...gear],
    ...(evolution && { evolution }),
  }));
}

/** Units and gear are written as their place in the lists, so new ones must be added at the end. */
export function encodeArmy(army: readonly ArmyUnit[], lists: ArmyLists): string {
  const units = army.map(({ id, star, col, row, gear, evolution }) => {
    const worn = gear.slice(0, MAX_GEAR);
    const way = (lists.evolutions[id]?.findIndex((other) => other.id === evolution) ?? -1) + 1;
    const place = (((way * (MAX_GEAR + 1) + worn.length) * STARS + star - 1) * COMBAT_GRID_ROWS + row) * COMBAT_GRID_COLS + col;
    return writeDigits(lists.units.indexOf(id), 1) + writeDigits(place, 2) + worn.map((piece) => writeDigits(lists.gear.indexOf(piece), 1)).join('');
  });
  const code = withCheck(MARK + writeDigits(army.length, 1) + units.join(''));
  return code.match(new RegExp(`.{1,${GROUP}}`, 'g'))!.join('-');
}

function readArmy(body: string, lists: ArmyLists): ArmyUnit[] | null {
  const size = readDigits(body[1]!);
  const army: ArmyUnit[] = [];
  const taken = new Set<number>();
  let at = 2;
  for (let i = 0; i < size; i += 1) {
    if (at + 3 > body.length) return null;
    const id = lists.units[readDigits(body[at]!)];
    const place = readDigits(body.slice(at + 1, at + 3));
    at += 3;
    const cell = place % CELLS;
    const rest = Math.floor(place / CELLS);
    const grown = Math.floor(rest / STARS);
    const pieces = grown % (MAX_GEAR + 1);
    const way = Math.floor(grown / (MAX_GEAR + 1));
    const evolution = id && way > 0 ? lists.evolutions[id]?.[way - 1]?.id : undefined;
    const gear = [...body.slice(at, at + pieces)].map((digit) => lists.gear[readDigits(digit)]);
    at += pieces;
    if (!id || (way > 0 && !evolution) || gear.length !== pieces || gear.includes(undefined) || taken.has(cell)) return null;
    taken.add(cell);
    army.push({
      id,
      star: ((rest % STARS) + 1) as StarLevel,
      col: cell % COMBAT_GRID_COLS,
      row: Math.floor(cell / COMBAT_GRID_COLS),
      gear: gear as string[],
      ...(evolution && { evolution }),
    });
  }
  return at === body.length && army.length > 0 ? army : null;
}

/** Finds the first good code in a text, which may be a whole message. */
export function decodeArmy(text: string, lists: ArmyLists): ArmyUnit[] | null {
  for (const [found] of text.matchAll(CODE_PATTERN)) {
    const body = checkedBody(cleanCode(found));
    const army = body && readArmy(body, lists);
    if (army) return army;
  }
  return null;
}

/** A unit of the other side, who fights like a monster but uses its own skill. */
export function foeArchetype(
  { definitionId, star }: UnitInstance,
  def: UnitDefinition,
  stats: UnitEffectiveStats,
  starSkillMult: number,
  config: ArmyConfig,
): EnemyArchetype {
  const { ultimate, visual } = def;
  const crit = 1 + (stats.critChancePct / 100) * (stats.critDamagePct / 100 - 1);
  const manaPerSec = config.manaPerHit * stats.attackSpeed * (1 + stats.manaRegenPct / 100) + config.manaPerSecTaken;
  return {
    id: `foe_${definitionId}_${star}`,
    nameKey: def.nameKey,
    role: stats.range > 100 ? 'ranged' : 'melee',
    hp: Math.round((stats.hp * config.foeHpMult) / (1 - stats.damageReductionPct / 100)),
    atk: Math.round(stats.atk * crit * config.foeAtkMult),
    def: stats.def,
    attackSpeed: stats.attackSpeed,
    range: stats.range,
    moveSpeed: stats.moveSpeed,
    goldReward: 0,
    expReward: 0,
    color: visual.accentColor,
    radius: 20 + star * 2,
    textureKey: visual.textureKey,
    star,
    behavior: {
      kind: 'caster',
      effect: ultimate.effect,
      nameKey: ultimate.nameKey,
      everySec: stats.maxMana / manaPerSec,
      power: Math.round((stats.atk * ultimate.powerMultiplier * starSkillMult * (1 + stats.skillPowerPct / 100) * config.castPowerPct) / 100),
      radius: Math.min(config.maxRadius, ultimate.radius),
      holdSec: ultimate.durationSec ?? 0,
      targets: ultimate.maxTargets ?? ultimate.count ?? config.volleyTargets,
    },
  };
}

/** Keeps a squad for later matches, the newest first. */
export function keepArmy(saveState: SaveState, code: string, { kept }: ArmyConfig): SaveState {
  return { ...saveState, armies: [code, ...saveState.armies.filter((other) => other !== code)].slice(0, kept) };
}

export function matchRecord({ matches }: Pick<SaveState, 'matches'>, code: string): MatchRecord | null {
  return matches.find((entry) => entry.code === code) ?? null;
}

/** Notes a match against the squad behind the code. The one played last comes first. */
export function recordMatch(saveState: SaveState, code: string, victory: boolean, { matchesKept }: ArmyConfig): SaveState {
  const known = matchRecord(saveState, code);
  const entry: MatchRecord = { code, wins: (known?.wins ?? 0) + (victory ? 1 : 0), tries: (known?.tries ?? 0) + 1 };
  return { ...saveState, matches: [entry, ...saveState.matches.filter((other) => other !== known)].slice(0, matchesKept) };
}
