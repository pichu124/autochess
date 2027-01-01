import { noCompanions, sanitizeCompanions } from './companions';
import { readPackCode } from './pack';
import { NO_MARKET } from './market';
import { STAT_MODIFIER_KEYS } from './synergy';
import type { MarketState, SubStat } from './types';
import { knownScenes } from './story';
import { RARITY_ORDER } from './equipment';
import { NO_LUCK } from './loot';
import { recordItems } from './collection';
import { VETERAN_FIGHTS, splitFeatures } from './features';
import { isValidCell } from './formation';
import { TUTORIAL_SIGNALS } from './tutorial';
import type {
  WorkshopState,
  MatchRecord,
  PetState,
  JourneyCarry,
  RegionsSave,
  HuntProgress, JourneyProgress, ChallengeState, CollectionState, DuelRecord, GridCell, ItemInstance, LuckState, Rarity, RunKind, RunRecord, SaveAdapter, SaveState, StarLevel, StorageLike } from './types';

export const SAVE_SCHEMA_VERSION = 2;
export const DEFAULT_SAVE_STORAGE_KEY = 'autochess_explorer_save_v1';

const VALID_RARITIES = new Set<string>(RARITY_ORDER);

export function createDefaultSaveState(nowTimestamp: number = Date.now()): SaveState {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    lastActiveTimestamp: nowTimestamp,
    highestStageCleared: 0,
    highestTierCleared: 0,
    towerBest: 0,
    commanderId: 'knight',
    challenge: { dayKey: '', best: 0, tries: 0, won: false, bestEver: 0 },
    stats: {},
    achievements: [],
    secretsBeaten: [],
    season: { key: '', progress: {}, claimed: [] },
    seasonOutfits: [],
    history: [],
    tally: { runs: {}, wins: {}, units: {} },
    duels: [],
    workshop: { draft: null, maps: [] },
    bonds: {},
    duosFound: [],
    tales: {},
    puzzle: { dayKey: '', marks: [], streak: 0, solvedOn: '' },
    forge: { draft: null, beaten: {}, paidDay: '' },
    cup: null,
    cups: { dayKey: '', paid: 0, best: 0, wins: 0 },
    nemesis: null,
    avenged: 0,
    asked: { at: 0, count: 0 },
    coop: { dayKey: '', wins: 0 },
    reactionsFound: [],
    outfits: {},
    losses: {},
    commander: {
      level: 1,
      exp: 0,
      gold: 0,
      skillLevels: {
        rally_heal: 1,
        attack_order: 1,
        loot_vortex: 1,
        meteor_strike: 1,
      },
      talentRanks: {},
      talentPoints: 0,
    },
    inventory: [],
    totalRunsCompleted: 0,
    regions: { at: null, wins: {}, carry: {} },
    regionsSeen: false,
    companions: noCompanions(),
    settings: { epic: true, rpg: true, sound: true, voices: true, music: true, shake: true, sharp: true, fast: false, large: false, clear: false, calm: false, lefty: false, numbers: false, saver: false, count: true, clips: true, buzz: true, remind: false },
    daily: { dayKey: '', progress: {}, claimed: [] },
    collection: { units: {}, items: {} },
    formation: {},
    tutorialDone: false,
    tutorialSeen: [],
    fightsWon: 0,
    featuresSeen: [],
    paths: {},
    pathPoints: {},
    foes: {},
    village: {},
    pet: { chosen: null, love: {}, pattedOn: '' },
    hunt: sanitizeHunt(null),
    villain: { wins: {} },
    pack: { code: null, paidWeek: '' },
    ladder: { paidWeek: '' },
    luck: { ...NO_LUCK },
    market: { ...NO_MARKET },
    storySeen: [],
    armies: [],
    plans: [],
    planCode: null,
    matches: [],
    journey: { weekKey: '', leg: 0, paid: 0, won: 0, carry: null },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeCarry(carry: unknown): JourneyCarry | null {
  const isWhole =
    isRecord(carry) &&
    ['hpPct', 'gold', 'runLevel', 'runExp', 'maxSquadSlots'].every((key) => Number.isFinite(carry[key])) &&
    ['roster', 'gearBag', 'relics'].every((key) => Array.isArray(carry[key])) &&
    ['shop', 'skillLevels', 'squadBuffs', 'draftPickCounts'].every((key) => isRecord(carry[key]));
  return isWhole ? (carry as unknown as JourneyCarry) : null;
}

/** A squad that cannot be read sends the player back to the first place of the journey. */
function sanitizeJourney(raw: unknown): JourneyProgress {
  const from = isRecord(raw) ? raw : {};
  const count = (key: string) => Math.floor(toFiniteNonNegative(from[key]));
  const carry = sanitizeCarry(from['carry']);
  return {
    weekKey: typeof from['weekKey'] === 'string' ? from['weekKey'] : '',
    leg: carry ? count('leg') : 0,
    paid: count('paid'),
    won: count('won'),
    carry,
  };
}

/** The first version knew one region only. */
const FIRST_REGION = 'region_1';

function sanitizeRegions(raw: Record<string, unknown>): RegionsSave {
  const old = Math.floor(toFiniteNonNegative(raw['regionWins']));
  if (!isRecord(raw['regions'])) return { at: raw['inRegion'] === true ? FIRST_REGION : null, wins: old > 0 ? { [FIRST_REGION]: old } : {}, carry: {} };
  const { at, wins, carry } = raw['regions'];
  return {
    at: typeof at === 'string' ? at : null,
    wins: sanitizeNumberMap(wins, {}, 0),
    carry: Object.fromEntries(Object.entries(isRecord(carry) ? carry : {}).flatMap(([id, squad]) => (sanitizeCarry(squad) ? [[id, sanitizeCarry(squad)!]] : []))),
  };
}

function sanitizePack(raw: unknown): SaveState['pack'] {
  const { code, paidWeek } = isRecord(raw) ? raw : {};
  return { code: typeof code === 'string' ? readPackCode(code) : null, paidWeek: typeof paidWeek === 'string' ? paidWeek : '' };
}

function sanitizeVillain(raw: unknown): SaveState['villain'] {
  const wins = isRecord(raw) && isRecord(raw['wins']) ? raw['wins'] : {};
  return { wins: Object.fromEntries(Object.entries(wins).flatMap(([id, count]) => (toFiniteNonNegative(count) >= 1 ? [[id, Math.floor(toFiniteNonNegative(count))]] : []))) };
}

function sanitizeHunt(raw: unknown): HuntProgress {
  const from = isRecord(raw) ? raw : {};
  const count = (key: string) => Math.floor(toFiniteNonNegative(from[key]));
  const text = (key: string) => (typeof from[key] === 'string' ? from[key] : '');
  return { weekKey: text('weekKey'), dayKey: text('dayKey'), maxHp: count('maxHp'), dealt: count('dealt'), best: count('best'), paid: count('paid'), tries: count('tries') };
}

function sanitizeMatches(raw: unknown): MatchRecord[] {
  return (Array.isArray(raw) ? raw : []).flatMap((entry) =>
    isRecord(entry) && typeof entry['code'] === 'string'
      ? [{ code: entry['code'], wins: Math.floor(toFiniteNonNegative(entry['wins'])), tries: Math.floor(toFiniteNonNegative(entry['tries'])) }]
      : [],
  );
}

function toFiniteNonNegative(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, value);
}

