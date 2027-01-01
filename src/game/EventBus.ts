import type { CoopMate, CoopPulse } from '../core/coop';
import type { CampfireChoice, DrawnGrade, ForgeRun, Wager, CoopRun, FelledBy, PickOffer, RouteStop,
  BeatVerdict,
  LuckState,
  Duel,
  SquadMatch,
  HuntPlace,
  HuntRun,
  Moment,
  VillainMoveKind,
  VillainRun,
  JourneyCarry,
  JourneyPlace,
  DailyChallenge,
  FightReport,
  FightReplay,
  DraftOption,
  GridCell,
  ItemInstance,
  MergeEvent,
  QuestMetric,
  RunSnapshot,
  RegionTalk,
  UnitInstance,
  RunState,
  SaveState,
  ScoutReport,
  StatSheet,
  ShakeStrength,
  SynergyStatus,
} from '../core/types';
import type { PerfReport } from '../core/perf';
import type { SoundId } from '../data';

export interface GameEvents {
  /** Asks for half a minute of measuring, which ends in `perf:done`. */
  'perf:start': undefined;
  'perf:progress': { secondsLeft: number };
  'perf:done': { report: PerfReport; device: string };
  /** `seed` rebuilds the same map layout, which helps when chasing a bug report. */
  /** Null where there is no sky. */
  /** `sec` until the water turns; 0 while something holds it. Null where there is no sea. */
  'lava:changed': { lava: { sec: number; meters: number; isNear: boolean } | null };
  'tide:changed': { tide: { isHigh: boolean; sec: number } | null };
  'weather:changed': { weatherId: string | null };
  'game:ready': { stageId: string; tier: number; seed: number; isCampaign: boolean };
  'run:stateChanged': { runState: RunState; synergies: SynergyStatus[] };
  /** The run as it stands between fights; null once it is over. */
  'run:checkpoint': { snapshot: RunSnapshot | null };
  'combat:started': { campId: string; isBoss: boolean; bossId?: string };
  /** `fallen` and `squadSize` count the squad, not the helpers it called. */
  'combat:ended': { campId: string; victory: boolean; isBoss: boolean; fallen: number; squadSize: number; standing?: string[] };
  'shop:buyRequested': { slotIndex: number };
  'shop:rerollRequested': undefined;
  'shop:lockToggled': { slotIndex: number };
  'shop:pinToggled': { unitId: string };
  'shop:toggleDeployRequested': { unitId: string };
  'shop:sellRequested': { unitId: string };
  'formation:moveRequested': { unitId: string; cell: GridCell };
  /** The player arranged the squad; one cell per kind of unit. */
  /** An item was rolled. */
  'loot:luck': { luck: LuckState };
  /** The player tapped the merchant's wagon. */
  'shop:visited': Record<string, never>;
  'feast:eaten': { feastId: string };
  'formation:changed': { formation: Record<string, GridCell> };
  'gear:equipRequested': { unitId: string; gearId: string };
  'gear:unequipRequested': { unitId: string; gearId: string };
  'shop:merged': { event: MergeEvent };
  'draft:opened': { options: DraftOption[] };
  'draft:selected': { option: DraftOption };
  'draft:closed': undefined;
  /** Closed by `draft:closed`, like the level-up cards. */
  'relic:opened': { options: string[] };
  'relic:selected': { relicId: string };
  /** A hero for free. Closed by `draft:closed` too; no `unitId` takes the gold instead. */
  'pick:opened': { offers: PickOffer[] };
  'pick:selected': { unitId: string | null };
  'shop:tradeRequested': { unitId: string };
  /** A unit reached 3 stars and has two ways to go. */
  'fusion:requested': { keepId: string; giveId: string };
  'evolution:opened': { unit: UnitInstance };
  'evolution:selected': { unitId: string; wayId: string };
  'villain:castRequested': { kind: VillainMoveKind };
  /** What the player needs to see while being the boss. */
  'ask:answered': { answer: string };
  'coop:pulse': CoopPulse;
  'coop:heard': { mate: CoopMate };
  'villain:status': { moves: Array<{ kind: VillainMoveKind; leftSec: number; totalSec: number }>; squadAlive: number; squadTotal: number; commanderPct: number };
  /** `drawn` tells how well it was drawn, when it was. */
  'skill:castRequested': { skillId: string; drawn?: DrawnGrade['id'] };
  'draw:toggled': { isOpen: boolean };
  'skill:cooldownUpdated': { skillId: string; remainingSec: number; totalSec: number };
  'loot:pickedUp': { gold: number; exp: number; item?: ItemInstance };
  'save:updated': { saveState: SaveState };
  /** Asks the store to re-emit the current save, e.g. when a scene starts. */
  'meta:syncRequested': undefined;
  'sfx:play': { id: SoundId; side?: number };
  'fx:shake': { strength: ShakeStrength };
  'game:pauseChanged': { paused: boolean };
  'event:opened': { eventId: string };
  'campfire:chosen': { choice: CampfireChoice };
  'event:choiceSelected': { choiceId: string };
  'event:closed': undefined;
  'scout:requested': undefined;
  /** Without an id it shows the Commander. */
  'stats:requested': { unitId?: string };
  'stats:opened': { sheet: StatSheet };
  'wager:requested': Omit<Wager, 'stake'>;
  /** How a bet on speed or health stands, about once a second. */
  'wager:updated': { left: number } | null;
  'scout:opened': { report: ScoutReport };
  /** Something a daily quest may count. */
  /** `verdict` is left out when the song just died away. */
  'song:changed': { combo: number; verdict?: BeatVerdict };
  'foe:defeated': { archetypeId: string };
  'nemesis:slain': undefined;
  'quest:progress': { metric: QuestMetric };
  /** The camera is showing a boss (its name), or is done (null). */
  'cinematic:bossIntro': { bossName: string | null; bossId?: string };
  /** The player walks into the village, or out of it. */
  'village:visited': { open: boolean };
  'cinematic:skip': undefined;
  /** What everyone did in the fight that just ended. */
  /** `replay` is there after a lost fight. */
  'combat:report': { report: FightReport; replay?: FightReplay };
  /** Where a siege stands. `restSec` is null while a wave is being fought. */
  'siege:status': { wave: number; waves: number; restSec: number | null; gatePct: number };
  'siege:callWave': undefined;
  'siege:repair': undefined;
  'tower:enterFloor': { hard?: boolean };
  'tower:floorCleared': { floor: number };
  'secret:beaten': { stageId: string };
  /** Puts the squad where a plan wants it. */
  'formation:arrange': { code: string };
  'moment:seen': Moment;
  /** The best clip of the run so far. */
  'clip:ready': { blob: Blob; text: string };
  'duo:cast': { duoId: string };
  'reaction:made': { id: string };
  'stage:completed': { stageId: string; tier: number; goldEarned: number; expEarned: number };
  'exploration:telemetry': {
    commanderX: number;
    commanderY: number;
    commanderHp: number;
    commanderMaxHp: number;
    fogExploredPct: number;
    nearbyCampId: string | null;
    nearbyIsBoss: boolean;
    clearedChests: number;
    totalChests: number;
    totalCamps: number;
  };
  'world:chestOpened': { chestId: string; gold: number; exp: number; item?: ItemInstance };
  'world:shrineUsed': { shrineId: string; healAmount: number };
  /** Somebody in the valley speaks; null when the talk is over. */
  /** Somebody joined for good. */
  'companion:joined': { id: string };
  /** Companions who fought along learned something. */
  'companion:learned': { exp: number };
  'region:talk': { talk: RegionTalk | null };
  /** `choiceId` is null when the player only leaves. */
  'region:answered': { choiceId: string | null };
  'world:toast': { text: string; tone: 'info' | 'loot' | 'heal' | 'warning' };
  'game:resetStage': { stageId: string; tier: number; challenge?: DailyChallenge; match?: SquadMatch; journey?: JourneyPlace; hunt?: HuntRun; coop?: CoopRun; villain?: VillainRun; forge?: ForgeRun; quick?: boolean; workshop?: string; route?: RouteStop[]; resume?: RunSnapshot | null };
  'combat:status': {
    active: boolean;
    campId: string | null;
    isBoss: boolean;
    enemiesAlive: number;
    enemiesTotal: number;
    bossHp?: number;
    bossMaxHp?: number;
    /** Time left in a fight that has a limit. */
    secondsLeft?: number;
  };
  'skill:buffUpdated': {
    hasteRemainingSec: number;
    hastePct: number;
    vortexRemainingSec: number;
  };
  /** The boss has just fallen: what must not be lost if the game is closed during the cheer. */
  'run:won': GameEvents['run:ended'];
  'run:ended': {
    victory: boolean;
    stageId: string;
    tier: number;
    gold: number;
    commanderExp: number;
    campsCleared: number;
    totalCamps: number;
    gateLost?: boolean;
    /** The foe that struck the last blow, if it can come back for more. */
    felledBy?: FelledBy;
    quick?: boolean;
    /** The valley is free. */
    /** The region that was freed, and the squad that goes on from it. */
    region?: { id: string; carry: JourneyCarry };
    /** The code of a map somebody made. */
    workshop?: string;
    /** `dayKey` is empty for a duel; `duel` lets friends play the same. */
    challenge?: { dayKey: string; score: number; isRecord?: boolean; duel?: Duel };
    match?: SquadMatch;
    /** The game adds what the damage earned. */
    coop?: { damage: number };
    hunt?: HuntPlace & { damage: number; marks?: number; items?: ItemInstance[] };
    villain?: VillainRun & { gems?: number };
    /** The time it took; the game adds what that earned. */
    forge?: ForgeRun & { seconds: number; gems?: number; best?: number };
    /** `carry` is what goes on to the next place; null after a defeat. */
    journey?: JourneyPlace & { carry: JourneyCarry | null };
  };
}

