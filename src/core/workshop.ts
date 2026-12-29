import { checkedBody, cleanCode, readDigits, withCheck, writeDigits } from './codes';
import type { SaveState, StageDefinition, WorkshopConfig, WorkshopMap } from './types';

/** Tells a map from the codes of duels and squads. */
const MARK = 'M';
const GROUP = 5;
const HEAD_DIGITS = 6;
/** Pieces a place on the map can hold in a code; packs come after chests and shrines. */
const PIECES_PER_CELL = 20;
/** Fights stand this many places apart. */
const FIGHT_GAP = 2;
const CODE_PATTERN = new RegExp(`(?<![0-9A-Z])${MARK}[0-9A-Z](?:-?[0-9A-Z]){6,40}(?![0-9A-Z])`, 'gi');

export const BOSS_PIECE = 'boss';

export const piecesOf = ({ packs }: WorkshopConfig): string[] => ['chest', 'shrine', ...packs.map(({ id }) => id)];

export function newMap({ cols }: WorkshopConfig): WorkshopMap {
  return { place: 0, strength: 1, boss: 0, bossCell: Math.floor(cols / 2), items: [] };
}

/** What stands where. */
export function cellsOf({ bossCell, items }: WorkshopMap): Record<number, string> {
  return { ...Object.fromEntries(items.map(({ cell, piece }) => [cell, piece])), [bossCell]: BOSS_PIECE };
}

const isCamp = (piece: string): boolean => piece !== 'chest' && piece !== 'shrine';

export const isPlayable = ({ items }: WorkshopMap): boolean => items.some(({ piece }) => isCamp(piece));

/** The map with one more piece, or null when it cannot stand there. The boss only moves. */
export function placePiece(map: WorkshopMap, piece: string, cell: number, config: WorkshopConfig): WorkshopMap | null {
  const { cols, rows, maxCamps, maxChests, maxShrines } = config;
  const row = Math.floor(cell / cols);
  const isBoss = piece === BOSS_PIECE;
  if (cell < 0 || row >= rows || cellsOf(map)[cell] !== undefined) return null;
  if (isBoss || isCamp(piece)) {
    if (row === rows - 1) return null;
    const fights = [...map.items.filter((item) => isCamp(item.piece)).map((item) => item.cell), ...(isBoss ? [] : [map.bossCell])];
    const isNear = (other: number) => Math.max(Math.abs((other % cols) - (cell % cols)), Math.abs(Math.floor(other / cols) - row)) < FIGHT_GAP;
    if (fights.some(isNear)) return null;
  }
  if (isBoss) return { ...map, bossCell: cell };
  const most = piece === 'chest' ? maxChests : piece === 'shrine' ? maxShrines : maxCamps;
  const alike = map.items.filter((item) => (isCamp(piece) ? isCamp(item.piece) : item.piece === piece)).length;
  return alike >= most ? null : { ...map, items: [...map.items, { piece, cell }] };
}

export const clearCell = (map: WorkshopMap, cell: number): WorkshopMap => ({ ...map, items: map.items.filter((item) => item.cell !== cell) });

/** Pieces, bosses and places are written as their place in the lists, so new ones must be added at the end. */
export function encodeMap({ place, strength, boss, bossCell, items }: WorkshopMap, config: WorkshopConfig): string {
  const pieces = piecesOf(config);
  const body =
    MARK +
    writeDigits(place, 1) +
    writeDigits(strength, 1) +
    writeDigits(boss, 1) +
    writeDigits(bossCell, 2) +
    items.map(({ piece, cell }) => writeDigits(cell * PIECES_PER_CELL + pieces.indexOf(piece), 2)).join('');
  return withCheck(body).match(new RegExp(`.{1,${GROUP}}`, 'g'))!.join('-');
}