function sanitizeCoop(raw: unknown): SaveState['coop'] {
  if (!isRecord(raw) || typeof raw['dayKey'] !== 'string') return { dayKey: '', wins: 0 };
  return { dayKey: raw['dayKey'], wins: Math.floor(toFiniteNonNegative(raw['wins'], 0)) };
}

/** A cup is only kept whole; half of one could not be played on. */
function sanitizeCup(raw: unknown): SaveState['cup'] {
  const isTeam = (team: unknown) => isRecord(team) && typeof team['hp'] === 'number' && Array.isArray(team['roster']);
  const isWhole = isRecord(raw) && typeof raw['round'] === 'number' && isTeam(raw['me']) && Array.isArray(raw['rivals']) && raw['rivals'].every(isTeam) && isRecord(raw['shop']) && Array.isArray(raw['shop']['slots']);
  return isWhole ? (raw as unknown as SaveState['cup']) : null;
}

function sanitizePuzzle(raw: unknown): SaveState['puzzle'] {
  const { dayKey, marks, streak, solvedOn } = isRecord(raw) ? raw : {};
  if (typeof dayKey !== 'string' || !Array.isArray(marks)) return { dayKey: '', marks: [], streak: 0, solvedOn: '' };
  return { dayKey, marks: marks.map(Boolean), streak: Number.isFinite(streak) ? Number(streak) : 0, solvedOn: typeof solvedOn === 'string' ? solvedOn : '' };
}