export type GameEventKey = keyof GameEvents;
export type GameEventListener<K extends GameEventKey> = (payload: GameEvents[K]) => void;

export class TypedEventBus<Events extends object> {
  private readonly listeners = new Map<keyof Events, Set<(payload: unknown) => void>>();

  on<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): () => void {
    const existing = this.listeners.get(event) ?? new Set<(payload: unknown) => void>();
    const wrapped = listener as (payload: unknown) => void;
    existing.add(wrapped);
    this.listeners.set(event, existing);

    return () => {
      this.off(event, listener);
    };
  }

  once<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): () => void {
    const unsubscribe = this.on(event, (payload) => {
      unsubscribe();
      listener(payload);
    });
    return unsubscribe;
  }

  off<K extends keyof Events>(event: K, listener: (payload: Events[K]) => void): void {
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    bucket.delete(listener as (payload: unknown) => void);
    if (bucket.size === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends keyof Events>(
    ...args: undefined extends Events[K]
      ? [event: K, payload?: Events[K]]
      : [event: K, payload: Events[K]]
  ): void {
    const [event, payload] = args;
    const bucket = this.listeners.get(event);
    if (!bucket) return;
    for (const listener of [...bucket]) {
      listener(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export const EventBus = new TypedEventBus<GameEvents>();