function decode(code: string, config: WorkshopConfig): WorkshopMap | null {
  const body = checkedBody(code);
  if (!body || body.length < HEAD_DIGITS || body.length % 2 !== 0) return null;
  const [place, strength, boss] = [1, 2, 3].map((i) => readDigits(body[i]!)) as [number, number, number];
  if (!config.places[place] || config.strengths[strength] === undefined || !config.bosses[boss]) return null;
  const pieces = piecesOf(config);
  let map: WorkshopMap | null = placePiece({ place, strength, boss, bossCell: -1, items: [] }, BOSS_PIECE, readDigits(body.slice(4, HEAD_DIGITS)), config);
  // Every piece is placed anew, so a code cannot break the rules.
  for (let i = HEAD_DIGITS; map && i < body.length; i += 2) {
    const value = readDigits(body.slice(i, i + 2));
    const piece = pieces[value % PIECES_PER_CELL];
    map = piece === undefined ? null : placePiece(map, piece, Math.floor(value / PIECES_PER_CELL), config);
  }
  return map;
}

/** Finds the first good code in a text, which may be a whole message. */
export function decodeMap(text: string, config: WorkshopConfig): WorkshopMap | null {
  for (const [found] of text.toUpperCase().matchAll(CODE_PATTERN)) {
    const map = decode(cleanCode(found), config);
    if (map) return map;
  }
  return null;
}

export function mapStage({ place, strength, boss, bossCell, items }: WorkshopMap, config: WorkshopConfig, stages: Record<string, StageDefinition>): StageDefinition {
  const { id: stageId, statScale } = config.places[place]!;
  const { siege: _siege, islands: _islands, tide: _tide, secret: _secret, wind: _wind, terrain: _terrain, ...look } = stages[stageId]!;
  const point = (cell: number) => ({
    x: config.originX + (cell % config.cols) * config.cellPx,
    y: config.originY + Math.floor(cell / config.cols) * config.cellPx,
  });
  const only = (piece: string) => items.filter((item) => item.piece === piece);
  const camps = items
    .flatMap(({ piece, cell }) => {
      const pack = config.packs.find(({ id }) => id === piece);
      return pack ? [{ ...point(cell), aggroRadius: config.campAggro, enemies: pack.enemies, lootChance: 0 }] : [];
    })
    .sort((a, b) => b.y - a.y || a.x - b.x)
    .map((camp, index) => ({ ...camp, id: `map_camp_${index + 1}` }));
  return {
    ...look,
    mapWidth: config.mapWidth,
    mapHeight: config.mapHeight,
    spawnPoint: { x: Math.round(config.mapWidth / 2), y: config.spawnY },
    enemyStatScale: statScale * config.strengths[strength]!,
    bossStatMult: config.bossStatMult,
    elite: { ...look.elite, chancePct: 0 },
    camps,
    chests: only('chest').map(({ cell }, i) => ({ id: `map_chest_${i + 1}`, ...point(cell), ...config.chest, guaranteedItem: false, locked: false })),
    shrines: only('shrine').map(({ cell }, i) => ({ id: `map_shrine_${i + 1}`, ...point(cell), ...config.shrine })),
    boss: { ...look.boss, ...point(bossCell), archetypeId: config.bosses[boss]!, aggroRadius: config.bossAggro, goldReward: 0, expReward: 0 },
  };
}

/** The same weather and look for everyone who plays the map. */
export const mapSeed = (code: string): number => [...code].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);

/** Notes a finished try. The map played last comes first. */
export function recordMap(save: SaveState, code: string, victory: boolean, { kept }: WorkshopConfig): SaveState {
  const { maps } = save.workshop;
  const known = maps.find((entry) => entry.code === code);
  const entry = { code, tries: (known?.tries ?? 0) + 1, wins: (known?.wins ?? 0) + (victory ? 1 : 0) };
  return { ...save, workshop: { ...save.workshop, maps: [entry, ...maps.filter((other) => other !== known)].slice(0, kept) } };
}