function sanitizeForge(raw: unknown): SaveState['forge'] {
  if (!isRecord(raw)) return { draft: null, beaten: {}, paidDay: '' };
  const { draft, beaten, paidDay } = raw;
  const isDesign =
    isRecord(draft) && typeof draft['body'] === 'string' && typeof draft['weak'] === 'string' && typeof draft['power'] === 'number' && Array.isArray(draft['moves']) && draft['moves'].every((id) => typeof id === 'string');
  return {
    draft: isDesign ? (draft as unknown as SaveState['forge']['draft']) : null,
    beaten: isRecord(beaten) ? Object.fromEntries(Object.entries(beaten).filter((entry): entry is [string, number] => Number.isFinite(entry[1]))) : {},
    paidDay: typeof paidDay === 'string' ? paidDay : '',
  };
}

function sanitizeCups(raw: unknown): SaveState['cups'] {
  const { paid = 0, best = 0, wins = 0 } = sanitizeNumberMap(raw, { paid: 0, best: 0, wins: 0 });
  return { dayKey: isRecord(raw) && typeof raw['dayKey'] === 'string' ? raw['dayKey'] : '', paid, best, wins };
}

function sanitizeNemesis(raw: unknown): SaveState['nemesis'] {
  if (!isRecord(raw) || typeof raw['archetypeId'] !== 'string') return null;
  const { nameId = 0, level = 1, wins = 1 } = sanitizeNumberMap(raw, { nameId: 0, level: 1, wins: 1 });
  return { archetypeId: raw['archetypeId'], nameId, level: Math.max(1, level), wins, ...(typeof raw['scar'] === 'string' && { scar: raw['scar'] }) };
}

function sanitizeAsked(raw: unknown): SaveState['asked'] {
  const { at = 0, count = 0 } = sanitizeNumberMap(raw, { at: 0, count: 0 });
  return { at, count };
}

function sanitizeTales(raw: unknown): SaveState['tales'] {
  if (!isRecord(raw)) return {};
  const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, tale]) => (isRecord(tale) && isCount(tale['step']) && isCount(tale['count']) ? [[id, { step: Math.floor(tale['step']), count: tale['count'] }]] : [])),
  );
}

function sanitizeNumberMap(
  raw: unknown,
  fallback: Record<string, number>,
  minValue = 0,
): Record<string, number> {
  const result: Record<string, number> = { ...fallback };
  if (!isRecord(raw)) return result;

  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      result[key] = Math.max(minValue, Math.floor(value));
    }
  }
  return result;
}

function sanitizeStrings(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : [];
}

function sanitizeInventory(raw: unknown): ItemInstance[] {
  if (!Array.isArray(raw)) return [];
  const items: ItemInstance[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) continue;
    const instanceId = entry['instanceId'];
    const templateId = entry['templateId'];
    const rarity = entry['rarity'];
    if (
      typeof instanceId !== 'string' ||
      instanceId.length === 0 ||
      typeof templateId !== 'string' ||
      templateId.length === 0 ||
      typeof rarity !== 'string' ||
      !VALID_RARITIES.has(rarity)
    ) {
      continue;
    }

    items.push({
      instanceId,
      templateId,
      rarity: rarity as Rarity,
      enhanceLevel: Math.floor(toFiniteNonNegative(entry['enhanceLevel'], 0)),
      equippedBy: typeof entry['equippedBy'] === 'string' ? entry['equippedBy'] : null,
      ...(isSub(entry['sub']) && { sub: { stat: entry['sub'].stat, value: entry['sub'].value } }),
    });
  }
  return items;
}

function isSub(raw: unknown): raw is SubStat {
  return isRecord(raw) && (STAT_MODIFIER_KEYS as readonly unknown[]).includes(raw['stat']) && typeof raw['value'] === 'number' && Number.isFinite(raw['value']);
}

function sanitizeMarket(raw: unknown): MarketState {
  if (!isRecord(raw)) return { ...NO_MARKET };
  const names = (key: string) => (Array.isArray(raw[key]) ? raw[key].filter((entry): entry is string => typeof entry === 'string') : []);
  const offer = raw['offer'];
  return {
    weekKey: typeof raw['weekKey'] === 'string' ? raw['weekKey'] : '',
    bought: names('bought'),
    rolls: Math.floor(toFiniteNonNegative(raw['rolls'], 0)),
    shards: Math.floor(toFiniteNonNegative(raw['shards'], 0)),
    offer: isRecord(offer) && typeof offer['itemId'] === 'string' && isSub(offer['sub']) ? { itemId: offer['itemId'], sub: offer['sub'] } : null,
    feast: typeof raw['feast'] === 'string' ? raw['feast'] : null,
    decor: names('decor'),
    outfits: names('outfits'),
  };
}

function sanitizeLuck(raw: unknown): LuckState {
  const { legendary = 0, ancient = 0 } = sanitizeNumberMap(raw, NO_LUCK);
  return { legendary, ancient };
}

function sanitizeCollection(raw: unknown): CollectionState {
  const source = isRecord(raw) ? raw : {};
  const units = Object.entries(sanitizeNumberMap(source['units'], {}, 1)).filter(
    ([, star]) => star <= 3,
  );
  const items = Object.entries(isRecord(source['items']) ? source['items'] : {}).filter(
    (entry): entry is [string, Rarity] =>
      typeof entry[1] === 'string' && VALID_RARITIES.has(entry[1]),
  );
  return { units: Object.fromEntries(units), items: Object.fromEntries(items) };
}

function sanitizeChallenge(raw: unknown): ChallengeState {
  const source = isRecord(raw) ? raw : {};
  const count = (key: string) => Math.floor(toFiniteNonNegative(source[key], 0));
  return {
    dayKey: typeof source['dayKey'] === 'string' ? source['dayKey'] : '',
    best: count('best'),
    tries: count('tries'),
    won: source['won'] === true,
    bestEver: count('bestEver'),
  };
}

function sanitizeDuels(raw: unknown): DuelRecord[] {
  const duels: DuelRecord[] = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (!isRecord(entry)) continue;
    const { seed, stageId, ruleId } = entry;
    if (typeof seed !== 'number' || !Number.isFinite(seed) || typeof stageId !== 'string' || typeof ruleId !== 'string') continue;
    const count = (key: string) => Math.floor(toFiniteNonNegative(entry[key], 0));
    duels.push({ seed, stageId, ruleId, target: count('target'), best: count('best'), tries: count('tries'), ...(entry['fair'] === true && { fair: true }) });
  }
  return duels;
}

function sanitizeWorkshop(raw: unknown): WorkshopState {
  const source = isRecord(raw) ? raw : {};
  const maps = (Array.isArray(source['maps']) ? source['maps'] : []).flatMap((entry): WorkshopState['maps'] =>
    isRecord(entry) && typeof entry['code'] === 'string'
      ? [{ code: entry['code'], tries: Math.floor(toFiniteNonNegative(entry['tries'], 0)), wins: Math.floor(toFiniteNonNegative(entry['wins'], 0)) }]
      : [],
  );
  return { draft: typeof source['draft'] === 'string' ? source['draft'] : null, maps };
}

const RUN_KINDS: ReadonlySet<unknown> = new Set<RunKind>(['stage', 'tower', 'challenge', 'duel', 'quick', 'workshop']);

function sanitizeHistory(raw: unknown): RunRecord[] {
  const history: RunRecord[] = [];
  for (const entry of Array.isArray(raw) ? raw : []) {
    if (!isRecord(entry) || !RUN_KINDS.has(entry['kind'])) continue;
    const { kind, stageId, commanderId, units } = entry;
    if (typeof stageId !== 'string' || typeof commanderId !== 'string' || !Array.isArray(units)) continue;
    const count = (key: string) => Math.floor(toFiniteNonNegative(entry[key], 0));
    history.push({
      at: count('at'),
      kind: kind as RunKind,
      stageId,
      tier: count('tier'),
      victory: entry['victory'] === true,
      commanderId,
      result: count('result'),
      total: count('total'),
      units: units.filter(
        (unit): unit is { id: string; star: StarLevel } => isRecord(unit) && typeof unit['id'] === 'string' && [1, 2, 3].includes(unit['star'] as number),
      ),
    });
  }
  return history;
}

function sanitizeTally(raw: unknown): SaveState['tally'] {
  const source = isRecord(raw) ? raw : {};
  const counts = (key: string) => sanitizeNumberMap(source[key], {});
  return { runs: counts('runs'), wins: counts('wins'), units: counts('units') };
}

function sanitizeFormation(raw: unknown): Record<string, GridCell> {
  const result: Record<string, GridCell> = {};
  for (const [id, cell] of Object.entries(isRecord(raw) ? raw : {})) {
    if (isRecord(cell) && isValidCell(cell)) result[id] = { col: cell.col, row: cell.row };
  }
  return result;
}

function sanitizeTextMap(raw: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.entries(isRecord(raw) ? raw : {}).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
  );
}

/**
 * Validates and migrates any raw parsed JSON payload into a valid current SaveState.
 */
export function migrateSaveState(raw: unknown, nowTimestamp: number = Date.now()): SaveState {
  const defaults = createDefaultSaveState(nowTimestamp);
  if (!isRecord(raw)) return defaults;

  const rawSettings = isRecord(raw['settings']) ? raw['settings'] : {};
  const rawSeason = isRecord(raw['season']) ? raw['season'] : {};
  const rawDaily = isRecord(raw['daily']) ? raw['daily'] : {};
  const inventory = sanitizeInventory(raw['inventory']);
  const totalRunsCompleted = Math.floor(toFiniteNonNegative(raw['totalRunsCompleted'], 0));
  const tutorialDone = raw['tutorialDone'] === true || totalRunsCompleted > 0;
  const rawCommander = isRecord(raw['commander']) ? raw['commander'] : {};

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    lastActiveTimestamp:
      typeof raw['lastActiveTimestamp'] === 'number' &&
      Number.isFinite(raw['lastActiveTimestamp']) &&
      raw['lastActiveTimestamp'] > 0
        ? raw['lastActiveTimestamp']
        : nowTimestamp,
    highestStageCleared: Math.floor(toFiniteNonNegative(raw['highestStageCleared'], 0)),
    highestTierCleared: Math.floor(toFiniteNonNegative(raw['highestTierCleared'], 0)),
    towerBest: Math.floor(toFiniteNonNegative(raw['towerBest'], 0)),
    commanderId: typeof raw['commanderId'] === 'string' ? raw['commanderId'] : defaults.commanderId,
    challenge: sanitizeChallenge(raw['challenge']),
    stats: sanitizeNumberMap(raw['stats'], {}),
    achievements: sanitizeStrings(raw['achievements']),
    secretsBeaten: sanitizeStrings(raw['secretsBeaten']),
    season: {
      key: typeof rawSeason['key'] === 'string' ? rawSeason['key'] : '',
      progress: sanitizeNumberMap(rawSeason['progress'], {}),
      claimed: sanitizeStrings(rawSeason['claimed']),
    },
    seasonOutfits: sanitizeStrings(raw['seasonOutfits']),
    history: sanitizeHistory(raw['history']),
    tally: sanitizeTally(raw['tally']),
    duels: sanitizeDuels(raw['duels']),
    workshop: sanitizeWorkshop(raw['workshop']),
    bonds: sanitizeNumberMap(raw['bonds'], {}),
    duosFound: sanitizeStrings(raw['duosFound']),
    tales: sanitizeTales(raw['tales']),
    puzzle: sanitizePuzzle(raw['puzzle']),
    forge: sanitizeForge(raw['forge']),
    cup: sanitizeCup(raw['cup']),
    cups: sanitizeCups(raw['cups']),
    nemesis: sanitizeNemesis(raw['nemesis']),
    avenged: Math.floor(toFiniteNonNegative(raw['avenged'], 0)),
    asked: sanitizeAsked(raw['asked']),
    coop: sanitizeCoop(raw['coop']),
    reactionsFound: sanitizeStrings(raw['reactionsFound']),
    outfits: sanitizeTextMap(raw['outfits']),
    losses: sanitizeNumberMap(raw['losses'], {}, 1),
    commander: {
      level: Math.max(1, Math.floor(toFiniteNonNegative(rawCommander['level'], 1))),
      exp: Math.floor(toFiniteNonNegative(rawCommander['exp'], 0)),
      gold: Math.floor(toFiniteNonNegative(rawCommander['gold'], 0)),
      skillLevels: sanitizeNumberMap(rawCommander['skillLevels'], defaults.commander.skillLevels, 1),
      talentRanks: sanitizeNumberMap(rawCommander['talentRanks'], {}, 0),
      talentPoints: Math.floor(toFiniteNonNegative(rawCommander['talentPoints'], 0)),
    },
    inventory,
    totalRunsCompleted,
    regions: sanitizeRegions(raw),
    regionsSeen: raw['regionsSeen'] === true || sanitizeRegions(raw).at !== null || Object.keys(sanitizeRegions(raw).wins).length > 0,
    companions: sanitizeCompanions(raw['companions']),
    settings: {
      epic: rawSettings['epic'] !== false,
      rpg: rawSettings['rpg'] !== false,
      sound: rawSettings['sound'] !== false,
      voices: rawSettings['voices'] !== false,
      // Whoever had muted the game before there was music keeps their quiet.
      music: (rawSettings['music'] ?? rawSettings['sound']) !== false,
      shake: rawSettings['shake'] !== false,
      sharp: rawSettings['sharp'] !== false,
      fast: rawSettings['fast'] === true,
      large: rawSettings['large'] === true,
      clear: rawSettings['clear'] === true,
      calm: rawSettings['calm'] === true,
      lefty: rawSettings['lefty'] === true,
      numbers: rawSettings['numbers'] === true,
      saver: rawSettings['saver'] === true,
      count: rawSettings['count'] !== false,
      clips: rawSettings['clips'] !== false,
      // One switch used to be for both.
      buzz: (rawSettings['buzz'] ?? rawSettings['shake']) !== false,
      remind: rawSettings['remind'] === true,
    },
    daily: {
      dayKey: typeof rawDaily['dayKey'] === 'string' ? rawDaily['dayKey'] : '',
      progress: sanitizeNumberMap(rawDaily['progress'], {}),
      claimed: sanitizeStrings(rawDaily['claimed']),
    },
    collection: recordItems(sanitizeCollection(raw['collection']), inventory),
    formation: sanitizeFormation(raw['formation']),
    tutorialDone,
    tutorialSeen: sanitizeStrings(raw['tutorialSeen']).flatMap((id) => TUTORIAL_SIGNALS.filter((signal) => signal === id)),
    fightsWon:
      raw['fightsWon'] === undefined && (tutorialDone || toFiniteNonNegative(raw['highestStageCleared'], 0) > 0)
        ? VETERAN_FIGHTS
        : Math.floor(toFiniteNonNegative(raw['fightsWon'], 0)),
    featuresSeen: splitFeatures(sanitizeStrings(raw['featuresSeen'])),
    paths: sanitizeTextMap(raw['paths']),
    pathPoints: sanitizeNumberMap(raw['pathPoints'], {}),
    foes: sanitizeNumberMap(raw['foes'], {}),
    village: sanitizeNumberMap(raw['village'], {}),
    pet: sanitizePet(raw['pet']),
    hunt: sanitizeHunt(raw['hunt']),
    villain: sanitizeVillain(raw['villain']),
    pack: sanitizePack(raw['pack']),
    luck: sanitizeLuck(raw['luck']),
    market: sanitizeMarket(raw['market']),
    ladder: { paidWeek: isRecord(raw['ladder']) && typeof raw['ladder']['paidWeek'] === 'string' ? raw['ladder']['paidWeek'] : '' },
    storySeen:
      raw['storySeen'] === undefined
        ? knownScenes(Math.floor(toFiniteNonNegative(raw['highestStageCleared'], 0)))
        : sanitizeStrings(raw['storySeen']),
    armies: sanitizeStrings(raw['armies']),
    plans: sanitizeStrings(raw['plans']),
    planCode: typeof raw['planCode'] === 'string' ? raw['planCode'] : null,
    matches: sanitizeMatches(raw['matches']),
    journey: sanitizeJourney(raw['journey']),
  };
}

function sanitizePet(raw: unknown): PetState {
  const { chosen, love, pattedOn } = isRecord(raw) ? raw : {};
  return {
    chosen: typeof chosen === 'string' ? chosen : null,
    love: sanitizeNumberMap(love, {}),
    pattedOn: typeof pattedOn === 'string' ? pattedOn : '',
  };
}

export function getDefaultBrowserStorage(): StorageLike | null {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
      return null;
    }
    const candidate = globalThis.localStorage;
    return candidate ?? null;
  } catch {
    return null;
  }
}

export class LocalStorageSaveAdapter implements SaveAdapter {
  private readonly storageKey: string;
  private readonly storage: StorageLike | null;
  private readonly now: () => number;

  constructor(
    storageKey: string = DEFAULT_SAVE_STORAGE_KEY,
    storage: StorageLike | null = getDefaultBrowserStorage(),
    now: () => number = () => Date.now(),
  ) {
    this.storageKey = storageKey;
    this.storage = storage;
    this.now = now;
  }

  load(): SaveState {
    if (!this.storage) {
      return createDefaultSaveState(this.now());
    }

    try {
      const serialized = this.storage.getItem(this.storageKey);
      if (!serialized) {
        return createDefaultSaveState(this.now());
      }
      const parsed: unknown = JSON.parse(serialized);
      return migrateSaveState(parsed, this.now());
    } catch {
      return createDefaultSaveState(this.now());
    }
  }

  save(state: SaveState): void {
    if (!this.storage) return;
    try {
      const normalized: SaveState = {
        ...state,
        schemaVersion: SAVE_SCHEMA_VERSION,
      };
      this.storage.setItem(this.storageKey, JSON.stringify(normalized));
    } catch {
      // Ignore quota / private-mode storage write failures in MVP.
    }
  }

  clear(): void {
    if (!this.storage) return;
    try {
      this.storage.removeItem(this.storageKey);
    } catch {
      // Ignore storage clear failures.
    }
  }
}

export class MemorySaveAdapter implements SaveAdapter {
  private snapshot: SaveState | null = null;
  private readonly now: () => number;

  constructor(initialState?: SaveState, now: () => number = () => Date.now()) {
    this.now = now;
    this.snapshot = initialState ? structuredClone(initialState) : null;
  }

  load(): SaveState {
    if (!this.snapshot) {
      return createDefaultSaveState(this.now());
    }
    return structuredClone(this.snapshot);
  }

  save(state: SaveState): void {
    this.snapshot = structuredClone({
      ...state,
      schemaVersion: SAVE_SCHEMA_VERSION,
    });
  }

  clear(): void {
    this.snapshot = null;
  }
}
