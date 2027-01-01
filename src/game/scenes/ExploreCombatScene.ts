import Phaser from 'phaser';
import { computeGridSlotPosition, computeMitigatedDamage } from '../../core/combat';
import { computeCommanderEffectiveStats, GENTLE_EFFECTS, computeCommanderSkillPower } from '../../core/commander';
import {
  COMMANDER_TARGET_ID,
  createUniqueIdGenerator,
  getEquipmentModifiers,
} from '../../core/equipment';
import {
  addRunExp,
  aggregateTalentModifiers,
  applyDraftOption,
  generateDraftOptions,
} from '../../core/progression';
import { arrangeFormation, placeUnit } from '../../core/formation';
import { resolveModifiers, resolveStacks } from '../../core/resolve';
import { meetTame, tamedUnit } from '../../core/tame';
import { isNemesisFoe, nemesisCamp, nemesisGems, nemesisStat } from '../../core/nemesis';
import { rollMutation } from '../../core/mutation';
import { createSeededRng } from '../../core/rng';
import { createDefaultSaveState } from '../../core/saveManager';
import {
  autoDeployUpToLimit,
  buyShopUnit,
  createInitialShop,
  recruitUnit,
  rerollShop,
  togglePinned,
  toggleSlotLock,
  sellUnit,
  toggleUnitDeployment,
} from '../../core/shop';
import {
  allowedUnits,
  challengeFor,
  challengeRule,
  challengeScore,
  challengeStage,
  starterUnits,
} from '../../core/challenge';
import { firstRoster, firstStage, isNewcomer, nudge } from '../../core/firstRun';
import { outfitOf } from '../../core/outfits';
import { commanderOf } from '../../core/commanders';
import { openSteps } from '../../core/paths';
import { twistSkill, twistsFor } from '../../core/skillTwists';
import { guardStat } from '../../core/ladder';
import { placeCurrents } from '../../core/nature';
import { CoopSystem } from '../systems/CoopSystem';
import { openedSkill } from '../../core/tales';
import { offeredEvents } from '../../core/worldEvents';
import { acceptQuest, arriveInRegion, closedWalls, finishQuest, isCarriedFree, joinedIn, newRegion, questStatus, regionPay, takeFind } from '../../core/region';
import { companionAura, companionFighter } from '../../core/companions';
import { isSquadKnown } from '../../core/runSave';
import { CompanionSystem } from '../systems/CompanionSystem';
import { RegionSystem } from '../systems/RegionSystem';
import { rollPick, savingsOf, streakAfter, streakGold, tradeUnit } from '../../core/economy';
import { answerTo, campsToAnswer, habitsOf, heatAfter, heatStat, waryAfter, waryMost, withAnswer } from '../../core/answers';
import { dodgeStep, villainArchetype, villainMoves } from '../../core/villain';
import { forgedArchetype } from '../../core/forge';
import { huntArchetype, huntFor, huntOf } from '../../core/hunt';
import { homeOf } from '../../core/village';
import { placeTactics } from '../../core/tactics';
import { NO_RUN_EFFECTS, collectRunEffects } from '../../core/runEffects';
import { slowFor } from '../../core/orders';
import { giveTempers } from '../../core/temper';
import { campfireAt, campfireModifiers, sitDown } from '../../core/campfire';
import { fuse, fusionMates, fusionModifiers } from '../../core/fusion';
import { chooseEvolution, evolutionOf, nextToEvolve, unitColor, unitEffects, unitModifiers } from '../../core/evolution';
import { equipGear, reclaimLostGear, rollFragment, unequipGear, addEffects, NO_GEAR_EFFECTS } from '../../core/gear';
import { takeFeast } from '../../core/market';
import { placeGround } from '../../core/ground';
import { DiegeticSystem } from '../systems/DiegeticSystem';
import { GroundSystem } from '../systems/GroundSystem';
import { RunnerSystem } from '../systems/RunnerSystem';
import { brokenOf } from '../../core/bossParts';
import { bonusPartSlots, chestUpgrades, comesRunner } from '../../core/surprises';
import { LandmarkSystem, type Place } from '../systems/LandmarkSystem';
import { ancientEffects, rollLoot } from '../../core/loot';
import { interestOf } from '../../core/ruleBreakers';
import { islandAt, secretIsland } from '../../core/islands';
import { elementMult, pctMult, rollWeather } from '../../core/weather';
import { TameSystem } from '../systems/TameSystem';
import { PetSystem } from '../systems/PetSystem';
import { petTalent } from '../../core/pets';
import { LavaSystem } from '../systems/LavaSystem';
import { TideSystem } from '../systems/TideSystem';
import { keepAbove, lavaCeiling, riseLava, startLava } from '../../core/volcano';
import { fightRoom, flatAt, isDeep, keepWithin, moveTide, shoreNear, tideAhead, tideTarget } from '../../core/tide';
import { gustAt } from '../../core/wind';
import { SkySystem } from '../systems/SkySystem';
import { foeDamagePct } from '../../core/bestiary';
import { HitStop, materialOf } from '../../core/impact';
import { rememberFallen } from '../../core/risen';
import { NO_RELIC_RULES, applyRelicStats, collectRelicRules, damageTakenMult, rollRelicOptions } from '../../core/relics';
import { offerWagers, settleWager, stakeFor, wagerPrize } from '../../core/wager';
import { foesIn, laterWaves } from '../../core/waves';
import { commanderModifiers } from '../../core/statSheet';
import { countSpawns, fightPower, rateFight } from '../../core/scout';
import { advanceSecret, secretSpot } from '../../core/secrets';
import { bondModifiers, lookOf } from '../../core/bonds';
import { advanceSong, songBonus, startSong, tickSong } from '../../core/rhythm';
import { getDayKey } from '../../core/quests';
import { activeSeason, dressScenery } from '../../core/seasons';
import { beatClock } from '../beat';
import { freeCells, pickReflected } from '../../core/mirror';
import { decodeArmy, foeArchetype, rosterOf } from '../../core/army';
import { carriedRun, continueRun, journeyFor, journeyOf, journeyRule } from '../../core/journey';
import { isFeatureOpen } from '../../core/features';
import { startSiege, waveGroups } from '../../core/siege';
import { campStrength, generateRunStage } from '../../core/stageGen';
import {
  calculateSynergies,
  computeUnitEffectiveStats,
  mergeStatModifiers,
} from '../../core/synergy';
import { campTierMult, getTierModifiers } from '../../core/tiers';
import { arrangeByPlan } from '../../core/plans';
import { quickStage } from '../../core/quickRun';
import { decodeMap, mapSeed, mapStage } from '../../core/workshop';
import { buildTowerFloor, prizeGold, rollDoor, slotsAfterFloor, towerFloorReward } from '../../core/tower';
import { worldText } from '../worldText';
import type {
  RouteStop,
  CoopRun,
  EquipmentSlot,
  MergeEvent,
  MutationDefinition,
  MutationRoll,
  WeatherDefinition,
  Duel,
  SquadMatch,
  HuntRun,
  VillainMove,
  VillainMoveKind,
  VillainRun,
  ForgeRun,
  JourneyCarry,
  JourneyPlace,
  ActiveSkillDefinition,
  CommanderSkillEffect,
  EnemyArchetype,
  PathStep,
  BeatVerdict,
  CampDefinition,
  CampEnemySpawn,
  FightReportRow,
  RunBeat,
  HabitId,
  ChallengeRule,
  ChestDefinition,
  CommanderDefinition,
  CommanderEffectiveStats,
  DailyChallenge,
  DraftOption,
  GridCell,
  ItemInstance,
  Rarity,
  RelicRules,
  RunEffects,
  RunSnapshot,
  RegionConfig,
  RegionProgress,
  RegionQuest,
  RegionTalk,
  RunState,
  ShopState,
  SaveState,
  ShakeStrength,
  ShrineDefinition,
  SiegeConfig,
  StageDefinition,
  StarLevel,
  StatModifier,
  SynergyStatus,
  TerrainPatch,
  TierModifiers,
  TowerFloor,
  TowerPrize,
  TowerProgress,
  UnitDefinition,
  UnitEffectiveStats,
  WavesConfig,
  AnswerConfig,
  UnitInstance,
  SecretMetric,
  CampfireChoice,
  DrawnGrade,
  WorldEventChoice,
  WorldEventDefinition,
  WorldEventPoint,
  WorldEventReward,
} from '../../core/types';
import { arriveFollowUps, canAffordChoice, resolveEventChoice } from '../../core/worldEvents';
import {
  PET_CONFIG,
  WAGER_CONFIG,
  UNION_CONFIG,
  CUP_CONFIG,
  CHALLENGE_CONFIG,
  COMMANDERS,
  COMMANDER_BASE_STATS,
  COMMANDER_SOURCES,
  ENEMY_MAP,
  SCOUTING_CONFIG,
  FEEL_CONFIG,
  IMPACT_CONFIG,
  SCENERY_CONFIG,
  VFX_CONFIG,
  ENHANCE_CONFIG,
  ITEM_RARITIES,
  EVOLUTIONS,
  GEAR_CONFIG,
  GEAR_MAP,
  RELICS,
  RELIC_CONFIG,
  COMPANION_CONFIG,
  REGION_MAP,
  RUN_CONTENT,
  BOND_CONFIG,
  FEATURES,
  QUICK_CONFIG,
  FIRST_RUN_CONFIG,
  NEWCOMER_CONFIG,
  STAGES,
  WORKSHOP_CONFIG,
  COMFORT_CONFIG,
  RELIC_MAP,
  ITEM_TEMPLATE_MAP,
  LOOT_CONFIG,
  LOOT_RULES,
  SURPRISE_CONFIG,
  GROUND_CONFIG,
  MARKET_CONFIG,
  PASSIVE_TALENTS,
  OUTFITS,
  PROGRESSION_CONFIG,
  RUN_VARIATION_CONFIG,
  SHOP_CONFIG,
  SKILL_MAP,
  STAGE_MAP,
  STAR_SCALING,
  TERRAIN_CONFIG,
  TOWER_CONFIG,
  TOWER_STAGE,
  ARENA_STAGE,
  JOURNEY_CONFIG,
  ARMY_CONFIG,
  LADDER_CONFIG,
  BESTIARY_CONFIG,
  PATH_CONFIG,
  TACTICS_CONFIG,
  MIRROR_CONFIG,
  RHYTHM_CONFIG,
  SEASON_CONFIG,
  MUTATION_CONFIG,
  WEATHER_CONFIG,
  MUTATION_MAP,
  ANSWER_CONFIG,
  WAVES_CONFIG,
  ECONOMY_CONFIG,
  ROUTE_CONFIG,
  COOP_CONFIG,
  NEMESIS_CONFIG,
  TAME_CONFIG,
  nemesisName,
  TALE_CONFIG,
  HUNT_CONFIG,
  NATURE_CONFIG,
  VILLAIN_CONFIG,
  FORGE_CONFIG,
  PUZZLE_CONFIG,
  DUO_CONFIG,
  CAMPFIRE_CONFIG,
  GESTURE_CONFIG,
  TEMPER_CONFIG,
  ORDERS_CONFIG,
  HUNT_STAGE,
  VILLAGE_CONFIG,
  ARMY_LISTS,
  SYNERGIES,
  TIER_CONFIG,
  UNIT_MAP,
  UNITS,
  WORLD_EVENT_MAP,
  WORLD_EVENTS,
  t,
} from '../../data';
import { setFrameInterval } from '../framePace';
import { giveUpEffects, look, setLook } from '../look';
import { EventBus, type GameEvents } from '../EventBus';
import { say, setListener, sfx } from '../sfx';
import { GAME_HEIGHT, GAME_WIDTH, applyRenderScale, getRenderScale, giveUpSharpness } from '../renderScale';
import { FrameGuard, frameIntervalMs } from '../../core/display';
import { splitStep } from '../../core/pace';
import { frameFight } from '../../core/fightView';
import { bossHold, stayOutside } from '../../core/bossHold';
import { RIG_TICK } from '../entities/CharacterRig';
import { TerrainSystem } from '../systems/TerrainSystem';
import { TacticSystem } from '../systems/TacticSystem';
import { WeatherSystem } from '../systems/WeatherSystem';
import { WorldScenery } from '../systems/WorldScenery';
import { AutoUnit } from '../entities/AutoUnit';
import { dressCharacter, stageArtReady } from '../textures/artTextures';
import { Commander } from '../entities/Commander';
import { Enemy, type EnemyScaling } from '../entities/Enemy';
import { LootDrop } from '../entities/LootDrop';
import { CommanderSpells } from '../systems/CommanderSpells';
import { awakeModifiers, isAwake as hasWoken } from '../../core/awakening';
import { VfxSystem, hexColor } from '../systems/VfxSystem';
import { AoETelegraphSystem } from '../systems/AoETelegraphSystem';
import { AutoChessCombatSystem, type SiegeFight } from '../systems/AutoChessCombatSystem';
import { SiegeDirector } from '../systems/SiegeDirector';
import { FogOfWarSystem } from '../systems/FogOfWarSystem';
import { OrderSystem } from '../systems/OrderSystem';
import { NatureSystem } from '../systems/NatureSystem';
import { VirtualJoystick } from '../systems/VirtualJoystick';

/** How far up the road a wave of a siege appears, and the space between two of its enemies. */
const MARCH_FROM = 330;
const MARCH_GAP = 62;
const SIEGE_LIGHT_RADIUS = 420;

/** Goes up when the same seed gives another map. */
const LAYOUT_VERSION = 2;

interface CampRuntime {
  def: CampDefinition;
  name: string;
  ring: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  enemies: Enemy[];
  cleared: boolean;
  inAggro: boolean;
}

/** A fight on the way, with whatever winning it brings. */
interface ExtraFight {
  id: string;
  x: number;
  y: number;
  enemies: Enemy[];
  won: () => void;
}

interface ChestRuntime {
  def: ChestDefinition;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Arc;
  opened: boolean;
  locked: boolean;
  lockedWarnCooldown: number;
}

interface ShrineRuntime {
  def: ShrineDefinition;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  cooldownGraphics: Phaser.GameObjects.Graphics;
  remainingCooldown: number;
  warnCooldown: number;
}

interface BossRuntime {
  id: string;
  enemy: Enemy;
  dangerRing: Phaser.GameObjects.Arc;
  x: number;
  y: number;
  aggroRadius: number;
  name: string;
  defeated: boolean;
  inZone: boolean;
}

interface EventRuntime {
  point: WorldEventPoint;
  def: WorldEventDefinition;
  ring: Phaser.GameObjects.Arc;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  resolved: boolean;
  /** Set after walking away, so the event opens again only on a new visit. */
  waitForExit: boolean;
}

interface BurnZone {
  x: number;
  y: number;
  radius: number;
  damagePerSec: number;
  remainingSec: number;
  tickAccum: number;
  ground: Phaser.GameObjects.Arc;
}

interface SceneInitData {
  stageId?: string;
  tier?: number;
  challenge?: DailyChallenge & Partial<Duel>;
  match?: SquadMatch;
  journey?: JourneyPlace;
  hunt?: HuntRun;
  coop?: CoopRun;
  villain?: VillainRun;
  forge?: ForgeRun;
  quick?: boolean;
  workshop?: string;
  route?: RouteStop[];
  resume?: RunSnapshot | null;
}

/** Where the cliffs of a region stand, so no tree grows through them. */
const cliffSpots = ({ walls }: RegionConfig): Array<{ x: number; y: number; radius: number }> =>
  walls.flatMap(({ x, y, w, h }) => Array.from({ length: Math.ceil(Math.max(w, h) / 90) + 1 }, (_, i) => ({ x: w > h ? Math.min(x + w, x + i * 90) : x + w / 2, y: w > h ? y + h / 2 : Math.min(y + h, y + i * 90), radius: 88 })));

type Tail<T extends unknown[]> = T extends [unknown, unknown, unknown, unknown, ...infer Rest] ? Rest : never;

/** Below this the sharp picture is dropped, once per visit. */
const MIN_SHARP_FPS = 38;
/** Below this, without the sharp picture, part of the effects goes too. */
const MIN_EFFECTS_FPS = 34;
/** Keeps the Commander clear of the buttons at the bottom. */
const CAMERA_OFFSET_Y = -35;
/** Lets the camera go past the map, so the HUD does not hide what stands at its edges. */
const HUD_ROOM = { top: 130, bottom: 170 };
/** Fights are lit this far around the middle of the arena. */
const ARENA_LIGHT_RADIUS = 240;
/** How far from the Commander a hidden boss shows up. */
const SECRET_DISTANCE = 250;
/** How fast the water carries people back into a fight. */
const TIDE_PUSH_PX_PER_SEC = 320;
const LAVA_PUSH_PX_PER_SEC = 320;
/** People stand this far above the edge. */
const LAVA_FEET = 20;
/** What lies this close to the edge is already lost. */
const LAVA_TAKES_FROM = 60;
const LAVA_PX_PER_METER = 12;
const SECRET_COLOR = 0xa855f7;
/** Height of a boss above its middle, as a multiple of its radius. */
const BOSS_HEADROOM = 1.7;
/** Where each grid cell walks around the Commander, who takes the middle. */
const MARCH_COLS = { ahead: [-72, -24, 24, 72], beside: [-96, -48, 48, 96] };
const MARCH_ROWS = [-52, 0, 48];
const DEFEAT_FINALE_SEC = 0.9;
const CHEER_SEC = 1.1;
/** The run is saved this often while nobody fights, and at once after a change. */
const CHECKPOINT_SEC = 3;

/** The last moments of a run, before the result is shown. */
interface Finale {
  slowSec: number;
  cheerSec: number;
  summary: GameEvents['run:ended'];
}

/** How many of the last fallen the shadow Commander can call back. */
const FALLEN_KEPT = 6;
/** Keeps the dice for kegs and towers apart from those for the map, so old seeds give the same map. */
const TACTICS_SALT = 0x7ac71c5;
const MUTATION_SALT = 0x3d1f;
const NEMESIS_SALT = 0x4e3e;
const WEATHER_SALT = 0x5ea7;
const VISION_TILES = 4.8;

/** Echoes of a skill look for another enemy this far away. */
const ECHO_REACH = 520;

const NEEDS_FIGHT: ReadonlySet<CommanderSkillEffect> = new Set(['summon', 'raise_fallen', 'blood_pact']);

export class ExploreCombatScene extends Phaser.Scene {
  private stage!: StageDefinition;
  private eventPoints: WorldEventPoint[] = [];
  private terrainPatches: readonly TerrainPatch[] = [];
  private terrain!: TerrainSystem;
  private pet: PetSystem | null = null;
  private tide: TideSystem | null = null;
  /** 0 when the water is out, 1 when it is in. */
  private tideLevel = 0;
  private lava: LavaSystem | null = null;
  private lavaEdge = { y: 0, sec: 0 };
  private lavaTold = '';
  private isMountainAwake = false;
  private tideRising = false;
  /** The last countdown told to the HUD. */
  private tideSec = -1;
  private lavaTickIn = 0;
  private lavaWarnedAt = -Infinity;
  private eliteCampId: string | null = null;
  private mutated: MutationRoll | null = null;
  /** Where the foe that beat the player before waits for more. */
  private nemesisCampId: string | null = null;
  private weather: WeatherDefinition = WEATHER_CONFIG.kinds[0]!;
  private weatherView: WeatherSystem | null = null;
  private challenge: (DailyChallenge & Partial<Duel>) | null = null;
  /** Set in a run on a small map. */
  private quick = false;
  /** The first run of a new player. It counts as a quick one too. */
  private first = false;
  /** The code of a map somebody made. */
  private workshop: string | null = null;
  /** Set while on the journey of the week. */
  private journey: JourneyPlace | null = null;
  /** Set while two squads fight each other. */
  private match: SquadMatch | null = null;
  private hunt: HuntRun | null = null;
  private coop: CoopRun | null = null;
  private coopView: CoopSystem | null = null;
  /** The player is the boss. */
  private villain: VillainRun | null = null;
  private forge: ForgeRun | null = null;
  /** How long a newcomer has not moved. */
  private idleSec = 0;
  private villainMoves: Array<VillainMove & { leftSec: number }> = [];
  private villainTickIn = 0;
  private aiSkillIn = 0;
  private rule: ChallengeRule | null = null;
  private layoutSeed = 0;
  private layoutVersion: number | undefined = LAYOUT_VERSION;
  private tier = 0;
  private tierMods: TierModifiers = getTierModifiers(0, TIER_CONFIG);
  private runState!: RunState;
  private saveState: SaveState = createDefaultSaveState();
  private commander!: Commander;
  private squad: AutoUnit[] = [];
  private fog!: FogOfWarSystem;
  private joystick!: VirtualJoystick;
  private orders!: OrderSystem;
  /** For how long the player has been drawing a skill. */
  private drawSec: number | null = null;
  private telegraphs!: AoETelegraphSystem;
  private vfx!: VfxSystem;
  private combat!: AutoChessCombatSystem;
  private camps: CampRuntime[] = [];
  private chests: ChestRuntime[] = [];
  private shrines: ShrineRuntime[] = [];
  private worldEvents: EventRuntime[] = [];
  private openEvent: EventRuntime | null = null;
  private valley: RegionSystem | null = null;
  private friends: CompanionSystem | null = null;
  private talk: RegionTalk | null = null;
  private extraFight: ExtraFight | null = null;
  /** Absent in the tower, except on a boss floor. */
  private bossZone: BossRuntime | null = null;
  /** The hidden boss, once it is awake. */
  private secretZone: BossRuntime | null = null;
  /** How long the Commander has been standing still. */
  private stillSec = 0;
  private minions: Enemy[] = [];
  private lootDrops: LootDrop[] = [];
  private unsubscribers: Array<() => void> = [];

  private skillCooldowns: Record<string, number> = {};
  private hasteRemainingSec = 0;
  private hastePct = 0;
  private song = startSong();
  private vortexRemainingSec = 0;
  private vortexTickAccum = 0;
  private vortexDamage = 0;
  private vortexRadius = 240;
  /** What the camera follows while a boss is being fought. */
  private fightFocus: { x: number; y: number } | null = null;
  private vortexRing: Phaser.GameObjects.Container | null = null;
  private burnZones: BurnZone[] = [];
  /** Who leads this run, and their skills. */
  /** How long the current fight of a camp has lasted. */
  private fightSec = 0;
  private leader: CommanderDefinition = COMMANDERS[0]!;
  private skills: ActiveSkillDefinition[] = [];
  private fallen: EnemyArchetype[] = [];
  /** Only above the clouds. */
  private landmarks: LandmarkSystem | null = null;
  private runner: RunnerSystem | null = null;
  private signs!: DiegeticSystem;
  private ground: GroundSystem | null = null;
  private nature: NatureSystem | null = null;
  /** The breeze of this run, which carries fire along. */
  private breeze = { x: 0, y: 0 };
  private runnerCame = false;
  private resets = 0;
  private route: RouteStop[] | null = null;
  /** What everyone did in the last fight. */
  private lastRows: readonly FightReportRow[] = [];
  private feastEaten: string | null = null;
  /** A companion who has just joined and has not said hello yet. */
  private newcomer: string | null = null;
  private sky: SkySystem | null = null;
  private gust = 0;
  private spells!: CommanderSpells;
  private runEffects: RunEffects = NO_RUN_EFFECTS;
  /** What the Commander learned on their path; set when a run starts. */
  private pathSteps: PathStep[] = [];
  private trampleIn = 0;
  private tactics: TacticSystem | null = null;
  private relicRules: RelicRules = NO_RELIC_RULES;
  /** Relic choices still owed to the player. */
  private pendingRelics = 0;
  private phoenixUsed = false;
  private fusionHinted = false;
  private lowestHpPct = 100;
  private skillsInFight = 0;
  private wagerLeft = -1;

  private runEnded = false;
  private isDraftPaused = false;
  private isMenuPaused = false;
  private sceneReady = false;
  private pendingDraftLevels = 0;
  private nextUnitSeq = 1;
  private tamer: TameSystem | null = null;
  private readonly nextItemId = createUniqueIdGenerator('item');
  private telemetryTimer = 0;
  private cooldownEmitTimer = 0;
  private worldTime = 0;
  private scenery!: WorldScenery;
  private frameGuard = new FrameGuard(MIN_SHARP_FPS, 4000);
  private effectsGuard = new FrameGuard(MIN_EFFECTS_FPS, 4000);
  private sharp = true;
  private zoom = 1;
  private zoomTarget = 1;
  private bossIntro: { zone: BossRuntime; elapsedSec: number; roared: boolean } | null = null;
  private bossIntroSeen = false;
  /** The arrow at the edge shows a newcomer the next camp. */
  private calledToCamp = false;
  private holdToldAt = -Infinity;
  private finale: Finale | null = null;
  private readonly hitStop = new HitStop(IMPACT_CONFIG.stop);
  private siege: SiegeDirector | null = null;
  private towerFloor: TowerFloor | null = null;
  /** Health of the hunted boss when this fight began. */
  private huntedHp = 0;
  private resume: RunSnapshot | null = null;
  private checkpointIn = 0;

  constructor() {
    super('ExploreCombatScene');
  }

  init(data: SceneInitData): void {
    // Who plays decides what kind of run this is.
    const stopListening = EventBus.on('save:updated', ({ saveState }) => {
      this.saveState = saveState;
    });
    EventBus.emit('meta:syncRequested');
    stopListening();
    const requestedId = data.stageId ?? 'stage_1';
    const saved = STAGE_MAP[requestedId] ?? STAGE_MAP['stage_1']!;
    this.tier = data.tier ?? 0;
    this.tierMods = getTierModifiers(this.tier, TIER_CONFIG);
    this.resume = data.resume ?? null;
    this.route = data.route ?? null;
    this.match = data.match ?? null;
    this.hunt = data.hunt ?? null;
    this.coop = data.coop ?? null;
    this.villain = data.villain ?? null;
    this.forge = data.forge ?? null;
    this.idleSec = 0;
    this.drawSec = null;
    const played = this.resume?.runState.challenge;
    this.challenge = played
      ? played.duel
        ? { dayKey: '', ...played.duel }
        : challengeFor(played.dayKey, CHALLENGE_CONFIG)
      : (data.challenge ?? null);
    this.journey = (this.resume ? this.resume.runState.journey : data.journey) ?? null;
    const isPlainStart = requestedId === 'stage_1' && ![data.challenge, data.match, data.journey, data.hunt, data.coop, data.villain, data.forge, data.quick, data.workshop].some(Boolean);
    this.first = this.resume ? this.resume.runState.first === true : isPlainStart && isNewcomer(this.saveState);
    this.quick = this.first || (this.resume ? this.resume.runState.quick : data.quick) === true;
    const code = (this.resume ? this.resume.runState.workshop : data.workshop) ?? null;
    const made = code && decodeMap(code, WORKSHOP_CONFIG);
    this.workshop = made ? code : null;
    const way = this.journey && journeyFor(this.journey.weekKey, JOURNEY_CONFIG, CHALLENGE_CONFIG);
    this.rule = way
      ? journeyRule(way.ruleId, JOURNEY_CONFIG)
      : this.first
        ? { id: 'first', startingGold: FIRST_RUN_CONFIG.startingGold }
        : this.quick
        ? { id: 'quick', startingGold: QUICK_CONFIG.startingGold, goldPct: QUICK_CONFIG.goldPct }
        : made
          ? { id: 'workshop', startingGold: WORKSHOP_CONFIG.startingGold }
          : challengeRule(this.challenge?.ruleId, CHALLENGE_CONFIG);
    const leveled = this.challenge || way ? challengeStage(saved, CHALLENGE_CONFIG) : this.first ? firstStage(saved, FIRST_RUN_CONFIG) : this.quick ? quickStage(saved, QUICK_CONFIG) : made ? mapStage(made, WORKSHOP_CONFIG, STAGE_MAP) : saved;
    const base = this.journey
      ? { ...leveled, enemyStatScale: leveled.enemyStatScale * JOURNEY_CONFIG.legs[this.journey.leg]!.strength }
      : leveled;
    this.layoutSeed = this.resume?.seed ?? this.challenge?.seed ?? way?.legs[this.journey!.leg]!.seed ?? (code ? mapSeed(code) : undefined) ?? Math.floor(Math.random() * 0xffffffff);
    // The tower is one fixed arena, with nothing to rearrange.
    const { stage, eventPoints, eliteCampId, terrain } =
      base === TOWER_STAGE || base === ARENA_STAGE || base === HUNT_STAGE || REGION_MAP[base.id] || made || this.first
        ? { stage: base, eventPoints: [], eliteCampId: null, terrain: [] }
        : generateRunStage(
            base,
            WORLD_EVENTS,
            {
              ...RUN_VARIATION_CONFIG,
              ...(this.quick && QUICK_CONFIG.variation),
              // A run saved before maps were compared goes on in the map it began with.
              ...(this.resume && !this.resume.layout && { rhythm: { ...RUN_VARIATION_CONFIG.rhythm, candidates: 1 } }),
            },
            createSeededRng(this.layoutSeed),
          );
    this.layoutVersion = this.resume ? this.resume.layout : LAYOUT_VERSION;
    this.stage = stage;
    this.eventPoints = eventPoints;
    this.terrainPatches = terrain;
    this.eliteCampId = eliteCampId;
    const isArena = base === TOWER_STAGE || base === ARENA_STAGE || base === HUNT_STAGE;
    this.mutated = isArena || this.isRegion || made || this.first ? null : rollMutation(stage, eliteCampId, MUTATION_CONFIG, createSeededRng(this.layoutSeed ^ MUTATION_SALT));
    this.weather = rollWeather(WEATHER_CONFIG, createSeededRng(this.layoutSeed ^ WEATHER_SALT), isArena || this.isRegion || (!made && this.saveState.totalRunsCompleted === 0));
  }

  create(): void {
    this.camps = [];
    this.bossZone = null;
    this.coopView = null;
    this.secretZone = null;
    this.stillSec = 0;
    this.siege = null;
    this.towerFloor = null;
    this.minions = [];
    this.chests = [];
    this.shrines = [];
    this.worldEvents = [];
    this.openEvent = null;
    this.valley = null;
    this.friends = null;
    this.talk = null;
    this.newcomer = null;
    this.extraFight = null;
    this.squad = [];
    this.lootDrops = [];
    this.fallen = [];
    this.unsubscribers = [];
    this.skillCooldowns = {};
    this.hasteRemainingSec = 0;
    this.song = startSong();
    EventBus.emit('song:changed', { combo: 0 });
    this.hastePct = 0;
    this.vortexRemainingSec = 0;
    this.vortexTickAccum = 0;
    this.vortexRing = null;
    this.burnZones = [];
    this.runEffects = NO_RUN_EFFECTS;
    this.relicRules = NO_RELIC_RULES;
    this.pendingRelics = 0;
    this.phoenixUsed = false;
    this.fusionHinted = false;
    this.runEnded = false;
    this.isDraftPaused = false;
    this.isMenuPaused = false;
    this.sceneReady = false;
    this.pendingDraftLevels = 0;
    this.nextUnitSeq = 1;
    this.telemetryTimer = 0;
    this.cooldownEmitTimer = 0;
    this.worldTime = 0;
    this.zoom = 1;
    this.zoomTarget = 1;
    this.bossIntro = null;
    this.bossIntroSeen = false;
    this.calledToCamp = false;
    this.holdToldAt = -Infinity;
    this.fightFocus = null;
    this.finale = null;
    this.setTimeScale(1);

    this.cameras.main.setBounds(
      0,
      -HUD_ROOM.top,
      this.stage.mapWidth,
      this.stage.mapHeight + HUD_ROOM.top + HUD_ROOM.bottom,
    );

    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
    const look = SCENERY_CONFIG[this.guestId ? homeOf(this.guestId, VILLAGE_CONFIG) : this.stage.id];
    this.sky = this.stage.islands && look?.sky ? new SkySystem(this, this.stage, look.sky, this.resume?.runState.closedIslands ?? []) : null;
    this.gust = 0;
    this.tide = this.stage.tide ? new TideSystem(this, this.stage.tide) : null;
    this.tideLevel = 0;
    this.lava = this.stage.lava ? new LavaSystem(this, this.stage) : null;
    this.lavaEdge = this.resume?.runState.lava ?? { y: startLava(this.stage), sec: 0 };
    this.lavaTold = '';
    this.isMountainAwake = false;
    this.tideSec = -1;
    this.tideRising = false;
    this.scenery = new WorldScenery(
      this,
      this.stage,
      dressScenery(look ?? SCENERY_CONFIG['stage_1']!, activeSeason(getDayKey(Date.now()), SEASON_CONFIG)?.def ?? null),
      this.layoutSeed,
      this.region ? [{ ...this.region.home, radius: this.region.home.radius + 40 }, ...this.region.finds, ...this.region.warps.map(({ x, y }) => ({ x, y, radius: 110 })), ...cliffSpots(this.region)] : this.eventPoints,
      this.terrainPatches,
      this.stage.north ? SCENERY_CONFIG[this.stage.north.lookOf]! : null,
    );

    this.unsubscribers.push(
      EventBus.on('save:updated', ({ saveState }) => {
        this.saveState = saveState;
        this.applyMetaStats();
        this.friends?.show(saveState.companions);
        if (setLook(saveState.settings)) for (const one of [this.commander, ...this.squad, ...this.camps.flatMap((camp) => camp.enemies)]) one?.recolor();
        if (saveState.settings.sharp !== this.sharp) {
          this.sharp = saveState.settings.sharp;
          applyRenderScale(this.game, this.sharp);
        }
      }),
    );
    EventBus.emit('meta:syncRequested');
    if (this.resume) this.runState = this.resume.runState;
    else this.initRunState();
    const carry = this.resume ? null : this.arriveFromJourney();
    if (this.region && !this.resume) this.arriveInRegion(this.region);

    this.leader = commanderOf(this.runState.commanderId, COMMANDERS);
    this.pathSteps = this.isFair ? [] : openSteps(this.saveState, this.leader.id, PATH_CONFIG);
    this.twistSkills();
    for (const skill of this.skills) this.skillCooldowns[skill.id] = 0;

    // Systems
    this.vfx = new VfxSystem(this);
    this.terrain = new TerrainSystem(this, this.vfx, this.terrainPatches);
    this.telegraphs = new AoETelegraphSystem(this, this.vfx);
    this.combat = new AutoChessCombatSystem(this, this.telegraphs, this.vfx, {
      getEffects: () => this.runEffects,
      getRelicRules: () => this.relicRules,
      secondSkill: (unitId) => (this.isFair ? null : openedSkill(this.saveState, unitId, TALE_CONFIG)),
      goldHeld: () => this.runState.gold,
      hastenCommander: (seconds) => {
        for (const { id } of this.skills) this.skillCooldowns[id] = Math.max(0, (this.skillCooldowns[id] ?? 0) - seconds);
        this.vfx.rise(this.commander.x, this.commander.y, 22, [0x7df3ff, 0xfff3c4], 8);
      },
      onElement: (element, x, y) => {
        this.ground?.touch(element, x, y, 30);
        this.nature?.touch(x, y);
      },
      addLavaPool: (x, y, radius, seconds) => this.terrain.addPool(x, y, radius, seconds),
      damageTakenMult: () => damageTakenMult(this.relicRules, this.runState.gold, RELIC_CONFIG),
      getGust: () => this.gust,
      onBlast: (x, y, radius, rawDamage, color) => this.blast(x, y, radius, rawDamage, color),
      mayRise: () => this.coopView?.mayRise() ?? false,
      bossRage: () => this.tierMods.bossRage,
      waryPct: (id) => this.runState.wary?.[id] ?? 0,
      songDamagePct: () => songBonus(this.song, RHYTHM_CONFIG).damagePct,
      commanderSkills: () => this.leader.skills,
      spawnMinion: (archetypeId, x, y) => this.spawnMinion(archetypeId, x, y),
      onEnemyKilled: (enemy) => this.handleEnemyKilled(enemy),
      strikeByCommander: (enemy, damage) => void this.strikeByCommander(enemy, damage, false),
      commanderPower: () => this.computeCommanderStats().atk,
      onHeavyBlow: (kind) => this.hitStop.hit(kind, performance.now()),
      onCombatEnded: (campId, victory, isBoss) => this.handleCombatEnded(campId, victory, isBoss),
    });

    this.combat.wind = this.stage.wind;
    this.combat.weather = this.weather;
    this.combat.isUnderSea = this.stage.tide !== undefined;
    this.ground = this.layGround();
    this.nature = this.wakeNature();
    this.weatherView = new WeatherSystem(this, this.weather);

    this.spells = new CommanderSpells({
      scene: this,
      vfx: this.vfx,
      combat: this.combat,
      commander: () => this.commander,
      squad: () => this.squad,
      enemies: () => this.getAllAliveEnemies(),
      nearestEnemy: () => this.skillTarget(),
      recast: (skill, power, pick) => {
        if (this.runEnded || !this.commander.alive || (NEEDS_FIGHT.has(skill.effect) && !this.combat.isActive)) return;
        this.targetPick = pick;
        this.castEffect(skill, power);
        this.targetPick = 0;
      },
      burn: (x, y, radius, damagePerSec, seconds) => this.spawnBurnZone(x, y, radius, damagePerSec, seconds),
      blast: (x, y, radius, damage, color) => this.blast(x, y, radius, damage, color),
      strike: (enemy, damage, isCrit) => this.strikeByCommander(enemy, damage, isCrit),
      fallen: () => this.fallen,
    });

    // Entities
    const clothes = dressCharacter(this, this.leader.textureKey, this.leader.cloth, outfitOf(this.saveState, this.leader.id, OUTFITS));
    this.commander = new Commander(this, this.stage.spawnPoint.x + (this.coop ? COOP_CONFIG.apart * (this.coop.side === 'host' ? -1 : 1) : 0), this.stage.spawnPoint.y, this.computeCommanderStats(), clothes);
    this.signs = new DiegeticSystem({
      scene: this,
      commander: this.commander,
      skills: this.skills,
      cooldown: (skill) => ({ left: this.skillCooldowns[skill.id] ?? 0, total: this.cooldownOf(skill) }),
      onReady: (x, y, color) => this.vfx.ring(x, y, 18, color, 300),
      hasShop: !this.isDuelGround,
    });
    this.commander.onFatal = () => this.usePhoenix();
    // Where scores are compared, everyone goes alone.
    const companion = this.challenge || this.workshop || this.isDuelGround ? null : petTalent(this.saveState, PET_CONFIG);
    this.pet = companion
      ? new PetSystem(this, companion, {
          commander: () => this.commander,
          drops: () => this.lootDrops,
          chests: () => this.chests.filter(({ opened }) => !opened).map(({ def }) => def),
          light: (x, y) => this.fog.lightArea(x, y, PET_CONFIG.digRadius * 0.6),
        })
      : null;
    this.tamer = this.canAnswer
      ? new TameSystem(this, () => this.commander, (id) => this.tame(id))
      : null;
    if (this.runState.tamed) this.tamer?.follow(this.runState.tamed);
    this.commander.guard = (damage) => this.pet?.guard(damage) ?? damage;
    if (carry) this.commander.setHpPct(carry.hpPct);
    this.syncSquadVisuals();
    if (this.stage.siege) this.prepareSiege(this.stage.siege);
    else this.spawnCamps();
    this.spawnChests();
    this.spawnShrines();
    this.spawnWorldEvents();
    if (this.match) this.spawnFoes(this.match);
    else if (this.hunt) this.spawnHunted(this.hunt);
    else if (this.coop) this.spawnShared(this.coop);
    else if (this.villain) this.spawnVillain(this.villain);
    else if (this.forge) this.spawnForged(this.forge);
    else if (!this.runState.tower && !this.siege) this.spawnBossZone(this.stage.boss.archetypeId);

    // Fog of War & Input systems
    this.fog = new FogOfWarSystem(
      this,
      this.stage.mapWidth,
      this.stage.mapHeight,
      this.stage.tileSize,
      VISION_TILES * pctMult(this.weather.visionPct),
    );
    if (this.runState.tower || this.isDuelGround) this.fog.lightArea(this.stage.boss.x, this.stage.boss.y, this.stage.mapHeight);
    else this.fog.update(this.commander.x, this.commander.y);
    if (this.siege) this.fog.lightArea(this.stage.boss.x, this.stage.boss.y, SIEGE_LIGHT_RADIUS);
    if (this.resume) this.restoreRun(this.resume);
    if (this.canSave) this.runState = { trades: ECONOMY_CONFIG.tradesPerCamp, ...this.runState };
    if (this.region) this.valley = this.openValley(this.region);
    this.placeTactics();
    this.landmarks = this.placeLandmarks();
    this.runner = null;
    this.runnerCame = false;
    this.updatePropVisibility();

    this.joystick = new VirtualJoystick(this, ({ worldX, worldY }) => this.handleTap(worldX, worldY), (pointer) => this.orders.grab(pointer));
    this.input.keyboard?.on('keydown-SPACE', () => this.handleTap());
    this.orders = new OrderSystem(this, this.vfx, {
      squad: () => (!this.villain && !this.isPuzzle && this.combat.isActive && !this.isPaused && !this.runEnded ? this.squad : []),
      foes: () => this.combat.getAliveEnemies().filter((enemy) => !enemy.isVeiled),
      onTap: () => this.handleTap(),
    });

    // Slight upward offset so trailing squad unit stays clear of bottom HUD bar
    this.followCommander();
    this.cameras.main.centerOn(this.commander.x, this.commander.y - CAMERA_OFFSET_Y);

    // EventBus bindings
    this.unsubscribers.push(
      EventBus.on('game:resetStage', ({ stageId, tier, challenge, match, journey, hunt, coop, villain, forge, quick, workshop, route, resume }) => {
        const restart = () => this.scene.restart({ stageId, tier, challenge, match, journey, hunt, coop, villain, forge, quick, workshop, route, resume });
        const stage = STAGE_MAP[stageId];
        const coming = stage ? stageArtReady(this, stage, (hunt ?? coop ?? villain)?.bossId ?? forge?.design.body) : null;
        const turn = (this.resets += 1);
        if (!coming) return void restart();
        // Its pictures are still on their way; only the last wish counts.
        EventBus.emit('world:toast', { text: t('loading.stage'), tone: 'info' });
        void coming.then(() => this.sys.isActive() && turn === this.resets && restart());
      }),
      EventBus.on('combat:report', ({ report }) => {
        this.lastRows = report.rows;
      }),
      EventBus.on('siege:callWave', () => {
        if (this.isPaused || this.runEnded || this.bossIntro || !this.siege || this.combat.isActive) return;
        this.siege.callWave();
        this.noteSecret('earlyWaves', (this.runState.secret?.count ?? 0) + 1);
      }),
      EventBus.on('siege:repair', () => this.siege?.repair()),
      EventBus.on('tower:enterFloor', ({ hard }) => this.enterTowerFloor(hard === true)),
      EventBus.on('villain:castRequested', ({ kind }) => this.castAsBoss(kind)),
      EventBus.on('skill:castRequested', ({ skillId, drawn }) => {
        if (!this.villain) this.tryCastSkill(skillId, drawn);
      }),
      EventBus.on('draw:toggled', ({ isOpen }) => (this.drawSec = isOpen ? 0 : null)),
      EventBus.on('shop:buyRequested', ({ slotIndex }) => {
        this.handleShopBuy(slotIndex);
      }),
      EventBus.on('shop:lockToggled', ({ slotIndex }) => this.changeShop(toggleSlotLock(this.runState.shop, slotIndex))),
      EventBus.on('shop:pinToggled', ({ unitId }) => this.changeShop(togglePinned(this.runState.shop, unitId, SHOP_CONFIG))),
      EventBus.on('shop:rerollRequested', () => {
        this.handleShopReroll();
      }),
      EventBus.on('shop:toggleDeployRequested', ({ unitId }) => {
        this.handleToggleDeploy(unitId);
      }),
      EventBus.on('formation:moveRequested', ({ unitId, cell }) => {
        this.handleFormationMove(unitId, cell);
      }),
      EventBus.on('formation:arrange', ({ code }) => this.handleArrange(code)),
      EventBus.on('gear:equipRequested', ({ unitId, gearId }) => {
        this.handleGearEquip(unitId, gearId);
      }),
      EventBus.on('gear:unequipRequested', ({ unitId, gearId }) => {
        this.handleGearUnequip(unitId, gearId);
      }),
      EventBus.on('shop:sellRequested', ({ unitId }) => {
        this.handleSellUnit(unitId);
      }),
      EventBus.on('draft:selected', ({ option }) => {
        this.handleDraftSelected(option);
      }),
      EventBus.on('fusion:requested', ({ keepId, giveId }) => this.fuseUnits(keepId, giveId)),
      EventBus.on('evolution:selected', ({ unitId, wayId }) => this.handleEvolutionSelected(unitId, wayId)),
      EventBus.on('pick:selected', ({ unitId }) => this.handlePick(unitId)),
      EventBus.on('shop:tradeRequested', ({ unitId }) => this.handleTrade(unitId)),
      EventBus.on('relic:selected', ({ relicId }) => {
        this.handleRelicSelected(relicId);
      }),
      EventBus.on('fx:shake', ({ strength }) => {
        this.playShake(strength);
      }),
      EventBus.on('campfire:chosen', ({ choice }) => this.sitByFire(choice)),
      EventBus.on('event:choiceSelected', ({ choiceId }) => {
        this.handleEventChoice(choiceId);
      }),
      EventBus.on('region:answered', ({ choiceId }) => this.answerTalk(choiceId)),
      EventBus.on('cinematic:skip', () => {
        if (this.bossIntro) this.endBossIntro();
      }),
      EventBus.on('wager:requested', (offer) => this.placeWager(offer)),
      EventBus.on('scout:requested', () => this.scoutWave()),
      EventBus.on('stats:requested', ({ unitId }) => this.openStats(unitId)),
      EventBus.on('game:pauseChanged', ({ paused }) => {
        this.isMenuPaused = paused;
        this.syncTweenPause();
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());

    this.sceneReady = true;
    this.checkpointIn = 0;
    this.emitRunState();
    this.emitSkillCooldowns();
    this.emitBuffState();
    this.emitTelemetry(null, false);
    EventBus.emit('combat:status', {
      active: false,
      campId: null,
      isBoss: false,
      enemiesAlive: 0,
      enemiesTotal: 0,
    });
    EventBus.emit('tide:changed', { tide: null });
    EventBus.emit('lava:changed', { lava: null });
    EventBus.emit('weather:changed', { weatherId: this.towerFloor || this.isDuelGround || this.runState.tower ? null : this.weather.id });
    EventBus.emit('game:ready', {
      stageId: this.stage.id,
      tier: this.tier,
      seed: this.layoutSeed,
      isCampaign: !this.isRegion && !this.challenge && !this.journey && !this.quick && !this.workshop && !this.isDuelGround && !this.towerFloor,
    });
    if (this.feastEaten && !this.resume) EventBus.emit('feast:eaten', { feastId: this.feastEaten });
    if (this.resume) {
      this.resume = null;
      this.openNextDraft();
    } else if (this.rule) {
      EventBus.emit('world:toast', { text: t(this.first ? 'first.toast' : this.quick ? 'quick.toast' : this.workshop ? 'workshop.toast' : `${this.journey ? 'journey' : 'challenge'}.rule.${this.rule.id}.desc`), tone: this.quick || this.workshop ? 'loot' : 'warning' });
    } else if (this.isRegion) {
      EventBus.emit('world:toast', { text: t(`region.${this.stage.id}.toast`), tone: 'info' });
    } else if (this.resolve > 0) {
      EventBus.emit('world:toast', { text: t('resolve.toast', resolveModifiers(this.resolve, PROGRESSION_CONFIG.resolve) as Record<string, number>), tone: 'heal' });
    }
  }

  private initRunState(): void {
    const starterRoster: UnitInstance[] = this.first ? firstRoster(FIRST_RUN_CONFIG, PROGRESSION_CONFIG.startingMaxSquadSlots) : starterUnits(PROGRESSION_CONFIG.starterUnits, UNITS, this.rule).map(
      (definitionId, index) => ({ instanceId: `starter_${index + 1}`, definitionId, star: 1, deployed: true }),
    );

    const isTower = this.stage.id === TOWER_STAGE.id;
    const isCampaign = !isTower && !this.isDuelGround && !this.workshop && !this.first && !this.quick && !this.challenge && !this.journey;
    const leader = this.isPuzzle ? COMMANDERS[0]! : commanderOf(this.saveState.commanderId, COMMANDERS);
    // Ranked runs start the same for everyone.
    const feast = this.isFair || isTower || this.first || this.hunt || this.coop || this.villain || this.forge || this.journey ? undefined : takeFeast(this.saveState, MARKET_CONFIG)?.feast;
    this.feastEaten = feast?.id ?? null;
    const luckyEvents = Phaser.Utils.Array.Shuffle(offeredEvents(WORLD_EVENTS));
    this.runState = {
      stageId: this.stage.id,
      commanderId: leader.id,
      tier: this.tier,
      gold: (this.rule?.startingGold ?? (isTower ? TOWER_CONFIG.startingGold : PROGRESSION_CONFIG.startingGold)) + (feast?.gold ?? 0),
      runLevel: 1,
      runExp: 0,
      maxSquadSlots: PROGRESSION_CONFIG.startingMaxSquadSlots,
      roster: starterRoster,
      gearBag: [],
      relics: [],
      shop: createInitialShop(1, this.unitPool, SHOP_CONFIG),
      skillLevels: this.isFair ? { ...createDefaultSaveState().commander.skillLevels } : { ...this.saveState.commander.skillLevels },
      squadBuffs: mergeStatModifiers(resolveModifiers(this.resolve, PROGRESSION_CONFIG.resolve), leader.modifiers ?? {}, this.rule?.squad ?? {}, feast?.squad),
      draftPickCounts: {},
      clearedCampIds: [],
      openedChestIds: [],
      resolvedEventIds: [],
      bossDefeated: false,
      ...(this.challenge && {
        challenge: {
          dayKey: this.challenge.dayKey,
          ruleId: this.challenge.ruleId,
          seconds: 0,
          ...(!this.challenge.dayKey && { duel: this.duelOf(this.challenge) }),
        },
      }),
      ...(this.quick && { quick: true }),
      ...(this.first && { first: true }),
      ...(this.workshop && { workshop: this.workshop }),
      ...(this.isRegion && { region: newRegion() }),
      ...this.matchState(),
      ...(this.route && { route: this.route }),
      followUps: [
        ...(this.route ?? []).flatMap(({ kind, after }, i) => (kind === 'event' ? [{ id: `route_${i}`, eventId: luckyEvents[i]!.id, dueAtCamps: after }] : [])),
        ...(isCampaign ? [{ id: CAMPFIRE_CONFIG.eventId, eventId: CAMPFIRE_CONFIG.eventId, dueAtCamps: campfireAt(this.stage.camps.length) }] : []),
      ],
      ...(isTower && {
        tower: { floor: 1, bossId: null, fighting: false, bestBefore: this.saveState.towerBest, gold: 0, exp: 0 },
      }),
    };
  }

  /** The squad that freed the region before goes on here, unless it is of a version we cannot read. */
  private arriveInRegion(config: RegionConfig): void {
    const { regions } = this.saveState;
    const squad = regions.carry[config.stage.id];
    this.runState = arriveInRegion(this.runState, config, squad && !isSquadKnown(squad, RUN_CONTENT) ? { ...regions, carry: {} } : regions, MARKET_CONFIG.feasts.find(({ id }) => id === this.feastEaten));
  }

  /** Takes over the squad that won the last place of the journey. */
  private arriveFromJourney(): JourneyCarry | null {
    if (!this.journey) return null;
    this.runState = { ...this.runState, journey: this.journey };
    const { leg, carry } = journeyOf(this.saveState, this.journey.weekKey);
    if (!carry || leg !== this.journey.leg) return null;
    this.runState = continueRun(this.runState, carry);
    return carry;
  }

  /** What a journey adds to the summary of a run. */
  private journeyResult(victory: boolean): Pick<GameEvents['run:ended'], 'journey'> {
    if (!this.journey) return {};
    const { hp, maxHp } = this.commander;
    const carry = victory ? carriedRun(this.runState, this.stage.boss.goldReward, (hp / maxHp) * 100, JOURNEY_CONFIG) : null;
    return { journey: { ...this.journey, carry } };
  }

  /** A match is fought with a finished squad and nothing to buy. */
  private matchState(): Partial<RunState> {
    const code = this.match?.mine ?? this.villain?.army;
    const army = code ? decodeArmy(code, ARMY_LISTS) : (this.hunt ?? this.coop ?? this.forge)?.army;
    if (!army) return {};
    const roster = rosterOf(army, 'mine');
    return { ...(this.match && { match: this.match }), ...(this.hunt && { hunt: this.hunt }), ...(this.coop && { coop: this.coop }), ...(this.villain && { villain: this.villain }), ...(this.forge && { forge: this.forge }), roster, maxSquadSlots: roster.length, gold: 0 };
  }

  /** One fight with a finished squad: no shop, no way to explore, nothing to go back to. */
  private get isDuelGround(): boolean {
    return this.match !== null || this.hunt !== null || this.coop !== null || this.villain !== null || this.forge !== null;
  }

  /** Squads that have to be equal have no nature of their own. */
  private get hasTempers(): boolean {
    return !this.isFair && !this.isDuelGround && !this.first && isFeatureOpen('temper', this.saveState, FEATURES);
  }

  /** Everything was decided by who stands where. */
  private get isPuzzle(): boolean {
    return this.match?.puzzle !== undefined;
  }

  /** The boss that was brought to an arena which has none of its own. */
  private get guestId(): string | undefined {
    return (this.hunt ?? this.coop ?? this.villain)?.bossId ?? this.forge?.design.body;
  }

  /** The boss of the week, with the wounds of the fights before. */
  private spawnHunted({ bossId, weekKey }: HuntRun): void {
    const { maxHp, dealt } = huntOf(this.saveState, weekKey, HUNT_CONFIG);
    const boss = huntFor(weekKey, HUNT_CONFIG);
    const { highestStageCleared, highestTierCleared } = this.saveState;
    const archetype = huntArchetype(ENEMY_MAP[bossId]!, boss, highestStageCleared, highestTierCleared, HUNT_CONFIG, maxHp);
    const { id, x, y, aggroRadius } = this.stage.boss;
    this.bossZone = this.createBossZone(id, archetype, { x, y, aggroRadius }, 0xa855f7);
    this.bossZone.enemy.hp = Math.max(1, maxHp - dealt);
    this.huntedHp = this.bossZone.enemy.hp;
  }

  /** The boss two players fight at once, as strong for both as the host asks for. */
  private spawnShared(run: CoopRun): void {
    const { bossId, hp, stages } = run;
    const moves = HUNT_CONFIG.bosses.find(({ id }) => id === bossId) ?? { id: bossId, moves: [] };
    const { id, x, y, aggroRadius } = this.stage.boss;
    this.bossZone = this.createBossZone(id, huntArchetype(ENEMY_MAP[bossId]!, moves, stages, 0, HUNT_CONFIG, hp), { x, y, aggroRadius }, 0x38bdf8);
    this.coopView = new CoopSystem(this, run, {
      commander: this.commander,
      squad: () => this.squad,
      boss: () => this.bossZone?.enemy ?? null,
      isFighting: () => this.combat.isActive,
      finishBoss: () => {
        const boss = this.bossZone!.enemy;
        if (boss.takeDamage(boss.hp)) this.handleEnemyKilled(boss);
      },
    });
  }

  private spawnForged({ design }: ForgeRun): void {
    const { id, x, y, aggroRadius } = this.stage.boss;
    this.bossZone = this.createBossZone(id, forgedArchetype(design, ENEMY_MAP, FORGE_CONFIG), { x, y, aggroRadius }, 0xfbbf24);
  }

  /** The boss the player is, as strong as the squad that comes for it asks for. */
  private spawnVillain({ bossId }: VillainRun): void {
    const { roster } = this.runState;
    const synergies = this.computeSynergies();
    const stats = roster.map((unit) =>
      computeUnitEffectiveStats({
        unit,
        unitDef: UNIT_MAP[unit.definitionId]!,
        starScaling: STAR_SCALING,
        synergyStatuses: synergies,
        synergyDefs: SYNERGIES,
        equipmentModifiers: [CHALLENGE_CONFIG.fairMeta, ...unitModifiers(unit, GEAR_MAP, EVOLUTIONS)],
      }),
    );
    const archetype = villainArchetype(ENEMY_MAP[bossId]!, stats, this.saveState.villain.wins[bossId] ?? 0, VILLAIN_CONFIG);
    const { id, x, y, aggroRadius } = this.stage.boss;
    this.bossZone = this.createBossZone(id, archetype, { x, y, aggroRadius }, 0xf43f5e);
    this.bossZone.enemy.knownPct = 0;
    this.bossIntroSeen = true;
    this.villainMoves = villainMoves(archetype, VILLAIN_CONFIG).map((move) => ({ ...move, leftSec: 0 }));
    this.aiSkillIn = VILLAIN_CONFIG.aiSkillGapSec;
    this.villainTickIn = 0;
    this.combat.takeBoss();
    this.commander.container.setPosition(x, y + aggroRadius * 0.8);
    for (const unit of this.squad) unit.container.setPosition(x, y + aggroRadius * 0.7);
  }

  private castAsBoss(kind: VillainMoveKind): void {
    const move = this.villainMoves.find((entry) => entry.kind === kind);
    if (!move || move.leftSec > 0 || this.isPaused || this.runEnded || !this.combat.isActive || !this.combat.castAsBoss(move)) return;
    move.leftSec = move.cooldownSec;
    this.villainTickIn = 0;
  }

  /** The other Commander keeps away and calls for help; the player's moves come back. */
  private updateVillain(dtSec: number): void {
    for (const move of this.villainMoves) move.leftSec = Math.max(0, move.leftSec - dtSec);
    this.aiSkillIn -= dtSec;
    if (this.combat.isActive && this.aiSkillIn <= 0) {
      this.aiSkillIn = VILLAIN_CONFIG.aiSkillGapSec;
      const ready = this.skills.filter(({ id }) => (this.skillCooldowns[id] ?? 0) <= 0);
      if (ready.length > 0) this.tryCastSkill(ready[Math.floor(Math.random() * ready.length)]!.id);
    }
    this.villainTickIn -= dtSec;
    if (this.villainTickIn > 0) return;
    this.villainTickIn = 0.1;
    const { hp, maxHp } = this.commander;
    EventBus.emit('villain:status', {
      moves: this.villainMoves.map(({ kind, leftSec, cooldownSec }) => ({ kind, leftSec, totalSec: cooldownSec })),
      squadAlive: this.squad.filter(({ alive }) => alive).length,
      squadTotal: this.squad.length,
      commanderPct: Math.round((100 * hp) / maxHp),
    });
  }

  /** What moves the Commander: the player's thumb, or a mind of its own while the player is the boss. */
  private commanderStick(dtSec: number): { x: number; y: number } {
    // Over a puzzle the Commander only leads the squad in.
    if (this.isPuzzle) return { x: 0, y: this.combat.isActive || this.runEnded ? 0 : -1 };
    const stick = this.joystick.getDirection();
    if (this.first && this.runState.clearedCampIds.length === 0 && !this.combat.isActive) {
      this.idleSec = stick.x === 0 && stick.y === 0 ? this.idleSec + dtSec : 0;
      return nudge(stick, this.idleSec, FIRST_RUN_CONFIG);
    }
    if (!this.villain || !this.bossZone) return stick;
    this.combat.steerBoss(stick);
    const standing = this.squad.filter(({ alive }) => alive);
    const middle = { x: standing.reduce((sum, { x }) => sum + x, 0) / Math.max(1, standing.length), y: standing.reduce((sum, { y }) => sum + y, 0) / Math.max(1, standing.length) };
    return dodgeStep(this.commander, this.bossZone.enemy, middle, { width: this.stage.mapWidth, height: this.stage.mapHeight }, this.worldTime, VILLAIN_CONFIG);
  }

  private spawnFoes({ foe, ladder, cup, puzzle }: SquadMatch): void {
    const roster = rosterOf(decodeArmy(foe, ARMY_LISTS) ?? [], 'foe');
    const synergies = calculateSynergies(roster, UNIT_MAP, SYNERGIES, 0);
    const { x, y, aggroRadius } = this.stage.boss;
    const enemies = roster.map((unit, i) => {
      const def = UNIT_MAP[unit.definitionId]!;
      const stats = computeUnitEffectiveStats({
        unit,
        unitDef: def,
        starScaling: STAR_SCALING,
        synergyStatuses: synergies,
        synergyDefs: SYNERGIES,
        equipmentModifiers: [CHALLENGE_CONFIG.fairMeta, ...unitModifiers(unit, GEAR_MAP, EVOLUTIONS)],
      });
      const archetype = {
        ...foeArchetype(unit, def, stats, STAR_SCALING[`${unit.star}`].skillMult, ARMY_CONFIG),
        color: unitColor(unit, def.visual.accentColor, EVOLUTIONS),
      };
      const cell = { col: unit.gridCol!, row: unit.gridRow! };
      const at = computeGridSlotPosition(x, y, 'enemy', cell.col, cell.row);
      const enemy = new Enemy(this, archetype, at.x, at.y, { stat: ladder ? guardStat(ladder.points, LADDER_CONFIG) : cup ? CUP_CONFIG.foeStat : puzzle ? PUZZLE_CONFIG.foeStat : 1, reward: 0, attackSpeedPct: 0, cooldownPct: 0 }, i * 1.4, false);
      enemy.cell = cell;
      return enemy;
    });
    this.minions.push(...enemies);
    const ring = this.add.circle(x, y, aggroRadius, 0xf97316, 0.05).setDepth(8).setStrokeStyle(2, 0xfb923c, 0.4);
    const label = this.add.text(x, y - aggroRadius, '').setVisible(false);
    const def: CampDefinition = { id: 'match', x, y, aggroRadius, enemies: [], lootChance: 0 };
    this.camps.push({ def, name: '', ring, label, enemies, cleared: false, inAggro: false });
  }

  /** Puts a freshly built stage back the way it was left. */
  private restoreRun(snapshot: RunSnapshot): void {
    const { runState, commander, unitHp } = snapshot;
    this.commander.container.setPosition(commander.x, commander.y);
    this.commander.setHpPct(commander.hpPct);
    for (const unit of this.squad) {
      unit.container.setPosition(commander.x, commander.y);
      unit.setHpPct(unitHp[unit.instance.instanceId] ?? 100);
    }
    for (const camp of this.camps) {
      if (!runState.clearedCampIds.includes(camp.def.id)) continue;
      camp.cleared = true;
      camp.ring.setVisible(false);
      camp.label.setVisible(false);
      for (const enemy of camp.enemies) enemy.destroy();
      camp.enemies = [];
    }
    this.unlockChests();
    for (const chest of this.chests) {
      if (!runState.openedChestIds.includes(chest.def.id)) continue;
      chest.opened = true;
      chest.sprite.setTexture('world_chest_open');
      chest.glow.setVisible(false);
    }
    this.clearFallenIslands();
    if (runState.secret?.at) this.wakeSecret(runState.secret.at);
    for (const { id, eventId, at } of runState.followUps ?? []) {
      if (at) this.placeWorldEvent({ id, eventId, ...at });
    }
    for (const event of this.worldEvents) {
      if (runState.resolvedEventIds.includes(event.point.id)) this.closeWorldEvent(event);
    }
    for (const shrine of this.shrines) shrine.remainingCooldown = snapshot.shrines[shrine.def.id] ?? 0;
    this.lootDrops = snapshot.loot.map((drop) => new LootDrop(this, drop));
    this.pendingRelics = snapshot.pendingRelics;
    this.pendingDraftLevels = snapshot.pendingDraftLevels;
    this.phoenixUsed = snapshot.phoenixUsed;
    this.nextUnitSeq = snapshot.nextUnitSeq;
    if (!runState.tower) {
      this.fog.unpack(snapshot.fog);
      this.fog.update(commander.x, commander.y);
    }
  }

  private checkpoint(): void {
    this.checkpointIn = CHECKPOINT_SEC;
    EventBus.emit('run:checkpoint', { snapshot: this.snapshot() });
  }

  private snapshot(): RunSnapshot {
    const { x, y, hp, maxHp } = this.commander;
    return {
      version: 1,
      seed: this.layoutSeed,
      layout: this.layoutVersion,
      runState: this.runState,
      commander: { x, y, hpPct: (hp / maxHp) * 100 },
      unitHp: Object.fromEntries(this.squad.map((unit) => [unit.instance.instanceId, (unit.hp / unit.maxHp) * 100])),
      fog: this.fog.pack(),
      loot: this.lootDrops.map(({ kind, amount, item, gearId, container }) => ({
        kind,
        x: container.x,
        y: container.y,
        amount,
        item,
        gearId,
      })),
      pendingRelics: this.pendingRelics,
      pendingDraftLevels: this.pendingDraftLevels,
      phoenixUsed: this.phoenixUsed,
      nextUnitSeq: this.nextUnitSeq,
      shrines: Object.fromEntries(this.shrines.map((shrine) => [shrine.def.id, shrine.remainingCooldown])),
    };
  }

  /** Who the shop may offer. */
  private get unitPool(): UnitDefinition[] {
    return this.first ? UNITS.filter(({ id }) => FIRST_RUN_CONFIG.shopUnits.includes(id)) : allowedUnits(UNITS, this.rule);
  }

  private get isFair(): boolean {
    return this.challenge?.fair === true || this.match !== null || this.villain !== null || this.forge !== null || this.workshop !== null;
  }

  private duelOf({ seed, stageId, ruleId, target = 0, fair }: DailyChallenge & Partial<Duel>): Duel {
    return { seed, stageId, ruleId, target, ...(fair && { fair }) };
  }

  /** What a challenge adds to the summary of a run. */
  private challengeResult(victory: boolean): Pick<GameEvents['run:ended'], 'challenge'> {
    const { challenge, clearedCampIds } = this.runState;
    if (!challenge || !this.challenge) return {};
    const { hp, maxHp } = this.commander;
    const result = { camps: clearedCampIds.length, victory, hpPct: (hp / maxHp) * 100, seconds: challenge.seconds };
    return { challenge: { dayKey: challenge.dayKey, score: challengeScore(result, CHALLENGE_CONFIG.score), duel: this.duelOf(this.challenge) } };
  }

  private get resolve(): number {
    if (this.challenge || this.isDuelGround || this.journey || this.quick || this.workshop) return 0;
    return resolveStacks(this.saveState.losses, this.stage.id, this.tier);
  }

  private getMetaModifiers(targetId: string): StatModifier[] {
    if (this.isFair) return [CHALLENGE_CONFIG.fairMeta];
    return [
      ...getEquipmentModifiers(
        this.saveState.inventory,
        targetId,
        ITEM_TEMPLATE_MAP,
        ITEM_RARITIES,
        ENHANCE_CONFIG,
      ),
      aggregateTalentModifiers(this.saveState.commander.talentRanks, PASSIVE_TALENTS),
    ];
  }

  private computeCommanderStats(): CommanderEffectiveStats {
    return computeCommanderEffectiveStats(
      COMMANDER_BASE_STATS,
      [
        ...(this.isFair ? [CHALLENGE_CONFIG.fairMeta] : commanderModifiers(this.saveState, this.leader.id, COMMANDER_SOURCES)),
        ...(this.villain ? [{ hpPct: (VILLAIN_CONFIG.commanderHpMult - 1) * 100 }] : []),
      ],
    );
  }

  /** Re-applies gear and talents after the save changed; a no-op until the scene is built. */
  private applyMetaStats(): void {
    if (!this.sceneReady || this.runEnded) return;
    this.commander.applyStats(this.computeCommanderStats());
    this.syncSquadVisuals();
    this.emitTelemetry(null, false);
  }

  private get isPaused(): boolean {
    return this.isDraftPaused || this.isMenuPaused || this.openEvent !== null || this.talk !== null;
  }

  private syncTweenPause(): void {
    if (this.isPaused) this.tweens.pauseAll();
    else this.tweens.resumeAll();
  }

  private computeFormationOffsets(deployed: readonly UnitInstance[]): Map<string, { x: number; y: number }> {
    return new Map(
      deployed.map(({ instanceId, gridCol = 1, gridRow = 0 }) => [
        instanceId,
        { x: MARCH_COLS[gridRow === 1 ? 'beside' : 'ahead'][gridCol]!, y: MARCH_ROWS[gridRow]! },
      ]),
    );
  }

  private handleFormationMove(unitId: string, cell: GridCell): void {
    if (this.runEnded || this.combat.isActive) return;
    const res = placeUnit(this.runState.roster, unitId, cell, this.runState.maxSquadSlots);
    if (!res.ok) {
      if (res.reason === 'squad_full') EventBus.emit('world:toast', { text: t('shop.err.squadFull'), tone: 'warning' });
      return;
    }
    this.takeFormation(res.roster);
  }

  private handleArrange(code: string): void {
    if (this.runEnded || this.combat.isActive || this.isDuelGround) return;
    const plan = decodeArmy(code, ARMY_LISTS);
    if (plan) this.takeFormation(arrangeByPlan(this.runState.roster, plan, this.runState.maxSquadSlots));
  }

  /** The board as the player wants it, remembered for the next run. */
  private takeFormation(roster: UnitInstance[]): void {
    const before = new Map(this.runState.roster.map((unit) => [unit.instanceId, unit]));
    this.runState = { ...this.runState, roster };
    const formation = { ...this.saveState.formation };
    for (const unit of roster) {
      if (unit.deployed && unit !== before.get(unit.instanceId)) {
        formation[unit.definitionId] = { col: unit.gridCol!, row: unit.gridRow! };
      }
    }
    EventBus.emit('formation:changed', { formation });
    this.syncSquadVisuals();
    this.emitRunState();
  }

  private handleGearEquip(unitId: string, gearId: string): void {
    if (this.runEnded) return;
    if (this.combat.isActive) {
      EventBus.emit('world:toast', { text: t('gear.err.inFight'), tone: 'warning' });
      return;
    }
    const res = equipGear(this.runState.roster, this.runState.gearBag, unitId, gearId, GEAR_CONFIG);
    if (!res.ok) {
      if (res.reason === 'slots_full') EventBus.emit('world:toast', { text: t('gear.err.full'), tone: 'warning' });
      return;
    }
    this.runState = { ...this.runState, roster: res.roster, gearBag: res.bag };
    if (res.crafted) {
      EventBus.emit('world:toast', { text: t('gear.crafted', { name: t(`gear.${res.crafted}.name`) }), tone: 'loot' });
    }
    sfx(res.crafted ? 'merge' : 'coin');
    this.syncSquadVisuals();
    this.emitRunState();
  }

  private handleGearUnequip(unitId: string, gearId: string): void {
    if (this.runEnded || this.combat.isActive) return;
    const res = unequipGear(this.runState.roster, this.runState.gearBag, unitId, gearId);
    if (!res.ok) return;
    this.runState = { ...this.runState, roster: res.roster, gearBag: res.bag };
    this.syncSquadVisuals();
    this.emitRunState();
  }

  private dropFragments(count: number, x: number, y: number): void {
    if (!isFeatureOpen('gear', this.saveState, FEATURES)) return;
    for (let i = 0; i < count; i += 1) {
      this.lootDrops.push(new LootDrop(this, { kind: 'gear', x, y, gearId: rollFragment(GEAR_CONFIG) }));
    }
  }

  /** The unit in the colours the player gave it. */
  private dressUnit(def: UnitDefinition, star: StarLevel): UnitDefinition {
    const look = lookOf(this.saveState, def.id, BOND_CONFIG);
    if (!look) return def;
    const textureKey = dressCharacter(this, def.visual.textureKey, BOND_CONFIG.units[def.id]!.cloth, look, star);
    return { ...def, visual: { ...def.visual, textureKey } };
  }

  /** The skills as cards and the path of the Commander make them. */
  private twistSkills(): void {
    const own = this.pathSteps.map(({ twists }) => twists);
    this.skills = this.leader.skills.flatMap((id) => {
      const skill = SKILL_MAP[id];
      return skill ? twistSkill(skill, twistsFor(id, this.runState.draftPickCounts, PROGRESSION_CONFIG.draftUpgrades, own)) : [];
    });
  }

  /** A hero as it fights with this squad around it. */
  private unitStats(inst: UnitInstance, def: UnitDefinition, deployed: readonly UnitInstance[], synergies: readonly SynergyStatus[]): UnitEffectiveStats {
    const baseStats = computeUnitEffectiveStats({
      unit: inst,
      unitDef: def,
      starScaling: STAR_SCALING,
      synergyStatuses: synergies,
      synergyDefs: SYNERGIES,
      equipmentModifiers: [
        ...this.getMetaModifiers(inst.instanceId),
        this.isFair ? {} : bondModifiers(this.saveState.bonds[def.id] ?? 0, BOND_CONFIG),
        ...unitModifiers(inst, GEAR_MAP, EVOLUTIONS),
        campfireModifiers(this.runState.campfire, def.id, deployed.map(({ definitionId }) => definitionId), CAMPFIRE_CONFIG),
        fusionModifiers(inst, UNION_CONFIG),
        awakeModifiers(inst, UNIT_MAP, SHOP_CONFIG.awakening),
      ],
      runBuffModifiers: this.isRegion ? mergeStatModifiers(this.runState.squadBuffs, companionAura(this.saveState.companions, COMPANION_CONFIG)) : this.runState.squadBuffs,
    });
    return applyRelicStats(baseStats, def, deployed.length, this.relicRules, RELIC_CONFIG);
  }

  /** The numbers of everybody. A hero on the bench is counted as if it stood with the squad. */
  private openStats(focus = COMMANDER_TARGET_ID): void {
    if (this.runEnded || this.isPuzzle) return;
    const { roster } = this.runState;
    const deployed = roster.filter((unit) => unit.deployed);
    const synergies = this.computeSynergies();
    EventBus.emit('stats:opened', {
      sheet: {
        focus,
        commander: { id: this.leader.id, hp: this.commander.hp, stats: this.computeCommanderStats() },
        units: [...deployed, ...roster.filter((unit) => !unit.deployed)].map((unit) => {
          const fighter = this.squad.find(({ instance }) => instance.instanceId === unit.instanceId);
          const stats = this.unitStats(unit, UNIT_MAP[unit.definitionId]!, deployed, synergies);
          return { unit, stats, hp: fighter ? fighter.hp : stats.hp };
        }),
      },
    });
  }

  /** Who of the own side stands under the finger. */
  private ownAt(x: number, y: number): string | undefined {
    if (this.isPaused || this.runEnded || this.first || this.villain) return undefined;
    const isUnder = (at: { x: number; y: number }) => Math.abs(at.x - x) < 24 && Math.abs(at.y - 12 - y) < 34;
    if (isUnder(this.commander)) return COMMANDER_TARGET_ID;
    return this.squad.find((unit) => unit.alive && isUnder(unit))?.instance.instanceId;
  }

  private syncSquadVisuals(mergedStars?: ReadonlyMap<string, StarLevel>): void {
    this.runState = {
      ...this.runState,
      roster: arrangeFormation(this.hasTempers ? giveTempers(this.runState.roster, TEMPER_CONFIG, Math.random) : this.runState.roster, UNIT_MAP, this.saveState.formation),
    };
    const deployed = this.runState.roster.filter((u) => u.deployed);
    const deployedIds = new Set(deployed.map((u) => u.instanceId));
    this.relicRules = collectRelicRules(this.runState.relics, RELIC_MAP);
    this.commander.canHeal = this.relicRules.commanderNoHeal <= 0;
    const synergies = this.computeSynergies();
    this.runEffects = collectRunEffects(
      this.runState.draftPickCounts,
      PROGRESSION_CONFIG.draftUpgrades,
      synergies,
      SYNERGIES,
      this.leader.effects,
      ...this.pathSteps.map(({ effects }) => effects),
    );
    this.twistSkills();
    const offsets = this.computeFormationOffsets(deployed);

    const existingById = new Map(this.squad.map((u) => [u.instance.instanceId, u]));
    const nextSquad: AutoUnit[] = [];

    // Destroy units no longer deployed
    for (const unit of this.squad) {
      if (!deployedIds.has(unit.instance.instanceId)) {
        unit.destroy();
      }
    }

    const playedMergeIds = new Set<string>();

    for (const inst of deployed) {
      const def = UNIT_MAP[inst.definitionId];
      if (!def) continue;
      const offset = offsets.get(inst.instanceId) ?? { x: 0, y: 34 };
      const stats = this.unitStats(inst, def, deployed, synergies);

      const look = this.dressUnit(def, inst.star);
      const existing = existingById.get(inst.instanceId);
      if (existing) {
        existing.syncUnitData(inst, stats, offset.x, offset.y);
        nextSquad.push(existing);
        const mergedStar = mergedStars?.get(inst.instanceId);
        if (mergedStar) {
          existing.playMergeVfx(mergedStar);
          playedMergeIds.add(inst.instanceId);
        }
      } else {
        const created = new AutoUnit(
          this,
          inst,
          look,
          stats,
          this.commander.x,
          this.commander.y,
          offset.x,
          offset.y,
        );
        nextSquad.push(created);
        const mergedStar = mergedStars?.get(inst.instanceId);
        if (mergedStar) {
          created.playMergeVfx(mergedStar);
          playedMergeIds.add(inst.instanceId);
        }
      }
    }

    for (const unit of nextSquad) {
      const worn = this.isFair ? NO_GEAR_EFFECTS : ancientEffects(this.saveState.inventory, unit.instance.instanceId, ITEM_TEMPLATE_MAP, LOOT_CONFIG);
      unit.gear = addEffects(unitEffects(unit.instance, GEAR_MAP, EVOLUTIONS), worn);
      unit.way = evolutionOf(unit.instance, EVOLUTIONS);
    }

    // Celebrate merges that occurred entirely on the bench over Commander
    if (mergedStars) {
      for (const [id, star] of mergedStars.entries()) {
        if (!playedMergeIds.has(id)) {
          this.playBenchMergeBurst(star);
        }
      }
    }

    this.squad = nextSquad;
    if (this.combat?.isActive) {
      this.combat.syncActiveSquad(this.squad);
    }
  }

  /** Copies went into a unit of three stars; with enough of them it wakes up. */
  private announceAwakening(event: MergeEvent): void {
    const { definitionId, resultInstanceId, awakening } = event;
    const { fed, needed, isAwake } = awakening!;
    const def = UNIT_MAP[definitionId]!;
    EventBus.emit('shop:merged', { event });
    EventBus.emit('world:toast', { text: t(isAwake ? 'awake.done' : 'awake.fed', { name: t(def.nameKey), fed, needed }), tone: 'loot' });
    const unit = this.squad.find(({ instance }) => instance.instanceId === resultInstanceId);
    const { x, y } = unit ?? this.commander;
    if (isAwake) this.note({ kind: 'awake', unitId: definitionId });
    if (!isAwake) return this.vfx.ring(x, y, 40, 0xfde68a, 420);
    sfx('dropLegendary');
    say(definitionId, 'cast', x);
    this.vfx.ring(x, y, 150, 0xfde68a, 900);
    this.vfx.helperArrive(x, y, hexColor(def.visual.accentColor));
    this.cameras.main.flash(260, 255, 244, 200);
  }

  private playBenchMergeBurst(newStar: StarLevel): void {
    const tint = newStar === 3 ? 0xf472b6 : 0xfbbf24;
    const ring = this.add
      .image(this.commander.x, this.commander.y, 'particle_ring')
      .setTint(tint)
      .setScale(0.5)
      .setAlpha(0.95)
      .setDepth(64);
    this.tweens.add({
      targets: ring,
      scale: 2.5,
      alpha: 0,
      duration: 500,
      onComplete: () => ring.destroy(),
    });
  }

  private handleShopBuy(slotIndex: number): void {
    if (this.runEnded || this.isDraftPaused || this.openEvent) return;
    const hired = this.runState.shop.slots.find((slot) => slot.slotIndex === slotIndex)?.unitId;
    const res = buyShopUnit({
      shop: this.runState.shop,
      slotIndex,
      gold: this.runState.gold,
      roster: this.runState.roster,
      unitDefs: UNIT_MAP,
      shopConfig: SHOP_CONFIG,
      idGenerator: () => `unit_${this.stage.id}_${this.nextUnitSeq++}`,
    });

    if (!res.ok) {
      const msgKey =
        res.reason === 'insufficient_gold'
          ? 'shop.err.insufficientGold'
          : res.reason === 'bench_full'
            ? 'shop.err.benchFull'
            : null;
      if (msgKey) {
        EventBus.emit('world:toast', { text: t(msgKey), tone: 'warning' });
      }
      return;
    }

    if (hired) say(hired, 'hire');
    const nextRoster = autoDeployUpToLimit(res.roster, this.runState.maxSquadSlots);
    this.runState = {
      ...this.runState,
      gold: res.gold,
      shop: res.shop,
      roster: nextRoster,
      gearBag: reclaimLostGear(this.runState.roster, nextRoster, this.runState.gearBag),
    };

    const mergedStars = new Map<string, StarLevel>();
    for (const evt of res.merges) {
      if (evt.awakening) {
        this.announceAwakening(evt);
        continue;
      }
      mergedStars.set(evt.resultInstanceId, evt.toStar);
      this.note({ kind: 'star', unitId: evt.definitionId, star: evt.toStar });
      EventBus.emit('shop:merged', { event: evt });
      const def = UNIT_MAP[evt.definitionId];
      EventBus.emit('world:toast', {
        text: t('shop.mergedToast', {
          name: def ? t(def.nameKey) : evt.definitionId,
          star: evt.toStar,
        }),
        tone: 'loot',
      });
    }
    if (res.merges.length > 0) this.hintFusion();

    if (res.merges.length === 0 && res.purchasedUnit) {
      const def = UNIT_MAP[res.purchasedUnit.definitionId];
      EventBus.emit('world:toast', {
        text: t('shop.boughtToast', {
          name: def ? t(def.nameKey) : res.purchasedUnit.definitionId,
        }),
        tone: 'info',
      });
    }

    this.syncSquadVisuals(mergedStars.size > 0 ? mergedStars : undefined);
    this.emitRunState();
  }

  private changeShop(shop: ShopState): void {
    if (this.runEnded) return;
    this.runState = { ...this.runState, shop };
    this.emitRunState();
  }

  private handleShopReroll(): void {
    if (this.runEnded || this.isDraftPaused || this.openEvent) return;
    const res = rerollShop(
      this.runState.shop,
      this.runState.gold,
      this.runState.runLevel,
      this.unitPool,
      SHOP_CONFIG,
      Math.random,
      this.runState.roster.map((unit) => unit.definitionId),
    );
    if (!res.ok) {
      const text = t(res.reason === 'all_locked' ? 'shop.err.allLocked' : 'shop.err.insufficientGold');
      EventBus.emit('world:toast', { text, tone: 'warning' });
      return;
    }
    this.runState = {
      ...this.runState,
      gold: res.gold,
      shop: res.shop,
    };
    this.emitRunState();
  }

  private handleToggleDeploy(unitId: string): void {
    if (this.runEnded || this.isDraftPaused || this.openEvent) return;
    const res = toggleUnitDeployment(
      this.runState.roster,
      unitId,
      this.runState.maxSquadSlots,
      SHOP_CONFIG.benchCapacity,
    );
    if (!res.ok) {
      const msgKey =
        res.reason === 'squad_full'
          ? 'shop.err.squadFull'
          : res.reason === 'bench_full'
            ? 'shop.err.benchFull'
            : res.reason === 'min_one_deployed'
              ? 'shop.err.minOne'
              : null;
      if (msgKey) {
        EventBus.emit('world:toast', { text: t(msgKey), tone: 'warning' });
      }
      return;
    }
    this.runState = { ...this.runState, roster: res.roster };
    this.syncSquadVisuals();
    this.emitRunState();
  }

  private handleSellUnit(unitId: string): void {
    if (this.runEnded || this.isDraftPaused || this.openEvent) return;
    const target = this.runState.roster.find((u) => u.instanceId === unitId);
    if (!target) return;

    const deployedCount = this.runState.roster.filter((u) => u.deployed).length;
    if (target.deployed && deployedCount <= 1 && this.runState.roster.length <= 1) {
      EventBus.emit('world:toast', { text: t('shop.err.minOne'), tone: 'warning' });
      return;
    }

    const res = sellUnit(this.runState.roster, unitId, UNIT_MAP, SHOP_CONFIG);
    if (!res.ok) return;

    const nextRoster = autoDeployUpToLimit(res.roster, this.runState.maxSquadSlots);
    this.runState = {
      ...this.runState,
      gold: this.runState.gold + res.refundGold,
      roster: nextRoster,
      gearBag: reclaimLostGear(this.runState.roster, nextRoster, this.runState.gearBag),
    };
    const def = UNIT_MAP[target.definitionId];
    EventBus.emit('world:toast', {
      text: t('shop.soldToast', {
        name: def ? t(def.nameKey) : target.definitionId,
        gold: res.refundGold,
      }),
      tone: 'loot',
    });
    this.syncSquadVisuals();
    this.emitRunState();
  }

  private computeSynergies(): SynergyStatus[] {
    return calculateSynergies(this.runState.roster, UNIT_MAP, SYNERGIES, this.relicRules.extraTraitCount);
  }

  /** Relics come before level-up cards when both are waiting. */
  private openRelicChoice(): boolean {
    if (this.pendingRelics <= 0 || this.runEnded) return false;
    const options = rollRelicOptions(RELICS, this.runState.relics, RELIC_CONFIG.optionsPerCamp, Math.random, RELIC_CONFIG.cursedPct);
    if (options.length === 0) {
      this.pendingRelics = 0;
      return false;
    }
    this.isDraftPaused = true;
    this.syncTweenPause();
    EventBus.emit('relic:opened', { options });
    return true;
  }

  private openPick(): boolean {
    const offers = this.runState.pick;
    if (!offers || this.runEnded) return false;
    this.isDraftPaused = true;
    this.syncTweenPause();
    EventBus.emit('pick:opened', { offers });
    return true;
  }

  private handlePick(unitId: string | null): void {
    const { pick, roster, maxSquadSlots, gold, gearBag } = this.runState;
    if (!pick) return;
    const offer = pick.find((entry) => entry.unitId === unitId);
    const joined = offer && recruitUnit(roster, offer.unitId, UNIT_MAP, SHOP_CONFIG, () => `unit_${this.stage.id}_${this.nextUnitSeq++}`);
    if (offer && joined) {
      const next = autoDeployUpToLimit(joined.roster, maxSquadSlots);
      this.runState = { ...this.runState, roster: next, gearBag: [...reclaimLostGear(roster, next, gearBag), offer.gearId] };
      this.announceMerges(joined.merges);
      EventBus.emit('world:toast', { text: t('event.joined', { name: t(UNIT_MAP[offer.unitId]!.nameKey) }), tone: 'loot' });
      say(offer.unitId, 'hire');
    } else {
      this.runState = { ...this.runState, gold: gold + ECONOMY_CONFIG.pick.goldInstead };
      sfx('coin');
    }
    this.runState = { ...this.runState, pick: undefined };
    this.syncSquadVisuals();
    this.emitRunState();
    this.openNextDraft();
  }

  private handleTrade(unitId: string): void {
    const { roster, trades = 0, maxSquadSlots, gearBag } = this.runState;
    if (this.runEnded || this.isDraftPaused || this.openEvent || this.combat.isActive || trades <= 0) return;
    const name = t(UNIT_MAP[roster.find(({ instanceId }) => instanceId === unitId)?.definitionId ?? '']?.nameKey ?? '');
    const done = tradeUnit(roster, unitId, this.unitPool, SHOP_CONFIG, Math.random);
    if (!done) return;
    const next = autoDeployUpToLimit(done.roster, maxSquadSlots);
    this.runState = { ...this.runState, roster: next, trades: trades - 1, gearBag: reclaimLostGear(roster, next, gearBag) };
    this.announceMerges(done.merges);
    EventBus.emit('world:toast', { text: t('shop.traded', { name, got: t(done.got.nameKey) }), tone: 'loot' });
    say(done.got.id, 'hire');
    this.syncSquadVisuals();
    this.emitRunState();
    if (this.openEvolution()) return;
  }

  /** Two heroes of two stars are together for the first time in this run. */
  private hintFusion(): void {
    const { roster, hasFused } = this.runState;
    if (hasFused || this.fusionHinted || this.isDuelGround || this.saveState.highestStageCleared < UNION_CONFIG.unlockStage) return;
    if (!roster.some(({ instanceId }) => fusionMates(roster, instanceId, UNION_CONFIG).length > 0)) return;
    this.fusionHinted = true;
    EventBus.emit('world:toast', { text: t('fusion.ready'), tone: 'loot' });
  }

  private announceMerges(merges: readonly MergeEvent[]): void {
    if (merges.length > 0) this.hintFusion();
    for (const event of merges) {
      if (event.awakening) this.announceAwakening(event);
      else {
        this.note({ kind: 'star', unitId: event.definitionId, star: event.toStar });
        EventBus.emit('shop:merged', { event });
      }
    }
  }

  private handleRelicSelected(relicId: string): void {
    const relic = RELIC_MAP[relicId];
    if (!relic || this.pendingRelics <= 0 || this.runState.relics.includes(relicId)) return;
    this.pendingRelics -= 1;
    const { rerollExtra = 0, extraSlots = 0 } = relic.rules;
    const { relics, shop, maxSquadSlots } = this.runState;
    this.runState = {
      ...this.runState,
      relics: [...relics, relicId],
      shop: { ...shop, rerollCost: shop.rerollCost + rerollExtra },
      maxSquadSlots: maxSquadSlots + extraSlots,
    };
    this.note({ kind: 'relic', relicId });
    EventBus.emit('world:toast', { text: t('relic.pickedToast', { name: t(relic.nameKey) }), tone: 'loot' });
    sfx('rareDrop');
    this.syncSquadVisuals();
    this.emitRunState();
    this.openNextDraft();
  }

  /** Two heroes become one, once per run and never in the middle of a fight. */
  private fuseUnits(keepId: string, giveId: string): void {
    const { roster, gearBag, hasFused, maxSquadSlots } = this.runState;
    if (hasFused || this.isDuelGround || this.runEnded || this.combat.isActive || this.saveState.highestStageCleared < UNION_CONFIG.unlockStage) return;
    const done = fuse(roster, keepId, giveId, GEAR_CONFIG.slotsPerUnit, UNION_CONFIG);
    if (!done) return;
    const [keep, give] = [keepId, giveId].map((id) => UNIT_MAP[roster.find(({ instanceId }) => instanceId === id)!.definitionId]!);
    this.runState = { ...this.runState, roster: autoDeployUpToLimit(done.roster, maxSquadSlots), gearBag: [...gearBag, ...done.spareGear], hasFused: true };
    this.note({ kind: 'fused', unitId: keep!.id, otherId: give!.id });
    this.syncSquadVisuals();
    this.emitRunState();
    EventBus.emit('world:toast', { text: t('fusion.done', { keep: t(keep!.nameKey), give: t(give!.nameKey) }), tone: 'loot' });
    sfx('dropLegendary');
    say(keep!.id, 'cast');
    const { x, y } = this.squad.find(({ instance }) => instance.instanceId === keepId) ?? this.commander;
    this.vfx.ring(x, y, 150, hexColor(give!.visual.accentColor), 900);
    this.vfx.helperArrive(x, y, hexColor(keep!.visual.accentColor));
  }

  /** A unit that has just reached 3 stars chooses its way before anything else happens. */
  private openEvolution(): boolean {
    const unit = this.isDuelGround || this.runEnded ? null : nextToEvolve(this.runState.roster, EVOLUTIONS);
    if (!unit) return false;
    this.isDraftPaused = true;
    this.syncTweenPause();
    EventBus.emit('evolution:opened', { unit });
    return true;
  }

  private handleEvolutionSelected(unitId: string, wayId: string): void {
    const roster = chooseEvolution(this.runState.roster, unitId, wayId, EVOLUTIONS);
    const unit = roster.find(({ instanceId }) => instanceId === unitId);
    if (!this.isDraftPaused || !unit || unit.evolution !== wayId) return;
    this.runState = { ...this.runState, roster };
    const { nameKey } = UNIT_MAP[unit.definitionId]!;
    const name = t(`evolution.${unit.definitionId}.${wayId}.name`);
    EventBus.emit('world:toast', { text: t('evolution.done', { unit: t(nameKey), name }), tone: 'loot' });
    sfx('rareDrop');
    this.syncSquadVisuals(new Map([[unitId, 3]]));
    this.emitRunState();
    this.openNextDraft();
  }

  /** The Commander gets up once per run. Returns the share of health to stand up with. */
  private usePhoenix(): number {
    const pct = this.relicRules.commanderRevivePct;
    if (pct <= 0 || this.phoenixUsed) return 0;
    this.phoenixUsed = true;
    this.vfx.helperArrive(this.commander.x, this.commander.y, 0xfb923c);
    this.vfx.rise(this.commander.x, this.commander.y, 60, [0xf97316, 0xfbbf24, 0xef4444], 26);
    EventBus.emit('world:toast', { text: t('relic.phoenix'), tone: 'heal' });
    return pct;
  }

  private goldWorth(amount: number): number {
    return Math.round(amount * (1 + (this.relicRules.goldPct + (this.rule?.goldPct ?? 0)) / 100));
  }

  private openNextDraft(): void {
    if (this.openEvolution() || this.openPick() || this.openRelicChoice()) return;
    if (this.pendingDraftLevels <= 0 || this.runEnded) {
      this.isDraftPaused = false;
      this.syncTweenPause();
      EventBus.emit('draft:closed');
      return;
    }

    const options = generateDraftOptions(this.runState, this.skills, {
      ...PROGRESSION_CONFIG,
      maxSquadSlotsCap: this.rule?.maxSlots ?? PROGRESSION_CONFIG.maxSquadSlotsCap,
    });
    if (options.length === 0) {
      this.pendingDraftLevels = 0;
      this.isDraftPaused = false;
      this.syncTweenPause();
      EventBus.emit('draft:closed');
      return;
    }

    this.isDraftPaused = true;
    this.syncTweenPause();
    EventBus.emit('draft:opened', { options });
  }

  private handleDraftSelected(option: DraftOption): void {
    this.runState = applyDraftOption(this.runState, option);
    if (option.kind === 'max_slots') {
      this.runState = {
        ...this.runState,
        roster: autoDeployUpToLimit(this.runState.roster, this.runState.maxSquadSlots),
      };
    }

    EventBus.emit('world:toast', {
      text: t('draft.pickedToast', { name: t(option.nameKey) }),
      tone: 'heal',
    });

    this.pendingDraftLevels = Math.max(0, this.pendingDraftLevels - 1);
    this.syncSquadVisuals();
    this.emitRunState();

    this.openNextDraft();
  }

  /** `strength` is how much stronger than usual for the stage; the tower scales by floor alone. */
  private enemyScaling(strength: number, tierMult = this.tierMods.enemyStatMult): EnemyScaling {
    const floor = this.towerFloor;
    return {
      stat: floor ? floor.statScale : this.stage.enemyStatScale * strength * tierMult * (1 + (this.rule?.enemyStatPct ?? 0) / 100),
      reward: floor ? 1 + (floor.floor * TOWER_CONFIG.runRewardPctPerFloor) / 100 : this.stage.enemyStatScale,
      attackSpeedPct: this.tierMods.enemyAttackSpeedPct + (floor?.attackSpeedPct ?? 0) + (this.rule?.enemyAttackSpeedPct ?? 0),
      cooldownPct: this.tierMods.bossCooldownPct,
    };
  }

  private get lootStage(): number {
    if (this.towerFloor) return 1 + Math.floor(this.towerFloor.floor / TOWER_CONFIG.floorsPerLootStage);
    return this.stage.index + this.tierMods.lootStageBonus;
  }

  private prepareSiege(config: SiegeConfig): void {
    this.runState = { ...this.runState, siege: this.runState.siege ?? startSiege(config) };
    this.siege = new SiegeDirector(
      {
        scene: this,
        progress: () => this.runState.siege!,
        store: (siege, gold) => {
          this.runState.siege = siege;
          if (gold === undefined || gold === this.runState.gold) return;
          this.runState = { ...this.runState, gold };
          this.emitRunState();
        },
        gold: () => this.runState.gold,
        beaten: () => this.runState.clearedCampIds.length,
        isFighting: () => this.combat.isActive || this.bossIntro !== null,
        startWave: () => this.startSiegeWave(),
      },
      this.stage,
      config,
      config.gate.hp * this.enemyScaling(1).stat,
    );
  }

  /** Calls the Commander back to the gate and lets the next wave, or the boss, come down the road. */
  private startSiegeWave(): void {
    const { siege, stage } = this;
    if (!siege) return;
    const { boss, spawnPoint } = stage;
    if (Math.hypot(this.commander.x - boss.x, this.commander.y - boss.y) > boss.aggroRadius) {
      this.commander.container.setPosition(spawnPoint.x, spawnPoint.y);
      if (!look().calm) this.cameras.main.flash(260, 200, 225, 255);
    }
    const index = this.runState.clearedCampIds.length;
    const def = stage.camps[index];
    if (!def) {
      this.spawnBossZone(boss.archetypeId);
      this.startBossIntro();
      return;
    }
    const scaling = this.campScaling(index);
    const [first, ...later] = this.siegeGroups(def).map((group) => ({
      size: group.reduce((sum, { count }) => sum + count, 0),
      spawn: () => this.marchIn(group, scaling),
    }));
    this.startCampCombat(
      { def, enemies: first!.spawn() },
      { gate: siege.gate, groupGapSec: stage.siege!.groupGapSec, groups: later },
    );
  }

  /** Longer fights on the way through the first stages, unless the player wants the short ones. */
  private get waves(): WavesConfig['stages'][string] | null {
    return this.canAnswer && this.saveState.settings.epic && this.tier <= WAVES_CONFIG.maxTier ? (WAVES_CONFIG.stages[this.stage.id] ?? null) : null;
  }

  private get heatConfig(): AnswerConfig['heat'] {
    return this.waves ? WAVES_CONFIG.heat : ANSWER_CONFIG.heat;
  }

  private laterGroups(campId: string): CampEnemySpawn[][] {
    if (!this.waves) return [];
    return laterWaves(this.stage.id, this.stage.camps.findIndex(({ id }) => id === campId), this.tier, WAVES_CONFIG);
  }

  /** The groups that come running while the first one is being fought. The very last is led by a big one. */
  private wavesFor(def: CampDefinition): SiegeFight | undefined {
    const later = this.laterGroups(def.id);
    if (later.length === 0) return undefined;
    const { mutation: _mutation, ...scaling } = this.campScaling(this.stage.camps.findIndex(({ id }) => id === def.id));
    const { leader, payPct, entryPx, gapSec } = WAVES_CONFIG;
    return {
      groupGapSec: gapSec,
      groups: later.map((group, wave) => ({
        size: foesIn(group),
        spawn: () => {
          const who = group.flatMap(({ archetypeId, count }) => Array.from({ length: count }, () => ENEMY_MAP[archetypeId]!));
          return who.map((arch, i) => {
            const leads = i === 0 && wave === later.length - 1;
            const x = Phaser.Math.Clamp(def.x + (i - (who.length - 1) / 2) * MARCH_GAP, 40, this.stage.mapWidth - 40);
            const y = Math.max(40, def.y - entryPx + (i % 2) * 26);
            const foe = this.meet(arch, x, y, leads ? { ...scaling, stat: scaling.stat * pctMult(leader.statPct) } : scaling, i * 1.4, false);
            foe.goldReward = Math.max(1, Math.round((foe.goldReward * payPct) / 100));
            foe.expReward = Math.max(1, Math.round((foe.expReward * payPct) / 100));
            if (leads) {
              foe.lead(leader.size);
              foe.callOut(t('wave.leader'), '#fcd34d');
            }
            this.vfx.puff(x, y, 40, hexColor(arch.color), 320);
            return foe;
          });
        },
      })),
    };
  }

  private siegeGroups(def: CampDefinition): CampEnemySpawn[][] {
    return waveGroups({ ...def, enemies: [...this.answersOf(def)] }, [
      ...(def.id === this.eliteCampId || this.rule?.allElite ? [{ archetypeId: this.stage.elite.archetypeId, count: 1 }] : []),
      ...(this.rule?.extraEnemies ? [{ archetypeId: def.enemies[0]!.archetypeId, count: this.rule.extraEnemies }] : []),
    ]);
  }

  private campScaling(index: number): EnemyScaling {
    const heat = this.canAnswer ? heatStat(this.runState.heat, this.heatConfig) : 1;
    const plain = this.enemyScaling(campStrength(index, this.stage.camps.length, this.stage.campRamp), campTierMult(this.tier, index, this.stage.camps.length, TIER_CONFIG));
    const { statPct, goldPct } = ROUTE_CONFIG.hard;
    const isHard = this.isHardCamp(index);
    const scaling = { ...plain, stat: plain.stat * heat * (isHard ? pctMult(statPct) : 1), reward: Math.max(1, plain.reward) * (this.isRegion ? 1 : heat) * (isHard ? pctMult(goldPct) : 1) };
    const mutation = this.mutationOf(this.stage.camps[index]?.id);
    return mutation ? { ...scaling, reward: Math.max(1, scaling.reward) * (1 + MUTATION_CONFIG.goldPct / 100), mutation } : scaling;
  }

  private isHardCamp(index: number): boolean {
    return this.runState.route?.some(({ kind, after }) => kind === 'hard' && after === index) === true;
  }

  /** What the player chose to meet on the way, once enough camps are won. Events come by themselves. */
  private passStops(def: CampDefinition): void {
    const { hard, shop, rest } = ROUTE_CONFIG;
    const { x, y } = this.commander;
    if (this.isHardCamp(this.stage.camps.indexOf(def))) {
      this.pendingRelics += hard.relics;
      this.dropFragments(hard.fragments, def.x, def.y);
      EventBus.emit('world:toast', { text: t('route.hard.won'), tone: 'loot' });
    }
    for (const { kind } of this.runState.route?.filter(({ after }) => after === this.runState.clearedCampIds.length) ?? []) {
      if (kind === 'shop') {
        const { gold, shop: offers } = this.runState;
        this.runState = { ...this.runState, gold: gold + shop.gold, shop: { ...offers, freeRerolls: (offers.freeRerolls ?? 0) + shop.freeRerolls } };
        EventBus.emit('world:toast', { text: t('route.shop.here', { count: shop.freeRerolls, gold: shop.gold }), tone: 'loot' });
        sfx('coin');
      }
      if (kind === 'rest') {
        this.runState = { ...this.runState, squadBuffs: mergeStatModifiers(this.runState.squadBuffs, rest.squad) };
        this.syncSquadVisuals();
        this.commander.heal((this.commander.maxHp * rest.healPct) / 100);
        for (const unit of this.squad) unit.heal((unit.maxHp * rest.healPct) / 100);
        this.vfx.rise(x, y, 90, [0xfbbf24, 0xfb923c, 0xfef3c7], 26);
        EventBus.emit('world:toast', { text: t('route.rest.here', { pct: rest.squad.hpPct ?? 0 }), tone: 'heal' });
      }
    }
  }

  private mutationOf(campId: string | undefined): MutationDefinition | undefined {
    return this.mutated && this.mutated.campId === campId ? MUTATION_MAP[this.mutated.mutationId] : undefined;
  }

  private handleTap(x?: number, y?: number): void {
    if (this.isPuzzle) return;
    if (this.combat.isActive && !this.isPaused && !this.runEnded) this.combat.tapParry();
    else if (x !== undefined && y !== undefined) {
      if (!this.isPaused && !this.runEnded && this.signs.isWagonAt(x, y)) EventBus.emit('shop:visited', {});
      else {
        const own = this.ownAt(x, y);
        if (own) this.openStats(own);
        else this.scoutAt(x, y);
      }
    }
  }

  /** Tapping a camp that can be seen shows what waits there. */
  private scoutAt(x: number, y: number): void {
    if (this.runEnded || this.bossIntro || this.isPaused || this.combat.isActive || this.siege || this.towerFloor || this.isDuelGround) return;
    const isTapped = (at: { x: number; y: number; aggroRadius: number }) => Math.hypot(at.x - x, at.y - y) <= at.aggroRadius && this.fog.isExplored(at.x, at.y);
    const camp = this.camps.find(({ cleared, def }) => !cleared && isTapped(def));
    if (camp) this.openScout(camp.name, [[...camp.enemies, ...this.reflectionsFor(camp.def)], ...this.sketch(this.laterGroups(camp.def.id), this.campScaling(this.stage.camps.findIndex(({ id }) => id === camp.def.id)).stat)], this.mutationOf(camp.def.id), camp.def.mirror, this.runState.answers?.[camp.def.id], camp.def.id);
    else {
      const boss = [this.secretZone, this.bossZone].find((zone) => zone && !zone.defeated && isTapped(zone));
      if (boss) this.openScout(boss.name, [[boss.enemy]]);
    }
  }

  private sketch(groups: ReadonlyArray<readonly CampEnemySpawn[]>, stat: number) {
    return groups.map((group) =>
      group.flatMap(({ archetypeId, count }) => {
        const archetype = ENEMY_MAP[archetypeId]!;
        const { hp, atk, def, attackSpeed } = archetype;
        return Array.from({ length: count }, () => ({ archetype, hp: hp * stat, atk: atk * stat, def: def * stat, attackSpeed }));
      }),
    );
  }

  /** The same for the next wave of a siege. */
  private scoutWave(): void {
    if (!this.siege || this.runEnded || this.bossIntro || this.isPaused || this.combat.isActive) return;
    const { camps, boss, bossStatMult } = this.stage;
    const index = this.runState.clearedCampIds.length;
    const def = camps[index];
    const groups = def ? this.siegeGroups(def) : [[{ archetypeId: boss.archetypeId, count: 1 }]];
    const { stat } = def ? this.campScaling(index) : this.enemyScaling(bossStatMult);
    const enemies = this.sketch(groups, stat);
    this.openScout(def ? t('siege.wave', { wave: index + 1, total: camps.length }) : t('siege.boss'), enemies, this.mutationOf(def?.id), undefined, def && this.runState.answers?.[def.id]);
  }

  /** Groups that come one after the other are only as hard as the hardest of them. */
  private openScout(title: string, groups: ReadonlyArray<ReadonlyArray<Pick<Enemy, 'archetype' | 'hp' | 'atk' | 'def' | 'attackSpeed'>>>, mutation?: MutationDefinition, mirror?: number, habit?: HabitId, campId?: string): void {
    for (const camp of this.camps) camp.label.setText(camp.name);
    const squad = this.squad.map(({ effectiveStats }) => effectiveStats);
    const hardest = [...groups].sort((a, b) => fightPower(b) - fightPower(a))[0]!;
    const threat = mutation ? MUTATION_CONFIG.dangerMult : 1;
    const known = Object.entries(this.runState.wary ?? {})
      .filter(([id]) => this.runState.roster.some(({ definitionId }) => definitionId === id))
      .map(([unitId, pct]) => ({ unitId, pct }))
      .sort((a, b) => b.pct - a.pct);
    const rating = rateFight(hardest.map((foe) => ({ hp: foe.hp * threat, atk: foe.atk * threat, def: foe.def, attackSpeed: foe.attackSpeed })), squad, SCOUTING_CONFIG);
    EventBus.emit('scout:opened', {
      report: {
        title,
        ...(campId && this.canAnswer && { wagers: { campId, offers: offerWagers(this.layoutSeed, campId, rating, WAGER_CONFIG) } }),
        enemies: countSpawns(groups.flat().filter(({ archetype }) => ENEMY_MAP[archetype.id]).map(({ archetype }) => ({ archetypeId: archetype.id, count: 1 }))),
        rating,
        mutationId: mutation?.id,
        mirror,
        habit,
        ...(known.length > 0 && { wary: known }),
        ...(this.canAnswer && this.runState.heat && { heatPct: this.runState.heat * this.heatConfig.statPct }),
      },
    });
  }

  /** Gold on how the next fight at this camp goes; one bet at a time. */
  private placeWager(offer: GameEvents['wager:requested']): void {
    const { gold, wager, clearedCampIds } = this.runState;
    const stake = stakeFor(gold, clearedCampIds.length, WAGER_CONFIG);
    if (stake === null || wager || !this.canAnswer || this.runEnded || this.combat.isActive || clearedCampIds.includes(offer.campId)) return;
    this.runState = { ...this.runState, gold: gold - stake, wager: { ...offer, stake } };
    sfx('coin');
    this.emitRunState();
  }

  private note(beat: RunBeat): void {
    this.runState = { ...this.runState, diary: [...(this.runState.diary ?? []), beat] };
  }

  /** Keeps an eye on what the bet is about, and on how close the fight gets. */
  private watchWager(): void {
    const { wager } = this.runState;
    if (!this.combat.isActive) return;
    this.lowestHpPct = Math.min(this.lowestHpPct, (this.commander.hp / this.commander.maxHp) * 100);
    if (!wager) return;
    const left = Math.max(0, Math.ceil((wager.seconds ?? 0) - this.fightSec));
    if (wager.kind !== 'fast' || left === this.wagerLeft) return;
    this.wagerLeft = left;
    EventBus.emit('wager:updated', { left });
  }

  private noteFight({ enemies }: CampDefinition, fallen: number): void {
    const best = [...this.lastRows].filter(({ definitionId }) => UNIT_MAP[definitionId]).sort((a, b) => b.dealt - a.dealt)[0];
    const hardest = [...enemies].sort((a, b) => (ENEMY_MAP[b.archetypeId]?.hp ?? 0) - (ENEMY_MAP[a.archetypeId]?.hp ?? 0))[0];
    const heroId = best?.definitionId ?? this.runState.roster[0]?.definitionId;
    if (!heroId || !hardest) return;
    this.note({ kind: 'fight', camp: this.runState.clearedCampIds.length, lowPct: Math.round(this.lowestHpPct), fallen, heroId, foeId: hardest.archetypeId });
  }

  private payWager(campId: string, fallen: number): void {
    const { wager, gold } = this.runState;
    const facts = { victory: true, seconds: this.fightSec, fallen, lowestHpPct: this.lowestHpPct, skillsUsed: this.skillsInFight };
    const paid = settleWager(wager, campId, facts, WAGER_CONFIG);
    if (!wager || !paid) return;
    this.runState = { ...this.runState, wager: undefined, gold: gold + paid.gold };
    EventBus.emit('world:toast', { text: t(paid.won ? 'wager.won' : 'wager.lost', { gold: paid.won ? wagerPrize(wager, WAGER_CONFIG) : wager.stake }), tone: paid.won ? 'loot' : 'warning' });
    sfx(paid.won ? 'chest' : 'curse');
    if (paid.won) this.note({ kind: 'wager', gold: wagerPrize(wager, WAGER_CONFIG) });
  }

  /** A group of enemies at the far end of the field, side by side. */
  private marchIn(group: readonly CampEnemySpawn[], scaling: EnemyScaling): Enemy[] {
    const { boss } = this.stage;
    const who = group.flatMap(({ archetypeId, count }) => Array.from({ length: count }, () => ENEMY_MAP[archetypeId]).flatMap((arch) => arch ?? []));
    return who.map((arch, i) => {
      const x = boss.x + (i - (who.length - 1) / 2) * MARCH_GAP;
      return this.meet(arch, x, boss.y - MARCH_FROM + (i % 2) * 26, scaling, i * 1.4, false);
    });
  }

  private spawnCamps(): void {
    this.nemesisCampId =
      this.canAnswer && ENEMY_MAP[this.saveState.nemesis?.archetypeId ?? '']
        ? nemesisCamp(this.stage, [this.eliteCampId, this.mutated?.campId], createSeededRng(this.layoutSeed ^ NEMESIS_SALT), NEMESIS_CONFIG)
        : null;
    this.stage.camps.forEach((def, index) => {
      this.spawnCamp(def, index);
    });
  }

  /** Only on the way through the stages: everywhere else the map is the same for everyone, or has rules of its own. */
  private get canAnswer(): boolean {
    return !this.runState.tower && !this.isDuelGround && !this.workshop && !this.first && !this.quick && !this.challenge && !this.journey;
  }

  /** The foes nearby hear how the fight went, and send for somebody who can deal with it. */
  private prepareAnswers(from: { x: number; y: number }): void {
    if (!this.canAnswer) return;
    const { answers = {}, given = [], clearedCampIds } = this.runState;
    const gone = this.camps.filter(({ cleared }) => cleared).map(({ def }) => def.id);
    const taken = this.lastRows.reduce((sum, row) => sum + row.taken, 0);
    const health = this.squad.reduce((sum, { maxHp }) => sum + maxHp, this.commander.maxHp);
    const isWary = this.stage.index >= ANSWER_CONFIG.fromStage;
    if (isWary || this.waves) this.runState = { ...this.runState, heat: heatAfter(this.runState.heat ?? 0, (100 * taken) / health, this.heatConfig) };
    if (isWary) this.growWary();
    const camps = campsToAnswer(this.stage, [...clearedCampIds, ...gone], answers, from, ANSWER_CONFIG);
    const habit = answerTo(habitsOf(this.lastRows, this.squad.map(({ effectiveStats }) => effectiveStats), ANSWER_CONFIG), given);
    const isHot = (this.runState.heat ?? 0) > 0;
    if ((!habit && !isHot) || camps.length === 0) return;
    if (habit) this.runState = { ...this.runState, answers: { ...answers, ...Object.fromEntries(camps.map((id) => [id, habit])) }, given: [...given, habit] };
    for (const id of camps) {
      const at = this.camps.findIndex(({ def, inAggro }) => def.id === id && !inAggro);
      const camp = this.camps[at];
      if (!camp) continue;
      camp.ring.destroy();
      camp.label.destroy();
      for (const enemy of camp.enemies) enemy.destroy();
      this.spawnCamp(camp.def, this.stage.camps.indexOf(camp.def));
      this.camps.splice(at, 1, this.camps.pop()!);
    }
    if (habit) EventBus.emit('world:toast', { text: t(this.siege ? `answer.${habit}` : 'answer.toast'), tone: 'warning' });
  }

  /** Whoever wins every fight alone is soon known everywhere. */
  private growWary(): void {
    const before = this.runState.wary ?? {};
    const awake = new Set(this.runState.roster.filter((unit) => hasWoken(unit, UNIT_MAP, SHOP_CONFIG.awakening)).map(({ definitionId }) => definitionId));
    const wary = waryAfter(before, this.lastRows, (id) => awake.has(id), waryMost(this.runState.tier, ANSWER_CONFIG.wary), ANSWER_CONFIG.wary);
    this.runState = { ...this.runState, wary };
    const { tellFrom } = ANSWER_CONFIG.wary;
    const [news] = Object.entries(wary).filter(([id, pct]) => pct >= tellFrom && (before[id] ?? 0) < tellFrom);
    if (news) EventBus.emit('world:toast', { text: t('answer.wary.toast', { name: t(UNIT_MAP[news[0]]!.nameKey), pct: news[1] }), tone: 'warning' });
  }

  private answersOf(def: CampDefinition): readonly CampEnemySpawn[] {
    return withAnswer(def.enemies, this.runState.answers?.[def.id], ANSWER_CONFIG);
  }

  private spawnCamp(def: CampDefinition, index: number): void {
    const hasElite = def.id === this.eliteCampId || this.rule?.allElite === true;
    const ring = this.add.circle(def.x, def.y, def.aggroRadius * pctMult(this.weather.aggroPct), hasElite ? 0xfbbf24 : 0xef4444, 0.05).setDepth(8);
    ring.setStrokeStyle(2, hasElite ? 0xfbbf24 : 0xf87171, hasElite ? 0.6 : 0.32);
    const mutation = this.mutationOf(def.id);
    if (mutation) ring.setFillStyle(hexColor(mutation.color), 0.08).setStrokeStyle(2, hexColor(mutation.color), 0.75);

    const plainName = t(this.towerFloor ? 'tower.floor' : hasElite ? 'world.camp.elite' : 'world.camp.label', {
      num: index + 1,
      floor: index + 1,
    });
    const mark = (this.isHardCamp(index) ? ' ★' : '') + (this.runState.answers?.[def.id] ? ' !' : '');
    const isRevenge = def.id === this.nemesisCampId && !this.runState.clearedCampIds.includes(def.id) && this.saveState.nemesis !== null;
    const name = isRevenge ? t('nemesis.camp', { camp: plainName }) : (mutation ? `${plainName} · ${t(`mutation.${mutation.id}.name`)}` : plainName) + mark;
    const label = this.add
      .text(def.x, def.y - def.aggroRadius + 18, this.towerFloor ? name : t('scout.hint', { name }), worldText(12, '#fca5a5'))
      .setOrigin(0.5)
      .setDepth(26);

    const enemies: Enemy[] = [];
    const scaling = this.campScaling(index);
    let spawnIdx = 0;
    const extra = this.rule?.extraEnemies ?? 0;
    const crowd = extra > 0 ? [{ archetypeId: def.enemies[0]!.archetypeId, count: extra }] : [];
    const own = this.answersOf(def);
    const groups = hasElite ? [...own, ...crowd, { archetypeId: this.stage.elite.archetypeId, count: 1 }] : [...own, ...crowd];
    for (const group of groups) {
      const arch = ENEMY_MAP[group.archetypeId];
      if (!arch) continue;
      for (let i = 0; i < group.count; i += 1) {
        const angle = spawnIdx * 2.1;
        const dist = 28 + (spawnIdx % 2) * 18;
        const ex = def.x + Math.cos(angle) * dist;
        const ey = def.y + Math.sin(angle) * dist;
        const enemy = this.meet(arch, ex, ey, scaling, spawnIdx * 1.4, false);
        enemies.push(enemy);
        spawnIdx += 1;
      }
    }

    const { nemesis } = this.saveState;
    const known = isRevenge && nemesis && ENEMY_MAP[nemesis.archetypeId];
    if (known) {
      const foe = this.meet(known, def.x, def.y - 34, { ...scaling, stat: scaling.stat * nemesisStat(nemesis.level, NEMESIS_CONFIG) }, spawnIdx * 1.4, false);
      foe.becomeNemesis(nemesis, nemesisName(nemesis));
      enemies.push(foe);
      ring.setFillStyle(0xdc2626, 0.09).setStrokeStyle(3, 0xdc2626, 0.8);
    }

    this.camps.push({
      def,
      name,
      ring,
      label,
      enemies,
      cleared: false,
      inAggro: false,
    });
  }

  /** Fills the arena with the next floor and starts the fight at once. */
  private enterTowerFloor(hard: boolean): void {
    const { tower } = this.runState;
    if (!tower || tower.fighting || this.runEnded || this.isPaused) return;
    for (const camp of this.camps) {
      camp.ring.destroy();
      camp.label.destroy();
      for (const enemy of camp.enemies) enemy.destroy();
    }
    this.camps = [];
    this.bossZone?.enemy.destroy();
    this.bossZone?.dangerRing.destroy();
    this.bossZone = null;
    this.secretZone = null;
    this.stillSec = 0;

    const tookDoor = hard && Boolean(tower.door);
    const floor = buildTowerFloor(tower.floor, TOWER_CONFIG, Math.random, tookDoor ? tower.door!.riskId : null);
    this.towerFloor = floor;
    this.runState = { ...this.runState, tower: { ...tower, fighting: true, tookDoor } };
    this.emitRunState();
    this.commander.container.setPosition(this.stage.spawnPoint.x, this.stage.spawnPoint.y);
    this.cameras.main.flash(260, 7, 13, 22);
    const { boss } = this.stage;
    if (floor.bossId) {
      this.spawnBossZone(floor.bossId);
      this.startBossIntro();
      return;
    }
    this.spawnCamp({ ...boss, id: `tower_${tower.floor}`, enemies: floor.enemies, lootChance: 0 }, tower.floor - 1);
    this.startCampCombat(this.camps[0]!);
  }

  private clearTowerFloor(tower: TowerProgress): void {
    const { floor } = tower;
    const { boss } = this.stage;
    const reward = towerFloorReward(floor, TOWER_CONFIG);
    if (this.bossZone) {
      this.bossZone.defeated = true;
      this.bossZone.dangerRing.setVisible(false);
      this.dropItem(
        this.rollItem(TOWER_CONFIG.itemMinRarityOnBoss),
        boss.x,
        boss.y,
      );
    }
    for (const camp of this.camps) {
      camp.cleared = true;
      camp.ring.setVisible(false);
      camp.label.setVisible(false);
    }
    const next = floor + 1;
    const maxSquadSlots = slotsAfterFloor(floor, this.runState.maxSquadSlots, TOWER_CONFIG, PROGRESSION_CONFIG);
    const hasNewSlot = maxSquadSlots > this.runState.maxSquadSlots;
    this.runState = {
      ...this.runState,
      maxSquadSlots,
      roster: hasNewSlot ? autoDeployUpToLimit(this.runState.roster, maxSquadSlots) : this.runState.roster,
      shop: { ...this.runState.shop, rerolls: 0 },
      tower: {
        ...tower,
        floor: next,
        bossId: buildTowerFloor(next, TOWER_CONFIG, Math.random).bossId,
        fighting: false,
        door: rollDoor(next, TOWER_CONFIG, Math.random),
        tookDoor: false,
        gold: tower.gold + reward.gold,
        exp: tower.exp + reward.exp,
      },
    };
    this.commander.heal((this.commander.maxHp * TOWER_CONFIG.healPct) / 100);
    for (const unit of this.squad) unit.heal((unit.maxHp * TOWER_CONFIG.healPct) / 100);
    this.dropFragments(GEAR_CONFIG.fragmentsPerCamp, boss.x, boss.y);
    if (floor % TOWER_CONFIG.relicEvery === 0) this.pendingRelics += 1;
    if (tower.tookDoor && tower.door) this.givePrize(tower.door.prizeId, floor);
    if (this.pendingRelics > 0 || this.pendingDraftLevels > 0) {
      this.time.delayedCall(700, () => {
        if (!this.isDraftPaused) this.openNextDraft();
      });
    }
    this.cheer();
    EventBus.emit('tower:floorCleared', { floor });
    EventBus.emit('world:toast', { text: t('tower.cleared', { floor, ...reward }), tone: 'heal' });
    if (hasNewSlot) {
      this.syncSquadVisuals();
      EventBus.emit('world:toast', { text: t('tower.slot', { slots: maxSquadSlots }), tone: 'loot' });
    }
    if (floor > tower.bestBefore) EventBus.emit('world:toast', { text: t('tower.record', { floor }), tone: 'loot' });
    this.emitRunState();
  }

  /** What was promised behind the hard door. */
  private givePrize(id: TowerPrize['id'], floor: number): void {
    const prize = TOWER_CONFIG.doors.prizes.find((entry) => entry.id === id);
    if (!prize) return;
    const { x, y } = this.stage.boss;
    const gold = prizeGold(prize, floor);
    if (id === 'gold') this.lootDrops.push(new LootDrop(this, { kind: 'gold', x, y, amount: gold }));
    if (id === 'relic') this.pendingRelics += 1;
    if (id === 'draft') this.pendingDraftLevels += 1;
    if (id === 'item') {
      this.dropItem(
        this.rollItem(prize.minRarity),
        x,
        y,
      );
    }
    if (prize.healPct) {
      this.commander.heal((this.commander.maxHp * prize.healPct) / 100);
      for (const unit of this.squad) unit.heal((unit.maxHp * prize.healPct) / 100);
    }
    EventBus.emit('world:toast', { text: t('tower.door.won', { prize: t(`tower.prize.${id}`, { gold }) }), tone: 'loot' });
  }

  private spawnChests(): void {
    for (const def of this.stage.chests) {
      const glow = this.add
        .circle(def.x, def.y, 26, def.locked ? 0x94a3b8 : 0xfbbf24, 0.16)
        .setDepth(12);
      const texKey = def.locked ? 'world_chest_locked' : 'world_chest_closed';
      const sprite = this.add.image(def.x, def.y, texKey).setDisplaySize(38, 38).setDepth(24);

      this.chests.push({
        def,
        sprite,
        glow,
        opened: false,
        locked: def.locked,
        lockedWarnCooldown: 0,
      });
    }
  }

  private spawnShrines(): void {
    for (const def of this.stage.shrines) {
      const ring = this.add.circle(def.x, def.y, 44, 0x10b981, 0.12).setDepth(10);
      ring.setStrokeStyle(2, 0x34d399, 0.65);

      const sprite = this.add.image(def.x, def.y, 'world_shrine').setDisplaySize(46, 46).setDepth(24);
      const cooldownGraphics = this.add.graphics().setDepth(25);

      this.shrines.push({
        def,
        sprite,
        ring,
        cooldownGraphics,
        remainingCooldown: 0,
        warnCooldown: 0,
      });
    }
  }

  private spawnWorldEvents(): void {
    for (const point of this.eventPoints) this.placeWorldEvent(point);
  }

  private placeWorldEvent(point: WorldEventPoint): void {
    const def = WORLD_EVENT_MAP[point.eventId];
    if (!def) return;
    const color = Phaser.Display.Color.HexStringToColor(def.color).color;
    const ring = this.add.circle(point.x, point.y + 8, 40, color, 0.16).setDepth(10);
    ring.setStrokeStyle(2, color, 0.7);
    const sprite = this.add.image(point.x, point.y - 6, `event_${def.id}`).setDisplaySize(64, 64).setDepth(24);
    const label = this.add
      .text(point.x, point.y - 52, t(def.nameKey), worldText(11, def.color))
      .setOrigin(0.5)
      .setDepth(26);
    this.worldEvents.push({ point, def, ring, sprite, label, resolved: false, waitForExit: false });
  }

  private updateWorldEvents(): void {
    for (const event of this.worldEvents) {
      if (event.resolved) continue;
      event.ring.setScale(1 + Math.sin(this.worldTime * 2.6) * 0.08);

      const dist = Math.hypot(this.commander.x - event.point.x, this.commander.y - event.point.y);
      if (event.waitForExit) {
        if (dist > 80) event.waitForExit = false;
        continue;
      }
      if (dist > 46 || this.combat.isActive || this.isPaused) continue;

      this.openEvent = event;
      this.syncTweenPause();
      this.emitTelemetry(null, false);
      EventBus.emit('event:opened', { eventId: event.def.id });
    }
  }

  private handleEventChoice(choiceId: string): void {
    const event = this.openEvent;
    const choice = event?.def.choices.find((entry) => entry.id === choiceId);
    if (!event || !choice) return;
    const hpPct = (this.commander.hp / Math.max(1, this.commander.maxHp)) * 100;
    if (!canAffordChoice(choice, this.runState.gold, hpPct)) return;

    this.openEvent = null;
    this.syncTweenPause();
    EventBus.emit('event:closed');

    if (choice.leaves) {
      event.waitForExit = true;
      return;
    }

    if (choice.fight) {
      this.startEventFight(event, choice, choice.fight);
      return;
    }
    this.settleEvent(event, choice);
  }

  /** What the squad does with its one evening by the fire. */
  private sitByFire(choice: CampfireChoice): void {
    const event = this.openEvent;
    if (event?.def.id !== CAMPFIRE_CONFIG.eventId) return;
    const seat = sitDown(choice, this.runState.roster, DUO_CONFIG.duos);
    if (!seat) return;
    this.openEvent = null;
    this.syncTweenPause();
    EventBus.emit('event:closed');
    this.closeWorldEvent(event);
    this.runState = { ...this.runState, campfire: seat, resolvedEventIds: [...this.runState.resolvedEventIds, event.point.id] };
    if (seat.kind === 'rest') {
      for (const one of [this.commander, ...this.squad]) one.heal((one.maxHp * CAMPFIRE_CONFIG.healPct) / 100);
    }
    this.syncSquadVisuals();
    for (const unit of this.squad) if (seat.unitIds.includes(unit.definition.id)) this.vfx.helperArrive(unit.x, unit.y, 0xfb923c);
    const [one = '', other = ''] = seat.unitIds.map((id) => t(UNIT_MAP[id]!.nameKey));
    EventBus.emit('world:toast', { text: t(`fire.done.${seat.kind}`, { one, other }), tone: 'heal' });
    EventBus.emit('quest:progress', { metric: 'eventsResolved' });
    this.emitRunState();
    this.emitTelemetry(null, false);
  }

  /** The reward waits until these enemies are beaten; until then the event stays open. */
  private startEventFight(event: EventRuntime, choice: WorldEventChoice, spawns: readonly CampEnemySpawn[]): void {
    const { x, y } = event.point;
    const index = Math.min(this.runState.clearedCampIds.length, this.stage.camps.length - 1);
    const scaling = this.campScaling(Math.max(0, index));
    const who = spawns.flatMap(({ archetypeId, count }) => Array.from({ length: count }, () => ENEMY_MAP[archetypeId]!));
    const enemies = who.map((arch, i) => this.meet(arch, x + (i - (who.length - 1) / 2) * MARCH_GAP, y - 70, scaling, i * 1.4, false));
    EventBus.emit('world:toast', { text: t('event.fight'), tone: 'warning' });
    this.startExtraFight({ id: event.point.id, x, y, enemies, won: () => this.settleEvent(event, choice) });
  }

  /** A fight that is neither a camp nor the boss of the stage. */
  private startExtraFight(fight: ExtraFight): void {
    this.extraFight = fight;
    const { id, x, y, enemies } = fight;
    this.fog.lightArea(x, y, ARENA_LIGHT_RADIUS);
    this.pet?.fightStarted();
    this.combat.startCombat({
      commander: this.commander,
      campId: id,
      isBoss: false,
      arenaX: x,
      arenaY: y,
      mapWidth: this.stage.mapWidth,
      mapHeight: this.stage.mapHeight,
      squad: this.squad,
      enemies,
    });
  }

  private settleEvent(event: EventRuntime, choice: WorldEventChoice): void {
    this.closeWorldEvent(event);
    EventBus.emit('quest:progress', { metric: 'eventsResolved' });

    const outcome = resolveEventChoice(choice);
    const { reward } = outcome;
    this.commander.payHp(outcome.hpCostPct);
    this.runState = {
      ...this.runState,
      gold: this.runState.gold + outcome.goldDelta,
      resolvedEventIds: [...this.runState.resolvedEventIds, event.point.id],
      squadBuffs: reward.squadBuffs
        ? mergeStatModifiers(this.runState.squadBuffs, reward.squadBuffs)
        : this.runState.squadBuffs,
    };

    if (reward.healPct) {
      this.commander.heal((this.commander.maxHp * reward.healPct) / 100);
      for (const unit of this.squad) unit.heal((unit.maxHp * reward.healPct) / 100);
    }
    if (reward.itemMinRarity) {
      const item = this.rollItem(reward.itemMinRarity);
      this.dropItem(item, event.point.x, event.point.y);
    }
    if (reward.fragments) this.dropFragments(reward.fragments, event.point.x, event.point.y);
    if (reward.relic) this.pendingRelics += 1;
    if (reward.followUp) {
      const { eventId, camps } = reward.followUp;
      const promised = { id: `event_${eventId}`, eventId, dueAtCamps: this.runState.clearedCampIds.length + camps };
      this.runState = { ...this.runState, followUps: [...(this.runState.followUps ?? []), promised] };
    }

    EventBus.emit('world:toast', {
      text: outcome.success
        ? choice.successPct === undefined
          ? t(choice.resultKey ?? choice.labelKey)
          : t('event.successToast', { name: t(event.def.nameKey) })
        : t(outcome.hpCostPct > 0 ? 'event.failToast' : 'event.lostToast', { name: t(event.def.nameKey), pct: outcome.hpCostPct }),
      tone: outcome.success ? 'loot' : 'warning',
    });

    if (reward.unitCost || reward.copyUnit) this.welcomeUnit(reward);
    this.syncSquadVisuals();
    const levels = reward.exp ? this.gainRunExp(reward.exp) : 0;
    this.emitRunState();
    this.emitTelemetry(null, false);
    this.pendingDraftLevels += levels;
    if ((levels > 0 || reward.relic) && !this.isDraftPaused) this.openNextDraft();
  }

  private get region(): RegionConfig | null {
    return REGION_MAP[this.stage.id] ?? null;
  }

  private get isRegion(): boolean {
    return this.region !== null;
  }

  private openValley(config: RegionConfig): RegionSystem {
    // A run saved by a version without it starts its quests anew.
    this.runState = { ...this.runState, region: this.runState.region ?? newRegion() };
    this.friends = new CompanionSystem(this, () => this.commander);
    for (const id of joinedIn(config, this.runState.region!)) if (!this.saveState.companions.known[id]) EventBus.emit('companion:joined', { id });
    this.friends.show(this.saveState.companions);
    const valley = new RegionSystem({
      scene: this,
      vfx: this.vfx,
      commander: () => this.commander,
      run: () => this.runState,
      isExplored: (x, y) => this.fog.isExplored(x, y),
      onTalk: (villagerId, quest) => this.startTalk(villagerId, quest),
      onFind: ({ id, x, y }) => {
        const { opened } = this.changeRegion(takeFind(this.runState.region!, id));
        sfx('rareDrop');
        this.vfx.rise(x, y, 30, [0xfcd34d, 0xfef3c7], 14);
        EventBus.emit('world:toast', { text: t(opened ? `region.opened.${opened}` : `region.find.${id.replace(/_\d+$/, '')}`), tone: 'loot' });
      },
      onWarp: ({ x, y }) => {
        this.cameras.main.flash(420, 5, 8, 15);
        this.commander.container.setPosition(x, y);
        for (const unit of this.squad) unit.container.setPosition(x, y);
        this.cameras.main.centerOn(x, y - CAMERA_OFFSET_Y);
      },
    }, config);
    valley.onShutGate = (wallId) => EventBus.emit('world:toast', { text: t(`region.gate.${wallId}`), tone: 'warning' });
    return valley;
  }

  private startTalk(villagerId: string, quest: RegionQuest | null): void {
    if (this.isPaused) return;
    const status = quest ? questStatus(quest, this.runState.region!, this.runState.clearedCampIds) : 'chat';
    this.talk = { villagerId, questId: quest?.id ?? null, status: status as RegionTalk['status'] };
    this.syncTweenPause();
    this.emitTelemetry(null, false);
    EventBus.emit('region:talk', { talk: this.talk });
  }

  /** A companion steps forward once nothing else waits for an answer. */
  private greet(companionId: string): void {
    this.newcomer = null;
    this.talk = { villagerId: '', companionId, questId: null, status: 'chat' };
    this.syncTweenPause();
    this.emitTelemetry(null, false);
    EventBus.emit('region:talk', { talk: this.talk });
  }

  /** Keeps the progress and tells which gate it opened, if any. */
  private changeRegion(region: RegionProgress): { opened: string | undefined } {
    const before = closedWalls(this.region!, this.runState.region!);
    this.runState = { ...this.runState, region };
    const after = closedWalls(this.region!, region);
    this.valley!.refresh();
    this.emitRunState();
    return { opened: before.find((wall) => !after.includes(wall))?.id };
  }

  private answerTalk(choiceId: string | null): void {
    const { talk, valley } = this;
    if (!talk || !valley) return;
    this.talk = null;
    if (!talk.companionId) valley.leave();
    this.syncTweenPause();
    EventBus.emit('region:talk', { talk: null });
    const quest = this.region!.quests.find(({ id }) => id === talk.questId);
    if (!quest || choiceId === null) return;
    const name = t(`region.quest.${quest.id}.name`);
    if (talk.status === 'offer') {
      this.changeRegion(acceptQuest(this.runState.region!, quest));
      // What they ask for may be done already.
      if (questStatus(quest, this.runState.region!, this.runState.clearedCampIds) === 'ready') this.startTalk(talk.villagerId, quest);
      else EventBus.emit('world:toast', { text: t('region.new', { name }), tone: 'info' });
      return;
    }
    if (talk.status !== 'ready') return;
    const choice = quest.choices?.find(({ id }) => id === choiceId);
    const { opened } = this.changeRegion(finishQuest(this.runState.region!, quest, choice?.id));
    this.cheer();
    EventBus.emit('world:toast', { text: choice ? t(`region.quest.${quest.id}.${choice.id}.after`) : t('region.done', { name }), tone: 'loot' });
    if (opened) EventBus.emit('world:toast', { text: t(`region.opened.${opened}`), tone: 'loot' });
    const isNew = quest.companion !== undefined && !this.saveState.companions.known[quest.companion];
    if (quest.companion) {
      EventBus.emit('companion:joined', { id: quest.companion });
      this.friends?.cheer();
    }
    for (const reward of [quest.reward, ...(choice ? [choice.reward] : [])]) this.payQuest(reward);
    // Closing the game now must not undo the quest while the companion stays.
    this.checkpoint();
    if (isNew) this.newcomer = quest.companion!;
  }

  private payQuest(reward: RegionQuest['reward']): void {
    const { x, y } = this.commander;
    this.runState = {
      ...this.runState,
      gold: this.runState.gold + (reward.gold ?? 0),
      squadBuffs: mergeStatModifiers(this.runState.squadBuffs, reward.squadBuffs ?? {}),
    };
    if (reward.fragments) this.dropFragments(reward.fragments, x, y);
    if (reward.unitCost) this.welcomeUnit(reward);
    this.syncSquadVisuals();
    this.queueDrafts(reward.exp ? this.gainRunExp(reward.exp) : 0);
    this.emitRunState();
  }

  /** Nobody loses the valley: whoever falls wakes up in the village, a little poorer. */
  private carryHome(): void {
    this.runEnded = true;
    const { region, gold } = this.runState;
    const lost = region && isCarriedFree(this.region!, region) ? 0 : Math.round((gold * this.region!.fallGoldPct) / 100);
    this.runState = { ...this.runState, gold: gold - lost };
    const { x, y } = this.stage.spawnPoint;
    const unitHp = Object.fromEntries(this.runState.roster.map(({ instanceId }) => [instanceId, 100]));
    const resume: RunSnapshot = { ...this.snapshot(), runState: { ...this.runState, heat: Math.floor((this.runState.heat ?? 0) / 2) }, commander: { x, y, hpPct: 100 }, unitHp };
    EventBus.emit('run:checkpoint', { snapshot: resume });
    EventBus.emit('world:toast', { text: lost > 0 ? t('region.fallen', { gold: lost }) : t('region.carried'), tone: 'warning' });
    this.cameras.main.fadeOut(1400, 5, 8, 15);
    this.time.delayedCall(1500, () => this.scene.restart({ stageId: this.stage.id, tier: this.tier, resume }));
  }

  /** Someone joins the squad for free, or leaves their price when the bench is full. */
  private welcomeUnit({ unitCost, copyUnit }: WorldEventReward): void {
    const { roster, maxSquadSlots } = this.runState;
    const cost = Math.min(unitCost ?? 0, Math.max(...this.unitPool.map((unit) => unit.cost)));
    const pool = copyUnit ? roster.filter(({ deployed }) => deployed).flatMap(({ definitionId }) => UNIT_MAP[definitionId] ?? []) : this.unitPool.filter((unit) => unit.cost === cost);
    const unit = pool[Math.floor(Math.random() * pool.length)];
    if (!unit) return;
    const name = t(unit.nameKey);
    const joined = recruitUnit(roster, unit.id, UNIT_MAP, SHOP_CONFIG, () => `unit_${this.stage.id}_${this.nextUnitSeq++}`);
    if (!joined) {
      this.runState = { ...this.runState, gold: this.runState.gold + unit.cost };
      EventBus.emit('world:toast', { text: t('event.noRoom', { name, gold: unit.cost }), tone: 'info' });
      return;
    }
    const nextRoster = autoDeployUpToLimit(joined.roster, maxSquadSlots);
    this.runState = { ...this.runState, roster: nextRoster, gearBag: reclaimLostGear(roster, nextRoster, this.runState.gearBag) };
    this.announceMerges(joined.merges);
    EventBus.emit('world:toast', { text: t('event.joined', { name }), tone: 'loot' });
  }

  /** Whoever promised to come back does so near the Commander. */
  private bringFollowUps(): void {
    const side = this.commander.x < this.stage.mapWidth / 2 ? 1 : -1;
    const near = { x: this.commander.x + side * 120, y: Math.min(this.stage.mapHeight - 90, this.commander.y + 40) };
    const { followUps, arrived } = arriveFollowUps(this.runState.followUps ?? [], this.runState.clearedCampIds.length, near);
    if (arrived.length === 0) return;
    this.runState = { ...this.runState, followUps };
    for (const point of arrived) {
      this.placeWorldEvent(point);
      this.vfx.helperArrive(point.x, point.y, 0xfbbf24);
      EventBus.emit('world:toast', { text: point.eventId === CAMPFIRE_CONFIG.eventId ? t('fire.arrived') : t('event.arrived', { name: t(WORLD_EVENT_MAP[point.eventId]!.nameKey) }), tone: 'loot' });
    }
  }

  private closeWorldEvent(event: EventRuntime): void {
    event.resolved = true;
    event.ring.setVisible(false);
    event.label.setVisible(false);
    event.sprite.setTint(0x64748b).setAlpha(0.45);
  }

  private spawnBossZone(archetypeId: string): void {
    const { id, x, y, aggroRadius } = this.stage.boss;
    this.bossZone = this.createBossZone(id, ENEMY_MAP[archetypeId]!, { x, y, aggroRadius }, 0xef4444);
  }

  private createBossZone(id: string, arch: EnemyArchetype, at: { x: number; y: number; aggroRadius: number }, color: number): BossRuntime {
    const { x, y, aggroRadius } = at;
    const dangerRing = this.add.circle(x, y, aggroRadius, color, 0.09).setDepth(8);
    dangerRing.setStrokeStyle(3, color, 0.6);
    const enemy = this.meet(arch, x, y, this.enemyScaling(this.stage.bossStatMult), 0, true);
    return { id, enemy, dangerRing, x, y, aggroRadius, name: t(arch.nameKey), defeated: false, inZone: false };
  }

  /** Tells the hidden boss how far the player has come with the deed it waits for. */
  private noteSecret(metric: SecretMetric, count: number): void {
    const { secret } = this.stage;
    if (secret?.metric !== metric || this.runEnded) return;
    const before = this.runState.secret;
    if (count === (before?.count ?? 0)) return;
    const { progress, news } = advanceSecret(before, secret, metric, count);
    if (progress === before) return;
    this.runState = { ...this.runState, secret: progress };
    if (news === 'stirs') {
      EventBus.emit('world:toast', { text: t('secret.stirs'), tone: 'warning' });
      EventBus.emit('fx:shake', { strength: 'light' });
    } else if (news === 'wakes') {
      const { mapWidth: width, mapHeight: height, boss, siege } = this.stage;
      const taken = [boss, ...this.camps.filter(({ cleared }) => !cleared).map(({ def }) => def), ...(siege ? [siege.gate] : [])];
      const at = this.sky
        ? secretIsland(this.sky.open, this.commander, [...taken, this.commander])
        : shoreNear(
            this.stage.tide?.flats ?? [],
            secretSpot(this.commander, { width, height: this.stage.lava ? Math.min(height, this.lavaEdge.y) : height }, [...taken, ...(this.stage.tide?.flats ?? [])], { distance: SECRET_DISTANCE, margin: secret.aggroRadius }),
          );
      this.runState = { ...this.runState, secret: { ...progress, at } };
      this.wakeSecret(at);
      const { name, enemy } = this.secretZone!;
      this.vfx.helperArrive(at.x, at.y, SECRET_COLOR);
      enemy.playRoar();
      EventBus.emit('world:toast', { text: t('secret.wakes', { name }), tone: 'warning' });
      sfx('enrage');
      EventBus.emit('fx:shake', { strength: 'heavy' });
      this.emitRunState();
    }
  }

  private wakeSecret(at: { x: number; y: number }): void {
    if (!this.stage.secret) return;
    const { bossId, aggroRadius } = this.stage.secret;
    this.secretZone = this.createBossZone(`${this.stage.id}_secret`, ENEMY_MAP[bossId]!, { ...at, aggroRadius }, SECRET_COLOR);
    this.fog.lightArea(at.x, at.y, ARENA_LIGHT_RADIUS);
  }

  private winSecret(zone: BossRuntime): void {
    if (!this.stage.secret) return;
    zone.defeated = true;
    zone.dangerRing.setVisible(false);
    const { itemId, goldReward, expReward } = this.stage.secret;
    this.runState = { ...this.runState, secret: { count: 0, beaten: true } };
    this.lootDrops.push(
      new LootDrop(this, { kind: 'gold', x: zone.x, y: zone.y, amount: this.goldWorth(goldReward) }),
      new LootDrop(this, { kind: 'exp', x: zone.x, y: zone.y, amount: expReward }),
    );
    const rarity: Rarity = this.tier > 0 ? 'legendary' : 'epic';
    this.dropItem({ instanceId: this.nextItemId(), templateId: itemId, rarity, enhanceLevel: 0, equippedBy: null }, zone.x, zone.y);
    this.pendingRelics += 1;
    this.time.delayedCall(700, () => {
      if (!this.isDraftPaused) this.openNextDraft();
    });
    this.cheer();
    EventBus.emit('secret:beaten', { stageId: this.stage.id });
    EventBus.emit('world:toast', { text: t('secret.won', { name: zone.name, item: t(ITEM_TEMPLATE_MAP[itemId]!.nameKey) }), tone: 'loot' });
    this.emitRunState();
  }

  update(_time: number, deltaMs: number): void {
    const pace = this.isPaused ? 'wait' : this.combat.isActive || this.bossIntro || this.finale ? 'fight' : 'walk';
    const interval = frameIntervalMs(pace, this.saveState.settings.saver, COMFORT_CONFIG.pace);
    setFrameInterval(this.game, interval);
    if (this.isPaused) return;
    const { centerX, width } = this.cameras.main.worldView;
    setListener(centerX, width / 2);
    // Phaser smooths deltaMs, which hides a slow device; rawDelta is the real frame time.
    if (interval === 0) this.easeSlowDevice(this.game.loop.rawDelta);

    if (!this.finale) {
      const isFast = this.saveState.settings.fast && !this.coop && this.combat.isActive && !this.bossIntro;
      const stop = this.saveState.settings.shake ? this.hitStop.scale(performance.now()) : 1;
      this.setTimeScale((isFast ? FEEL_CONFIG.fightSpeed : 1) * stop * Math.min(this.orders.scale, this.drawSec === null ? 1 : slowFor(this.drawSec, ORDERS_CONFIG)));
      if (this.drawSec !== null) this.drawSec += deltaMs / 1000;
    }
    const realSec = Math.min(0.05, deltaMs / 1000);
    const dtSec = realSec * this.time.timeScale;
    this.updateCinematics(realSec);
    this.orders.update(realSec);
    this.events.emit(RIG_TICK, dtSec);
    this.scenery.update(dtSec, this.commander);
    this.weatherView?.update(dtSec, this.cameras.main, this.commander);
    const { steps, stepSec } = splitStep(dtSec, FEEL_CONFIG.maxStepSec);
    for (let i = 0; i < steps; i += 1) {
      // Any step may end the fight, open a card or start the boss's entrance.
      if (this.runEnded || this.bossIntro || this.isPaused) return;
      this.simulate(stepSec);
    }
  }

  /** The sharp picture goes first, then part of the effects. */
  private easeSlowDevice(frameMs: number): void {
    if (getRenderScale() > 1) {
      if (this.frameGuard.push(frameMs)) giveUpSharpness(this.game);
    } else if (!look().light && this.effectsGuard.push(frameMs)) giveUpEffects();
  }

  private simulate(dtSec: number): void {
    this.worldTime += dtSec;
    if (this.runState.challenge) this.runState.challenge.seconds += dtSec;

    // Commander stays manually controllable even during combat (dodge AoE, scoop loot, cast skills)
    const inputDir = this.commanderStick(dtSec);
    if (this.villain) this.updateVillain(dtSec);
    this.coopView?.update(dtSec);
    const onIce = this.terrain.at(this.commander) === 'ice' || this.ground?.isIce(this.commander) === true;
    const { x: fromX, y: fromY } = this.commander;
    this.commander.update(dtSec, inputDir, this.stage.mapWidth, this.stage.mapHeight, onIce);
    if (this.valley) {
      const held = this.valley.hold({ x: fromX, y: fromY }, this.commander);
      this.commander.container.setPosition(held.x, held.y);
    }
    this.trample(dtSec);
    this.updateTerrain(dtSec);
    this.ground?.update(dtSec);
    this.signs.update(dtSec, this.combat.isActive);
    this.updateSky(dtSec);
    this.nature?.update(dtSec);
    this.updateTide(dtSec);
    this.updateLava(dtSec);
    this.pet?.update(dtSec, this.combat.isActive);
    this.tamer?.update(dtSec, this.combat.isActive);
    this.friends?.update(dtSec, this.combat.isActive);
    this.watchWager();

    // Tick skill cooldowns & active buffs
    this.updateSkillsAndBuffs(dtSec);

    // Telegraphs update (both enemy slams & Commander meteor)
    this.telegraphs.update(dtSec);
    this.spells.update(dtSec);
    this.updateBurnZones(dtSec);

    if (!this.combat.isActive && !this.isDuelGround && nextToEvolve(this.runState.roster, EVOLUTIONS)) this.openNextDraft();
    if (this.combat.isActive) {
      this.fightSec += dtSec;
      this.combat.update(dtSec, this.commander, (this.hasteRemainingSec > 0 ? this.hastePct : 0) + songBonus(this.song, RHYTHM_CONFIG).hastePct);
    } else {
      for (const unit of this.squad) {
        unit.updateFollow(
          dtSec,
          this.commander.x,
          this.commander.y,
          this.stage.mapWidth,
          this.stage.mapHeight,
        );
        if (this.sky) unit.container.copyPosition(this.sky.ground(unit));
        if (this.isTideIn) unit.container.copyPosition(shoreNear(this.stage.tide!.flats, unit));
        unit.setHasteAura(this.hasteRemainingSec > 0);
      }
    }

    // A lost fight must not begin again while the Commander still stands there.
    if (this.runEnded) return;

    // Fog of War reveal
    if (!this.runState.tower && !this.isDuelGround) {
      const prevPct = this.fog.getExploredPercent();
      if (this.fog.update(this.commander.x, this.commander.y) !== prevPct) this.updatePropVisibility();
    }

    this.siege?.update(dtSec);

    // Patrol & trigger camp combat
    let nearbyCampId: string | null = null;
    for (const camp of this.camps) {
      if (camp.cleared) continue;
      camp.label.setAlpha(this.combat.isActive ? 0 : 1);

      if (this.combat.currentCampId !== camp.def.id) {
        for (const enemy of camp.enemies) {
          enemy.updatePatrol(this.worldTime);
        }
      }

      const dist = Math.hypot(this.commander.x - camp.def.x, this.commander.y - camp.def.y);
      const inside = dist <= camp.def.aggroRadius * pctMult(this.weather.aggroPct) && !this.tactics?.hides(camp.def.id);
      if (inside) {
        nearbyCampId = camp.def.id;
        if (!this.combat.isActive) {
          this.startCampCombat(camp);
        }
      }
      if (inside !== camp.inAggro) {
        camp.inAggro = inside;
        camp.ring.setFillStyle(0xef4444, inside ? 0.16 : 0.05);
        camp.ring.setStrokeStyle(inside ? 3 : 2, inside ? 0xfca5a5 : 0xf87171, inside ? 0.85 : 0.32);
      }
    }

    // Boss aggro check
    for (const zone of [this.bossZone, this.secretZone]) {
      if (!zone || zone.defeated) continue;
      zone.inZone = Math.hypot(this.commander.x - zone.x, this.commander.y - zone.y) <= zone.aggroRadius;
      if (zone === this.bossZone && zone.inZone && this.holdBack(zone)) continue;
      zone.dangerRing.setAlpha(0.65 + Math.sin(this.worldTime * 3) * 0.25);
      if (!zone.inZone || this.combat.isActive) continue;
      if (zone === this.bossZone && this.bossIntroSeen) {
        this.startBossCombat(zone);
      } else {
        this.startBossIntro(zone);
        return;
      }
    }
    const inBossZone = this.bossZone?.inZone === true && !this.bossZone.defeated;
    this.stillSec = this.combat.isActive || this.commander.isMoving ? 0 : this.stillSec + dtSec;
    this.noteSecret('stillSec', Math.floor(this.stillSec));
    this.noteSecret('goldHeld', Math.max(this.runState.secret?.count ?? 0, this.runState.gold));

    this.tactics?.update(dtSec);
    this.updateChests(dtSec);
    this.updateShrines(dtSec);
    this.updateLootDrops(dtSec);
    this.updateWorldEvents();
    this.valley?.update(dtSec, this.combat.isActive);
    if (this.newcomer && !this.combat.isActive) this.greet(this.newcomer);
    if (!this.combat.isActive && this.runner && !this.runner.update(dtSec, this.commander)) this.runner = null;
    this.landmarks?.update(dtSec, {
      from: this.commander,
      isOn: !this.combat.isActive && !this.bossIntro,
      toCamp: this.calledToCamp,
      isGone: (place) => this.isPlaceGone(place),
      isExplored: (x, y) => this.fog.isExplored(x, y),
    });

    this.checkpointIn -= dtSec;
    if (this.checkpointIn <= 0 && !this.isDuelGround && !this.combat.isActive && !this.runState.tower?.fighting) this.checkpoint();

    this.telemetryTimer += dtSec;
    if (this.telemetryTimer >= 0.12) {
      this.telemetryTimer = 0;
      this.emitTelemetry(nearbyCampId, inBossZone);
    }
  }

  /** Keeps the Commander on solid ground, lets the other way fall once one is taken, and turns the wind. */
  private updateSky(dtSec: number): void {
    const { sky, commander } = this;
    if (!sky) return;
    commander.container.copyPosition(sky.ground(commander));
    const falling = sky.takeWay(commander);
    if (falling.length > 0) this.closeIslands(falling);
    const gust = gustAt(this.stage.wind, this.worldTime);
    if (gust !== 0 && this.gust === 0 && this.combat.isActive) EventBus.emit('world:toast', { text: t('sky.gust'), tone: 'warning' });
    this.gust = gust;
    sky.update(dtSec, gust);
  }

  private get isTideIn(): boolean {
    return this.stage.tide !== undefined && isDeep(this.stage.tide, this.tideLevel);
  }

  /** Moves the water, keeps everyone out of it, and tells how long it stays. */
  private updateTide(dtSec: number): void {
    const { tide } = this.stage;
    if (!tide || !this.tide) return;
    const boss = this.combat.isActive && this.bossZone?.inZone ? this.bossZone.enemy : null;
    const isHeld = boss !== null && boss.alive && (boss.hp / boss.maxHp) * 100 <= tide.bossHoldsPct;
    const target = isHeld ? 1 : tideTarget(tide, this.worldTime);
    if ((target === 1) !== this.tideRising) {
      this.tideRising = target === 1;
      EventBus.emit('world:toast', { text: t(isHeld ? 'tide.held' : target === 1 ? 'tide.rises' : 'tide.falls'), tone: target === 1 ? 'warning' : 'info' });
      sfx('splash');
    }
    const sec = isHeld ? 0 : Math.ceil(tideAhead(tide, this.worldTime));
    if (sec !== this.tideSec) {
      this.tideSec = sec;
      EventBus.emit('tide:changed', { tide: { isHigh: target === 1, sec } });
    }

    const wasIn = this.isTideIn;
    this.tideLevel = moveTide(this.tideLevel, target, tide.turnSec, dtSec);
    const { commander } = this;
    if (this.isTideIn && flatAt(tide.flats, commander)) {
      if (!wasIn && commander.alive) {
        commander.payHp(tide.washPct);
        this.vfx.rise(commander.x, commander.y, 30, [0x7fd9e0, 0xffffff], 14);
        sfx('splash');
        EventBus.emit('world:toast', { text: t('tide.washed'), tone: 'warning' });
      }
      commander.container.copyPosition(shoreNear(tide.flats, commander));
    }

    const room = fightRoom(tide, this.tideLevel);
    if (this.combat.isActive && this.tideLevel > 0) {
      const { middle } = this.combat;
      const step = TIDE_PUSH_PX_PER_SEC * dtSec;
      for (const who of [commander, ...this.combat.fighters, ...this.combat.getAliveEnemies()]) {
        who.container.copyPosition(keepWithin(middle, room, who, step));
      }
    }
    this.tide.update(dtSec, this.tideLevel, this.combat.isActive ? { ...this.combat.middle, room } : null);
  }

  /** The mountain wakes: the lava climbs after the player, and takes what was left behind. */
  private updateLava(dtSec: number): void {
    const { lava, boss: goal } = this.stage;
    if (!lava || !this.lava) return;
    const { commander, combat, secretZone } = this;
    const isFight = combat.isActive;
    const boss = isFight && this.bossZone?.inZone ? this.bossZone.enemy : null;
    const isAwake = boss !== null && boss.alive && (boss.hp / boss.maxHp) * 100 <= lava.bossWakesPct;
    if (isAwake && !this.isMountainAwake) {
      EventBus.emit('world:toast', { text: t('lava.awake'), tone: 'warning' });
      EventBus.emit('fx:shake', { strength: 'heavy' });
      sfx('boom');
    }
    this.isMountainAwake = isAwake;

    // The hidden boss likes the heat, but not under the blanket: the lava waits below it.
    const bath = secretZone && !secretZone.defeated ? secretZone.y + lava.room : -Infinity;
    const top = isFight ? lavaCeiling(combat.middle.y, lava, isAwake) : Math.max(goal.y + lava.stopBelowBoss, bath);
    const wasAsleep = this.lavaEdge.sec < lava.waitSec;
    const sec = this.lavaEdge.sec + dtSec;
    this.lavaEdge = { y: riseLava(this.lavaEdge.y, sec, dtSec, lava, { commanderY: commander.y, top, isFight, isAwake }), sec };
    const { y } = this.lavaEdge;
    if (wasAsleep && sec >= lava.waitSec) {
      EventBus.emit('world:toast', { text: t('lava.rises'), tone: 'warning' });
      EventBus.emit('fx:shake', { strength: 'light' });
      sfx('boom');
    }
    this.runState = { ...this.runState, lava: this.lavaEdge };

    const step = LAVA_PUSH_PX_PER_SEC * dtSec;
    if (commander.alive && commander.y > y - LAVA_FEET) {
      commander.payHp(lava.burnPct * dtSec);
      if (this.worldTime - this.lavaWarnedAt > TERRAIN_CONFIG.warnEverySec) {
        this.lavaWarnedAt = this.worldTime;
        this.vfx.rise(commander.x, commander.y + 14, 24, [0xff6a1f, 0xffc14d], 12);
        sfx('hurt');
        EventBus.emit('world:toast', { text: t('lava.touch'), tone: 'warning' });
      }
    }
    const people = isFight ? [...combat.fighters, ...combat.getAliveEnemies()] : [];
    for (const who of [commander, ...people]) who.container.copyPosition(keepAbove(y - LAVA_FEET, who, step));
    // Whoever follows the Commander is put back in line every frame, so half a step would never do.
    if (!isFight) for (const unit of this.squad) unit.container.copyPosition(keepAbove(y - LAVA_FEET, unit, Infinity));

    this.takeByLava(y);
    this.lava.update(dtSec, y);
    const meters = Math.max(0, Math.round((y - commander.y) / LAVA_PX_PER_METER));
    const wait = Math.max(0, Math.ceil(lava.waitSec - sec));
    const told = `${wait} ${meters}`;
    if (told === this.lavaTold) return;
    this.lavaTold = told;
    EventBus.emit('lava:changed', { lava: { sec: wait, meters, isNear: y - commander.y < lava.hotPx } });
  }

  /** Camps and chests that the lava has reached are lost. */
  private takeByLava(y: number): void {
    const isGone = (at: { y: number }) => at.y + LAVA_TAKES_FROM > y;
    const camps = this.combat.isActive ? [] : this.camps.filter(({ cleared, def }) => !cleared && isGone(def));
    for (const camp of camps) this.removeCamp(camp);
    for (const chest of this.chests) if (!chest.opened && isGone(chest.def)) this.removeChest(chest);
    if (camps.length > 0) EventBus.emit('world:toast', { text: t('lava.camp'), tone: 'warning' });
  }

  private closeIslands(falling: readonly string[]): void {
    this.runState = { ...this.runState, closedIslands: [...(this.runState.closedIslands ?? []), ...falling] };
    this.clearFallenIslands();
    EventBus.emit('world:toast', { text: t('sky.fell'), tone: 'warning' });
    EventBus.emit('fx:shake', { strength: 'light' });
    sfx('boom');
    this.emitRunState();
  }

  /** Whoever and whatever was on the islands that can no longer be reached is gone. */
  private clearFallenIslands(): void {
    const { closedIslands } = this.runState;
    const { islands } = this.stage;
    if (!closedIslands || !islands) return;
    const isGone = (at: { x: number; y: number }) => closedIslands.includes(islandAt(islands, at)?.id ?? '');
    for (const camp of this.camps) {
      if (camp.cleared || !isGone(camp.def)) continue;
      this.removeCamp(camp);
    }
    for (const chest of this.chests) if (!chest.opened && isGone(chest.def)) this.removeChest(chest);
  }

  private removeCamp(camp: CampRuntime): void {
    camp.cleared = true;
    camp.ring.setVisible(false);
    camp.label.setVisible(false);
    for (const enemy of camp.enemies) enemy.destroy();
    camp.enemies = [];
  }

  private removeChest(chest: ChestRuntime): void {
    chest.opened = true;
    chest.sprite.setVisible(false);
    chest.glow.setVisible(false);
  }

  /** The squad as the mirrors of a camp show it: weaker than the original, but it grows along. */
  private reflectionsFor({ id, mirror }: CampDefinition) {
    if (!mirror) return [];
    const { statPct, goldReward, expReward } = MIRROR_CONFIG;
    const { camps } = this.stage;
    const along = Math.max(0, camps.findIndex((camp) => camp.id === id)) / Math.max(1, camps.length - 1);
    const share = (statPct[0] + (statPct[1] - statPct[0]) * along) / 100;
    const inField = new Map(this.squad.map((unit) => [unit.instance.instanceId, unit]));
    return pickReflected(this.squad.map(({ instance }) => instance), mirror).map((instance) => {
      const { definition, effectiveStats } = inField.get(instance.instanceId)!;
      const whole = foeArchetype(instance, definition, effectiveStats, STAR_SCALING[`${instance.star}`].skillMult, ARMY_CONFIG);
      const behavior = whole.behavior?.kind === 'caster' ? { ...whole.behavior, power: Math.round(whole.behavior.power * share) } : whole.behavior;
      const archetype = { ...whole, behavior, goldReward, expReward };
      return { archetype, share, hp: whole.hp * share, atk: whole.atk * share, def: whole.def * share, attackSpeed: whole.attackSpeed, cell: { col: instance.gridCol!, row: instance.gridRow! } };
    });
  }

  private stepOutOfMirrors(camp: Pick<CampRuntime, 'def' | 'enemies'>): void {
    const reflections = this.reflectionsFor(camp.def);
    if (reflections.length === 0) return;
    const tint = hexColor(MIRROR_CONFIG.tint);
    const { reward } = this.enemyScaling(1);
    const { enemyAttackSpeedPct: attackSpeedPct } = this.tierMods;
    const cells = freeCells(reflections.map(({ cell }) => cell), camp.enemies.map(({ archetype }) => archetype.role === 'ranged'));
    camp.enemies.forEach((enemy, i) => (enemy.cell = cells[i]!));
    const copies = reflections.map(({ archetype, share, cell }, i) => {
      const { x, y } = computeGridSlotPosition(camp.def.x, camp.def.y, 'enemy', cell.col, cell.row);
      const copy = new Enemy(this, archetype, x, y, { stat: share, reward, attackSpeedPct, cooldownPct: 0 }, i * 1.4, false);
      copy.cell = cell;
      copy.becomeReflection(tint);
      this.vfx.helperArrive(x, y, tint);
      return copy;
    });
    camp.enemies.push(...copies);
    sfx('mystery');
    EventBus.emit('world:toast', { text: t('mirror.steps'), tone: 'warning' });
  }

  private startCampCombat(camp: Pick<CampRuntime, 'def' | 'enemies'>, gate?: SiegeFight): void {
    const siege = gate ?? this.wavesFor(camp.def);
    this.fightSec = 0;
    this.lowestHpPct = 100;
    this.skillsInFight = 0;
    this.wagerLeft = -1;
    if (!this.runState.diary) this.note({ kind: 'start', unitIds: this.squad.map(({ definition }) => definition.id) });
    EventBus.emit('wager:updated', null);
    this.stepOutOfMirrors(camp);
    this.fog.lightArea(camp.def.x, camp.def.y, ARENA_LIGHT_RADIUS);
    this.updatePropVisibility();
    const nemesis = camp.enemies.find((enemy) => enemy.nemesis);
    if (nemesis?.nemesis) {
      EventBus.emit('world:toast', { text: t('nemesis.meet', { name: nemesisName(nemesis.nemesis) }), tone: 'warning' });
      nemesis.callOut(t(`nemesis.line.${Math.floor(Math.random() * NEMESIS_CONFIG.lines)}`), '#fecaca');
      say(nemesis.archetype.id, 'roar', nemesis.x);
    }
    this.calledToCamp = false;
    this.pet?.fightStarted();
    this.combat.startCombat({
      commander: this.commander,
      campId: camp.def.id,
      isBoss: false,
      arenaX: camp.def.x,
      arenaY: camp.def.y,
      mapWidth: this.stage.mapWidth,
      mapHeight: this.stage.mapHeight,
      squad: this.squad,
      enemies: camp.enemies,
      siege,
      ...(this.isPuzzle && { limitSec: PUZZLE_CONFIG.fightSec }),
    });
    this.bringTamed();
    this.bringCompanions();
  }

  private applyZoom(): void {
    this.cameras.main.setZoom(getRenderScale() * this.zoom);
  }

  private setTimeScale(scale: number): void {
    this.time.timeScale = scale;
    this.tweens.timeScale = scale;
  }

  private startBossIntro(zone = this.bossZone): void {
    if (!zone) return;
    if (zone === this.bossZone) this.bossIntroSeen = true;
    this.fog.lightArea(zone.x, zone.y, ARENA_LIGHT_RADIUS);
    this.updatePropVisibility();
    if (zone === this.bossZone) this.landmarks?.unveilLair();
    this.bossIntro = { zone, elapsedSec: 0, roared: false };
    this.zoomTarget = VFX_CONFIG.cinematic.zoom;
    this.cameras.main.startFollow(zone.enemy.container, false, 0.09, 0.09);
    zone.enemy.aimAt(this.commander.x);
    EventBus.emit('cinematic:bossIntro', { bossName: zone.name, bossId: zone.enemy.archetype.id });
  }

  private endBossIntro(): void {
    const zone = this.bossIntro?.zone;
    this.bossIntro = null;
    this.followCommander();
    EventBus.emit('cinematic:bossIntro', { bossName: null });
    if (zone) this.startBossCombat(zone);
  }

  private followCommander(): void {
    this.fightFocus = null;
    this.zoomTarget = 1;
    const focus = this.villain ? this.bossZone?.enemy.container : null;
    this.cameras.main.startFollow(focus ?? this.commander.container, false, 0.12, 0.12, 0, CAMERA_OFFSET_Y);
  }

  /** Keeps the foes clear of the panels while the Commander moves about. */
  private frameBossFight(): void {
    const zone = [this.bossZone, this.secretZone].find((boss) => boss && boss.id === this.combat.currentCampId);
    const camp = zone || this.siege || this.isDuelGround ? undefined : this.camps.find(({ def }) => def.id === this.combat.currentCampId);
    const { fight, camp: campView } = VFX_CONFIG.cinematic;
    const foe = zone
      ? { x: zone.enemy.x, y: zone.enemy.y, headroom: zone.enemy.archetype.radius * BOSS_HEADROOM }
      : camp && { x: camp.def.x, y: camp.def.y, headroom: camp.def.aggroRadius * campView.headroom };
    if (!this.combat.isActive || this.finale || !foe) {
      if (this.fightFocus && !this.finale) this.followCommander();
      return;
    }
    const shot = frameFight(this.commander, foe, { width: GAME_WIDTH, height: GAME_HEIGHT, ...(zone ? fight : campView) });
    this.zoomTarget = shot.zoom;
    if (this.fightFocus) {
      this.fightFocus.x = shot.x;
      this.fightFocus.y = shot.y;
    } else {
      this.fightFocus = { x: shot.x, y: shot.y };
      this.cameras.main.startFollow(this.fightFocus, false, 0.09, 0.09);
    }
  }

  /** Runs on real time, so slow motion does not slow the camera down as well. */
  private updateCinematics(realSec: number): void {
    this.frameBossFight();
    if (Math.abs(this.zoomTarget - this.zoom) > 0.001) {
      this.zoom += (this.zoomTarget - this.zoom) * (1 - Math.exp(-5 * realSec));
      this.applyZoom();
    }

    if (this.bossIntro) {
      const { cinematic } = VFX_CONFIG;
      this.bossIntro.elapsedSec += realSec;
      if (!this.bossIntro.roared && this.bossIntro.elapsedSec >= cinematic.roarAtSec) {
        this.bossIntro.roared = true;
        const { enemy } = this.bossIntro.zone;
        enemy.playRoar();
        this.vfx.ring(enemy.x, enemy.y, enemy.archetype.radius * 4, 0xfca5a5, 620, 260);
        sfx('enrage');
        say(enemy.archetype.id, 'roar', enemy.x);
        EventBus.emit('fx:shake', { strength: 'heavy' });
      }
      if (this.bossIntro.elapsedSec >= cinematic.introSec) this.endBossIntro();
    }

    if (this.finale) this.updateFinale(this.finale, realSec);
  }

  /** Lets the last blow be seen before the result covers the screen. */
  private startFinale(summary: GameEvents['run:ended']): void {
    this.runEnded = true;
    EventBus.emit('run:checkpoint', { snapshot: null });
    if (summary.victory) EventBus.emit('run:won', summary);
    const { killSlowmoSec, killSlowmoScale, zoom } = VFX_CONFIG.cinematic;
    if (summary.victory && this.bossZone) {
      this.finale = { slowSec: killSlowmoSec, cheerSec: CHEER_SEC, summary };
      this.setTimeScale(killSlowmoScale);
      this.zoomTarget = zoom;
      this.cameras.main.startFollow(this.bossZone.enemy.container, false, 0.12, 0.12);
    } else {
      this.finale = { slowSec: 0, cheerSec: DEFEAT_FINALE_SEC, summary };
    }
  }

  private updateFinale(finale: Finale, realSec: number): void {
    if (finale.slowSec > 0) {
      finale.slowSec -= realSec;
      if (finale.slowSec > 0) return;
      this.setTimeScale(1);
      this.followCommander();
      this.cheer();
      return;
    }
    finale.cheerSec -= realSec;
    if (finale.cheerSec > 0) return;
    this.finale = null;
    EventBus.emit('run:ended', finale.summary);
  }

  private cheer(): void {
    if (this.villain && !this.squad.some(({ alive }) => alive && this.commander.alive)) {
      this.bossZone?.enemy.playRoar();
      return;
    }
    this.commander.cheer(this.runEnded);
    for (const unit of this.squad) unit.cheer(this.runEnded);
  }

  private startBossCombat(zone: BossRuntime): void {
    this.fightSec = 0;
    if (this.canAnswer && zone === this.bossZone) zone.enemy.harden(heatStat(this.runState.heat, this.heatConfig, this.heatConfig.bossShare));
    const waves = zone === this.bossZone ? this.waves : null;
    if (waves) zone.enemy.harden(pctMult(waves.bossHpPct), pctMult(waves.bossAtkPct));
    EventBus.emit('world:toast', {
      text: t('combat.startBoss', { name: zone.name }),
      tone: 'warning',
    });
    this.pet?.fightStarted();
    this.combat.startCombat({
      commander: this.commander,
      campId: zone.id,
      isBoss: true,
      arenaX: zone.x,
      arenaY: zone.y,
      mapWidth: this.stage.mapWidth,
      mapHeight: this.stage.mapHeight,
      squad: this.squad,
      enemies: [zone.enemy],
      ...(waves && { ward: { config: WAVES_CONFIG.ward, guards: waves.guards.flatMap(({ archetypeId, count }) => Array<string>(count).fill(archetypeId)) } }),
      ...(this.hunt && { limitSec: HUNT_CONFIG.fightSec }),
      ...(this.coop && { limitSec: COOP_CONFIG.fightSec }),
      ...(this.villain && { limitSec: VILLAIN_CONFIG.fightSec }),
      ...(this.forge && { limitSec: FORGE_CONFIG.fightSec }),
      ...(this.siege && zone === this.bossZone && { siege: { gate: this.siege.gate, groupGapSec: 0, groups: [] } }),
    });
    this.bringTamed();
    this.bringCompanions();
  }

  private rollItem(min?: Rarity, slot?: EquipmentSlot): ItemInstance {
    const { item, luck } = rollLoot(this.saveState.luck, this.lootStage, LOOT_RULES, this.nextItemId, Math.random, min, slot);
    this.saveState = { ...this.saveState, luck };
    EventBus.emit('loot:luck', { luck });
    return item;
  }

  private dropItem(item: ItemInstance, x: number, y: number, delaySec = 0): void {
    this.lootDrops.push(new LootDrop(this, { kind: 'item', x, y, item, delaySec }));
    if (delaySec > 0) this.time.delayedCall(delaySec * 1000, () => this.playDropVfx(item.rarity, x, y));
    else this.playDropVfx(item.rarity, x, y);
  }

  /** The chest shakes and lights up once for each better kind it turns into. */
  private playChestUpgrades(steps: readonly Rarity[], chest: Phaser.GameObjects.Image): void {
    const { x, y } = chest;
    steps.forEach((rarity, i) => {
      this.time.delayedCall((i + 0.5) * SURPRISE_CONFIG.chest.stepSec * 1000, () => {
        const { color, nameKey } = ITEM_RARITIES[rarity];
        this.vfx.ring(x, y, 60 + i * 24, hexColor(color), 380);
        this.vfx.glow(x, y, 90 + i * 30, hexColor(color), 420);
        this.floatText(x, y - 44, t('surprise.chest', { rarity: t(nameKey) }), color);
        this.tweens.add({ targets: chest, angle: { from: -10, to: 10 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => chest.setAngle(0) });
        sfx(LOOT_CONFIG.looks[rarity].sound, x);
      });
    });
  }

  private floatText(x: number, y: number, words: string, color: string): void {
    const text = this.add
      .text(x, y, words, worldText(15, color))
      .setOrigin(0.5)
      .setDepth(66);
    this.tweens.add({ targets: text, y: y - 34, alpha: { from: 1, to: 0 }, duration: 950, ease: 'Cubic.easeIn', onComplete: () => text.destroy() });
  }

  private releaseRunner(x: number, y: number): void {
    const { runner } = SURPRISE_CONFIG;
    this.runnerCame = true;
    const drop = (kind: 'gold', amount: number, at: { x: number; y: number }) => this.lootDrops.push(new LootDrop(this, { kind, ...at, amount: this.goldWorth(amount) }));
    this.runner = new RunnerSystem(
      {
        scene: this,
        room: { width: this.stage.mapWidth, height: this.stage.mapHeight, margin: 70 },
        zones: () => [
          ...this.camps.filter(({ cleared }) => !cleared).map(({ def }) => ({ x: def.x, y: def.y, radius: def.aggroRadius + 60 })),
          ...[this.bossZone, this.secretZone].flatMap((zone) => (zone && !zone.defeated ? [{ x: zone.x, y: zone.y, radius: zone.aggroRadius + 60 }] : [])),
        ],
        coin: (cx, cy) => drop('gold', runner.coinGold, { x: cx, y: cy }),
        caught: (cx, cy) => {
          drop('gold', runner.caughtGold, { x: cx, y: cy });
          this.dropItem(this.rollItem(runner.minRarity), cx, cy);
          this.vfx.burst(cx, cy, [0xfde047, 0xffffff], 22, { speed: 240, lifeMs: 520 });
          EventBus.emit('world:toast', { text: t('surprise.runner.caught'), tone: 'loot' });
        },
        gone: (cx, cy) => {
          this.vfx.puff(cx, cy, 80, 0xfde047, 420);
          EventBus.emit('world:toast', { text: t('surprise.runner.gone'), tone: 'warning' });
        },
      },
      { x, y },
    );
    sfx('mystery', x);
    EventBus.emit('world:toast', { text: t('surprise.runner.comes'), tone: 'loot' });
  }

  /** Only on open ground: not in the sky, on a coast, before the lava or at a gate. */
  private get canRunnerCome(): boolean {
    const { islands, tide, lava, siege } = this.stage;
    return !islands && !tide && !lava && !siege && !this.runState.tower && !this.isDuelGround && !this.workshop && !this.first && this.saveState.totalRunsCompleted > 0;
  }

  private playDropVfx(rarity: Rarity, x: number, y: number): void {
    const { beam: [width, height], sparks, sound, shake, fromAfar } = LOOT_CONFIG.looks[rarity];
    sfx(sound, x);
    if (sparks === 0) return;
    const color = Phaser.Display.Color.HexStringToColor(ITEM_RARITIES[rarity].color).color;
    this.playStarBurst(x, y, color, sparks);
    if (!shake) return;
    const beam = this.add.image(x, y, `beam_${rarity}`).setOrigin(0.5, 1).setDepth(fromAfar ? 61 : 27);
    beam.setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(width * 0.4, height * 1.6);
    this.tweens.add({
      targets: beam,
      displayWidth: width * 2.4,
      alpha: 0,
      duration: 800 + height * 2,
      ease: 'Cubic.easeOut',
      onComplete: () => beam.destroy(),
    });
    EventBus.emit('fx:shake', { strength: shake });
  }

  private playStarBurst(x: number, y: number, color: number, count: number): void {
    const burst = this.add.particles(x, y, 'particle_dot', {
      speed: { min: 70, max: 210 },
      lifespan: 700,
      scale: { start: 1.1, end: 0 },
      tint: [color, 0xffffff],
      quantity: count,
      emitting: false,
    });
    burst.setDepth(66);
    burst.explode(count);
    this.time.delayedCall(760, () => burst.destroy());
  }

  private playShake(strength: ShakeStrength): void {
    if (!this.saveState.settings.shake) return;
    const { ms, intensity } = FEEL_CONFIG.shake[strength];
    // Phaser scales the shake by both canvas size and zoom.
    this.cameras.main.shake(ms, intensity / getRenderScale());
  }

  /** Everyone who is not from another player's army: those who know them hit harder. */
  private meet(archetype: EnemyArchetype, x: number, y: number, ...rest: Tail<ConstructorParameters<typeof Enemy>>): Enemy {
    const enemy = new Enemy(this, archetype, x, y, ...rest);
    if (!this.isFair) enemy.knownPct = foeDamagePct(archetype, this.saveState.foes[archetype.id] ?? 0, BESTIARY_CONFIG);
    return enemy;
  }

  private spawnMinion(archetypeId: string, x: number, y: number): Enemy | null {
    const archetype = ENEMY_MAP[archetypeId];
    if (!archetype) return null;
    const minion = this.meet(archetype, x, y, this.enemyScaling(1), 0, false);
    this.minions.push(minion);
    return minion;
  }

  /** Some mutants are not done yet when they fall. */
  private afterMutant(enemy: Enemy): void {
    this.combat.burstLater(enemy);
    const { split } = enemy.mutation!;
    if (!split) return;
    const { mutation: _mutation, ...scaling } = enemy.scaling;
    const small = { ...scaling, stat: (scaling.stat * split.statPct) / 100 };
    const parts = Array.from({ length: split.count }, (_, i) => {
      const part = this.meet(enemy.archetype, enemy.x + (i % 2 ? 26 : -26), enemy.y + 6, small, i * 1.4, false);
      part.container.setScale(0.72);
      return part;
    });
    this.minions.push(...parts);
    this.combat.reinforce(parts);
  }

  private handleEnemyKilled(enemy: Enemy): void {
    sfx(enemy.isBoss ? 'bossDown' : 'kill', enemy.x);
    this.fallen = rememberFallen(this.fallen, enemy.archetype, FALLEN_KEPT);
    const tone = hexColor(enemy.archetype.color);
    this.vfx.defeat(enemy.x, enemy.y, enemy.archetype.radius, tone, enemy.isBoss);
    const material = materialOf(enemy.archetype.id, enemy.isFrozen, IMPACT_CONFIG);
    this.vfx.shatter(enemy.rig, enemy, material, tone, enemy.blowAngle, enemy.isBoss);
    if (material.breaks) enemy.vanish();
    if (material.sound && !enemy.isBoss) sfx(material.sound, enemy.x);
    this.hitStop.hit(enemy.isBoss ? 'boss' : 'kill', performance.now());
    if (enemy.isBoss) {
      say(enemy.archetype.id, 'down', enemy.x);
      EventBus.emit('fx:shake', { strength: 'heavy' });
      this.playStarBurst(enemy.x, enemy.y, 0xfbbf24, 40);
    }
    // Summoned minions pay nothing, so a long boss fight cannot be farmed.
    if (!this.minions.includes(enemy)) {
      EventBus.emit('foe:defeated', { archetypeId: enemy.archetype.id });
      this.lootDrops.push(
        new LootDrop(this, { kind: 'gold', x: enemy.x, y: enemy.y, amount: this.goldWorth(enemy.goldReward) }),
        new LootDrop(this, { kind: 'exp', x: enemy.x, y: enemy.y, amount: enemy.expReward }),
      );
    }
    if (enemy.nemesis) {
      const { level } = enemy.nemesis;
      const gems = nemesisGems(level, NEMESIS_CONFIG);
      EventBus.emit('world:toast', { text: t('nemesis.slain', { name: nemesisName(enemy.nemesis), gems }), tone: 'loot' });
      EventBus.emit('nemesis:slain', undefined);
      this.note({ kind: 'avenged', foeId: enemy.archetype.id });
      this.dropItem(this.rollItem(NEMESIS_CONFIG.loot), enemy.x, enemy.y);
      this.playStarBurst(enemy.x, enemy.y, 0xfbbf24, 24);
    }
    if (enemy.mutation && this.combat.isActive) this.afterMutant(enemy);
    const { dropMinRarity } = enemy.archetype;
    if (dropMinRarity) {
      this.dropItem(
        this.rollItem(dropMinRarity),
        enemy.x,
        enemy.y,
      );
      this.dropFragments(GEAR_CONFIG.fragmentsPerElite, enemy.x, enemy.y);
      EventBus.emit('world:toast', { text: t('world.elite.drop', { name: t(enemy.archetype.nameKey) }), tone: 'loot' });
    }
    if (this.runEffects.corpseBlastPct > 0) {
      this.blast(
        enemy.x,
        enemy.y,
        PROGRESSION_CONFIG.runEffectTuning.corpseBlastRadius,
        (enemy.maxHp * this.runEffects.corpseBlastPct) / 100,
        0xa3e635,
      );
    }
  }

  /** Hurts every living enemy in range. */
  private damageEnemiesAround(x: number, y: number, radius: number, rawDamage: number): void {
    for (const enemy of this.getAllAliveEnemies()) {
      if (Math.hypot(enemy.x - x, enemy.y - y) > radius) continue;
      this.strikeByCommander(enemy, computeMitigatedDamage(rawDamage, enemy.def), false);
    }
  }

  private strikeByCommander(enemy: Enemy, damage: number, isCrit: boolean): boolean {
    const before = enemy.hp;
    const killed = enemy.takeDamage(enemy.isFrozen ? damage * (1 + this.runEffects.shatterPct / 100) : damage, isCrit, this.commander);
    this.combat.creditCommander('dealt', before - enemy.hp);
    if (killed) this.handleEnemyKilled(enemy);
    return killed;
  }

  private blast(x: number, y: number, radius: number, rawDamage: number, color: number): void {
    this.tactics?.blast(x, y, radius);
    this.vfx.glow(x, y, radius * 1.2, color, 320);
    this.vfx.ring(x, y, radius, color, 320);
    this.vfx.puff(x, y, radius * 1.8, color, 400);
    this.vfx.burst(x, y, [color, 0xffffff], 10, { speed: 200, lifeMs: 380 });
    this.damageEnemiesAround(x, y, radius, rawDamage);
  }

  /** Kegs, thickets and towers, from the second run on: the first one is for learning to walk. */
  private placeTactics(): void {
    this.tactics = null;
    if (this.runState.tower || this.isDuelGround || this.saveState.totalRunsCompleted === 0) return;
    const taken = [...this.stage.chests, ...this.stage.shrines, ...this.eventPoints];
    const spots = placeTactics(this.stage, taken, this.terrainPatches, TACTICS_CONFIG, createSeededRng(this.layoutSeed ^ TACTICS_SALT));
    const host = {
      scene: this,
      vfx: this.vfx,
      telegraphs: this.telegraphs,
      commander: () => this.commander,
      foes: () => (this.combat.isActive ? this.combat.getAliveEnemies() : []),
      isFighting: () => this.combat.isActive,
      isExplored: (x: number, y: number) => this.fog.isExplored(x, y),
      strike: (enemy: Enemy, damage: number) => void this.strikeByCommander(enemy, damage, true),
      ambush: (campId: string) => this.ambush(campId),
      ignite: (x: number, y: number, radius: number) => this.ground?.touch('fire', x, y, radius),
      store: (usedTactics: string[]) => {
        this.runState = { ...this.runState, usedTactics };
      },
    };
    this.tactics = new TacticSystem(host, spots, this.runState.usedTactics ?? []);
  }

  private ambush(campId: string): void {
    const camp = this.camps.find(({ def, cleared }) => def.id === campId && !cleared);
    if (!camp || this.combat.isActive) return;
    this.startCampCombat(camp);
    EventBus.emit('world:toast', { text: t('tactic.thicket.sprung'), tone: 'loot' });
    this.vfx.runeCircle(this.commander.x, this.commander.y, 70, 0x4ade80, 700);
    for (const enemy of camp.enemies) enemy.applyStun(TACTICS_CONFIG.thicket.stunSec * pctMult(this.weather.ambushPct));
    for (const unit of this.squad) unit.gainMana((unit.maxMana * TACTICS_CONFIG.thicket.manaPct * pctMult(this.weather.ambushPct)) / 100);
  }

  /** Some Commanders fight by running through the enemy. */
  private trample(dtSec: number): void {
    const { tramplePct } = this.runEffects;
    this.trampleIn -= dtSec;
    if (tramplePct <= 0 || this.trampleIn > 0 || !this.combat.isActive || !this.commander.alive || !this.commander.isMoving) return;
    const { trampleRadius, trampleEverySec } = PROGRESSION_CONFIG.runEffectTuning;
    const { x, y, atk } = this.commander;
    const hit = this.combat.getAliveEnemies().filter((enemy) => Math.hypot(enemy.x - x, enemy.y - y) <= trampleRadius + enemy.archetype.radius);
    if (hit.length === 0) return;
    this.trampleIn = trampleEverySec;
    this.commander.playCommand();
    for (const enemy of hit) {
      this.vfx.slash(enemy.x, enemy.y, Math.atan2(enemy.y - y, enemy.x - x), 0xfacc15, 58);
      this.strikeByCommander(enemy, computeMitigatedDamage((atk * tramplePct) / 100, enemy.def), false);
    }
  }

  /** Dry grass and ponds; the same seed gives the same ground. */
  /** Snow, wind and water that act on the fight, where the stage has them. */
  private wakeNature(): NatureSystem | null {
    const { siege, wind, tide, boss, islands } = this.stage;
    if (this.runState.tower || this.isDuelGround || !(siege || (wind && islands) || tide)) return null;
    return new NatureSystem(
      {
        scene: this,
        vfx: this.vfx,
        commander: () => this.commander,
        fighters: () => this.combat.fighters,
        foes: () => this.combat.getAliveEnemies(),
        isFighting: () => this.combat.isActive,
        middle: () => this.combat.middle,
        scorch: (unit, damage) => this.combat.scorch(unit, damage),
        hurt: (enemy, damage) => void this.strikeByCommander(enemy, damage, false),
        hasten: (seconds) => {
          for (const { id } of this.skills) this.skillCooldowns[id] = Math.max(0, (this.skillCooldowns[id] ?? 0) - seconds);
        },
        ground: (point) => {
          const firm = this.sky ? this.sky.ground(point) : point;
          return { x: Phaser.Math.Clamp(firm.x, 24, this.stage.mapWidth - 24), y: Phaser.Math.Clamp(firm.y, 24, this.stage.mapHeight - 24) };
        },
        gust: () => this.gust,
      },
      {
        ...(siege && { snowAbove: { x: boss.x, y: boss.y } }),
        hasWind: Boolean(wind && islands),
        currents: tide ? placeCurrents(this.stage, NATURE_CONFIG.currents, createSeededRng(this.layoutSeed ^ 0x5ea)) : [],
        hasBubbles: Boolean(tide),
      },
    );
  }

  private layGround(): GroundSystem | null {
    if (this.runState.tower || this.isDuelGround || this.stage.siege) return null;
    const rng = createSeededRng(this.layoutSeed ^ 0x67726e64);
    const angle = rng() * Math.PI * 2;
    this.breeze = { x: Math.cos(angle) * 0.8, y: Math.sin(angle) * 0.8 };
    const cells = placeGround(this.stage, this.terrainPatches, GROUND_CONFIG, rng);
    if (cells.length === 0) return null;
    return new GroundSystem(
      {
        scene: this,
        vfx: this.vfx,
        commander: () => this.commander,
        fighters: () => this.combat.fighters,
        foes: () => this.combat.getAliveEnemies(),
        isFighting: () => this.combat.isActive,
        isRain: () => this.weather.id === 'rain',
        wind: () => (this.gust === 0 ? this.breeze : { x: this.gust, y: 0 }),
        scorch: (unit, damage) => this.combat.scorch(unit, damage),
        hurt: (enemy, damage) => void this.strikeByCommander(enemy, damage, false),
        mark: (enemy, element) => this.combat.touch(enemy, element, null, false),
        onLit: (x, y) => this.tactics?.blast(x, y, 24),
      },
      cells,
    );
  }

  /** Lava hurts everyone who stands in it; outside a fight it only reaches the Commander, and never kills. */
  private updateTerrain(dtSec: number): void {
    this.terrain.update(dtSec);
    this.lavaTickIn -= dtSec;
    if (this.lavaTickIn > 0) return;
    this.lavaTickIn = TERRAIN_CONFIG.lavaTickSec;
    const { lavaTickSec, lavaCommanderPctPerSec, lavaUnitPctPerSec, lavaEnemyPctPerSec, warnEverySec } = TERRAIN_CONFIG;
    const isBurning = (who: { x: number; y: number }) => this.terrain.at({ x: who.x, y: who.y + 14 }) === 'lava';

    if (this.commander.alive && this.commander.hp > 1 && isBurning(this.commander)) {
      this.commander.payHp(lavaCommanderPctPerSec * lavaTickSec);
      this.vfx.rise(this.commander.x, this.commander.y + 14, 16, [0xff6a1f, 0xffc14d], 5);
      if (this.worldTime - this.lavaWarnedAt > warnEverySec) {
        this.lavaWarnedAt = this.worldTime;
        sfx('hurt');
        EventBus.emit('world:toast', { text: t('world.lava'), tone: 'warning' });
      }
    }
    if (!this.combat.isActive) return;
    for (const unit of this.combat.fighters) {
      if (!unit.alive || !isBurning(unit)) continue;
      this.combat.scorch(unit, (unit.maxHp * lavaUnitPctPerSec * lavaTickSec) / 100);
      this.vfx.rise(unit.x, unit.y + 14, 14, [0xff6a1f, 0xffc14d], 3);
    }
    for (const enemy of this.combat.getAliveEnemies()) {
      if (enemy.archetype.lavaProof || !isBurning(enemy)) continue;
      if (enemy.takeDamage((enemy.maxHp * lavaEnemyPctPerSec * lavaTickSec) / 100)) this.handleEnemyKilled(enemy);
    }
  }

  private spawnBurnZone(x: number, y: number, radius: number, damagePerSec: number, seconds = PROGRESSION_CONFIG.runEffectTuning.burnDurationSec): void {
    const ground = this.add.circle(x, y, radius, 0xea580c, 0.28).setDepth(11);
    ground.setStrokeStyle(2, 0xfb923c, 0.7);
    this.burnZones.push({
      x,
      y,
      radius,
      damagePerSec,
      remainingSec: seconds,
      tickAccum: 0,
      ground,
    });
  }

  private updateBurnZones(dtSec: number): void {
    const { burnTickSec } = PROGRESSION_CONFIG.runEffectTuning;
    for (const zone of this.burnZones) {
      zone.remainingSec -= dtSec;
      zone.tickAccum += dtSec;
      zone.ground.setAlpha(0.75 + Math.sin(this.worldTime * 14) * 0.2);
      if (zone.tickAccum >= burnTickSec) {
        zone.tickAccum -= burnTickSec;
        this.vfx.rise(zone.x, zone.y, zone.radius * 0.8, [0xf97316, 0xfbbf24, 0xef4444], 8);
        this.damageEnemiesAround(zone.x, zone.y, zone.radius, zone.damagePerSec * burnTickSec);
      }
      if (zone.remainingSec <= 0) zone.ground.destroy();
    }
    this.burnZones = this.burnZones.filter((zone) => zone.remainingSec > 0);
  }

  /** Remembers who won, so that it can come back. */
  private felledBy(): Pick<GameEvents['run:ended'], 'felledBy'> {
    const foe = this.commander.alive || !this.canAnswer || this.stage.index < NEMESIS_CONFIG.fromStage ? null : this.combat.slayer;
    if (!foe || !isNemesisFoe(ENEMY_MAP[foe.archetype.id])) return {};
    const [best] = [...this.lastRows].filter(({ definitionId, dealt }) => dealt > 0 && UNIT_MAP[definitionId]).sort((a, b) => b.dealt - a.dealt);
    return { felledBy: { archetypeId: foe.archetype.id, scar: best?.definitionId, isNemesis: foe.nemesis !== null } };
  }

  private handleCombatEnded(campId: string, victory: boolean, isBoss: boolean): void {
    this.terrain.clearPools();
    if (this.coopView) {
      this.coopView.shareWounds();
      this.coopView.tell(true);
      if (this.commander.alive) this.cheer();
      this.startFinale({ victory, stageId: this.stage.id, tier: 0, coop: { damage: this.coopView.dealt }, gold: 0, commanderExp: 0, campsCleared: 0, totalCamps: 0 });
      return;
    }
    if (this.hunt) {
      const { weekKey, dayKey } = this.hunt;
      const damage = this.huntedHp - (victory ? 0 : this.bossZone!.enemy.hp);
      if (this.commander.alive) this.cheer();
      this.startFinale({ victory, stageId: this.stage.id, tier: 0, hunt: { weekKey, dayKey, damage }, gold: 0, commanderExp: 0, campsCleared: 0, totalCamps: 0 });
      return;
    }
    if (this.forge) {
      if (this.commander.alive) this.cheer();
      this.startFinale({ victory, stageId: this.stage.id, tier: 0, forge: { ...this.forge, seconds: this.fightSec }, gold: 0, commanderExp: 0, campsCleared: 0, totalCamps: 0 });
      return;
    }
    if (this.villain) {
      if (!victory && this.bossZone) {
        say(this.villain.bossId, 'roar', this.bossZone.enemy.x);
        this.bossZone.enemy.playRoar();
        EventBus.emit('moment:seen', { kind: 'villain', name: this.bossZone.name });
      } else this.cheer();
      this.startFinale({ victory: !victory, stageId: this.stage.id, tier: 0, villain: this.villain, gold: 0, commanderExp: 0, campsCleared: 0, totalCamps: 0 });
      return;
    }
    if (!victory && this.valley) {
      this.carryHome();
      return;
    }
    if (!victory) {
      this.startFinale({
        victory: false,
        gateLost: this.siege?.gate.alive === false,
        ...this.felledBy(),
        stageId: this.stage.id,
        tier: this.tier,
        ...this.challengeResult(false),
        ...this.journeyResult(false),
        ...(this.quick && { quick: true }),
        ...(this.workshop && { workshop: this.workshop }),
        ...(this.match && { match: { ...this.match, foesLeft: this.minions.filter(({ alive }) => alive).length } }),
        gold: this.runState.gold,
        commanderExp: 0,
        campsCleared: this.runState.clearedCampIds.length,
        totalCamps: this.stage.camps.length,
      });
      return;
    }

    const fallen = this.squad.filter((unit) => !unit.alive).length;
    const nobodyFell = fallen === 0;
    // Revive knocked-out squad units to 50% HP after winning
    for (const unit of this.squad) {
      unit.reviveAfterCombat();
    }

    if (this.match) {
      this.cheer();
      this.startFinale({ victory: true, stageId: this.stage.id, tier: 0, match: this.match, gold: 0, commanderExp: 0, campsCleared: 1, totalCamps: 1 });
      return;
    }

    if (this.runState.tower) {
      this.clearTowerFloor(this.runState.tower);
      return;
    }

    if (this.secretZone?.id === campId) {
      this.winSecret(this.secretZone);
      return;
    }

    if (isBoss && this.bossZone) {
      this.bossZone.defeated = true;
      this.bossZone.dangerRing.setVisible(false);
      this.runState = { ...this.runState, bossDefeated: true };

      const bossDef = this.stage.boss;
      this.lootDrops.push(
        new LootDrop(this, { kind: 'gold', x: this.bossZone.x, y: this.bossZone.y, amount: bossDef.goldReward }),
        new LootDrop(this, { kind: 'exp', x: this.bossZone.x, y: this.bossZone.y, amount: bossDef.expReward }),
      );

      // A map anyone can make has nothing to take home.
      if (!this.workshop) {
        const guaranteedItem = this.rollItem(bossDef.guaranteedRarityMin);
        this.dropItem(guaranteedItem, this.bossZone.x, this.bossZone.y);
        EventBus.emit('loot:pickedUp', { gold: 0, exp: 0, item: guaranteedItem });
        for (const { partId, slot } of bonusPartSlots(brokenOf(this.bossZone.enemy.parts), SURPRISE_CONFIG.bossParts)) {
          const more = this.rollItem(SURPRISE_CONFIG.bossParts.minRarity, slot);
          this.dropItem(more, this.bossZone.x, this.bossZone.y);
          EventBus.emit('loot:pickedUp', { gold: 0, exp: 0, item: more });
          EventBus.emit('world:toast', { text: t('surprise.part', { part: t(`part.${this.bossZone.enemy.archetype.id}.${partId}`) }), tone: 'loot' });
        }
      }

      const paid = this.tierMods.rewardMult * (this.quick ? QUICK_CONFIG.rewardPct / 100 : 1);
      const valleyPay = this.region ? regionPay(this.saveState.regions.wins[this.stage.id] ?? 0, this.region) : null;
      if (this.region) EventBus.emit('companion:learned', { exp: COMPANION_CONFIG.bossExp });
      const goldEarned = valleyPay?.gold ?? Math.round((this.runState.gold + bossDef.goldReward) * paid);
      const expEarned = valleyPay?.exp ?? Math.round(bossDef.expReward * paid);
      // A challenge has its own reward and does not open stages.
      if (!this.isRegion && !this.challenge && !this.journey && !this.quick && !this.workshop) {
        EventBus.emit('stage:completed', { stageId: this.stage.id, tier: this.tier, goldEarned, expEarned });
      }
      this.startFinale({
        victory: true,
        stageId: this.stage.id,
        tier: this.tier,
        ...this.challengeResult(true),
        ...this.journeyResult(true),
        ...(this.isRegion && { region: { id: this.stage.id, carry: carriedRun(this.runState, bossDef.goldReward, 100, JOURNEY_CONFIG) } }),
        ...(this.quick && { quick: true }),
        ...(this.workshop && { workshop: this.workshop }),
        gold: goldEarned,
        commanderExp: expEarned,
        campsCleared: this.runState.clearedCampIds.length,
        totalCamps: this.stage.camps.length,
      });
      this.emitRunState();
      return;
    }

    const extra = this.extraFight;
    this.extraFight = null;
    if (extra?.id === campId) {
      this.cheer();
      extra.won();
      this.emitRunState();
      return;
    }

    const camp = this.camps.find((c) => c.def.id === campId);
    if (camp) {
      camp.cleared = true;
      camp.ring.setVisible(false);
      camp.label.setVisible(false);
    }
    const def = camp?.def ?? this.stage.camps.find(({ id }) => id === campId);
    if (def) {
      this.runState = {
        ...this.runState,
        clearedCampIds: [...this.runState.clearedCampIds, campId],
        shop: { ...this.runState.shop, rerolls: 0 },
      };

      this.noteFight(def, fallen);
      if (this.region) EventBus.emit('companion:learned', { exp: COMPANION_CONFIG.campExp });
      this.payInterest();
      this.payWager(campId, fallen);
      if (this.canSave) this.settleAccounts(nobodyFell ? 0 : 1);
      this.prepareAnswers(def);
      if (isFeatureOpen('relics', this.saveState, FEATURES)) this.pendingRelics += 1;
      // A moment to see the camp fall first.
      this.time.delayedCall(700, () => {
        if (!this.isDraftPaused) this.openNextDraft();
      });
      if (!this.first) this.dropFragments(GEAR_CONFIG.fragmentsPerCamp, def.x, def.y);
      if (this.mutationOf(def.id)) {
        this.dropFragments(MUTATION_CONFIG.fragments, def.x, def.y);
        EventBus.emit('world:toast', { text: t('mutation.drop'), tone: 'loot' });
      }
      if (Math.random() <= def.lootChance) {
        const dropItem = this.rollItem();
        this.dropItem(dropItem, def.x, def.y);
      }
      if (this.canRunnerCome && comesRunner(SURPRISE_CONFIG.runner, this.runnerCame)) this.releaseRunner(def.x, def.y);

      if (this.unlockChests()) EventBus.emit('world:toast', { text: t('combat.chestUnlocked'), tone: 'loot' });

      if (this.fightSec <= (this.stage.secret?.withinSec ?? 0)) this.noteSecret('fastCamps', (this.runState.secret?.count ?? 0) + 1);
      this.noteSecret('flawlessCamps', nobodyFell ? (this.runState.secret?.count ?? 0) + 1 : 0);
      if (def.risky) this.noteSecret('riskyCamps', (this.runState.secret?.count ?? 0) + 1);
      this.passStops(def);
      if (camp) this.offerTame(camp);
      this.bringFollowUps();
      this.siege?.waveWon();
      if (this.siege) this.tactics?.restock();
      this.cheer();
      if (!this.siege) EventBus.emit('world:toast', { text: this.afterCamp(), tone: 'heal' });
      this.emitRunState();
    }
  }

  /** What to tell once a camp has fallen; a newcomer is shown the way to the next one. */
  private afterCamp(): string {
    const isNewHere = this.first || (this.canAnswer && !this.isRegion && this.saveState.highestStageCleared === 0);
    if (!isNewHere) return t('combat.victoryCamp');
    this.calledToCamp = this.camps.some(({ cleared }) => !cleared) && (this.first || this.bossHeld !== null);
    return t(this.calledToCamp ? 'combat.nextCamp' : 'combat.nextBoss');
  }

  private get bossHeld(): { done: number; need: number } | null {
    const isPlain = this.canAnswer && !this.isRegion && !this.siege && !this.villain && !this.forge && !this.coop;
    const isBeaten = STAGES.findIndex(({ id }) => id === this.stage.id) < this.saveState.highestStageCleared;
    return isPlain ? bossHold(this.stage.id, this.runState.clearedCampIds.length, isBeaten, NEWCOMER_CONFIG.bossHold) : null;
  }

  /** Keeps somebody new at the edge of the boss's ring until the squad has had some practice. */
  private holdBack(zone: BossRuntime): boolean {
    const held = this.bossHeld;
    if (!held || this.combat.isActive) return false;
    const at = stayOutside(this.commander, { x: zone.x, y: zone.y, radius: zone.aggroRadius });
    this.commander.container.setPosition(at.x, at.y);
    zone.inZone = false;
    this.calledToCamp = true;
    if (this.worldTime - this.holdToldAt >= NEWCOMER_CONFIG.bossHold.tellEverySec) {
      this.holdToldAt = this.worldTime;
      EventBus.emit('world:toast', { text: t('combat.bossHeld', held), tone: 'warning' });
    }
    return true;
  }

  /** Now and then somebody from the camp would rather change sides. */
  private offerTame({ def, enemies }: CampRuntime): void {
    if (!this.tamer) return;
    const { archetypeId, misses } = meetTame(enemies.flatMap(({ archetype }) => ENEMY_MAP[archetype.id] ?? []), this.runState.tamed, this.runState.tameMisses ?? 0, Math.random, TAME_CONFIG);
    this.runState = { ...this.runState, tameMisses: misses };
    if (!archetypeId) return;
    this.tamer.offer(archetypeId, def.x, def.y);
    EventBus.emit('world:toast', { text: t('tame.stays', { name: t(ENEMY_MAP[archetypeId]!.nameKey) }), tone: 'loot' });
  }

  private tame(archetypeId: string): void {
    const old = ENEMY_MAP[this.runState.tamed ?? ''];
    const name = t(ENEMY_MAP[archetypeId]!.nameKey);
    this.runState = { ...this.runState, tamed: archetypeId };
    this.note({ kind: 'tamed', foeId: archetypeId });
    sfx('rareDrop');
    this.vfx.rise(this.commander.x, this.commander.y, 40, [0x86efac, 0xbbf7d0], 12);
    EventBus.emit('world:toast', { text: old ? t('tame.swap', { name, old: t(old.nameKey) }) : t('tame.done', { name }), tone: 'loot' });
    this.emitRunState();
  }

  /** Companions fight beside the squad and take no place in it. */
  private bringCompanions(): void {
    if (!this.friends) return;
    for (const id of this.saveState.companions.along) {
      const fighter = companionFighter(id, this.saveState.companions, COMPANION_CONFIG, UNIT_MAP, 1);
      if (!fighter) continue;
      const { definition, stats, star } = fighter;
      this.combat.joinTamed({ definition: { ...definition, visual: { ...definition.visual, textureKey: this.friends.lookOf(id, star) } }, stats }, COMPANION_CONFIG.size, star, definition.id);
    }
  }

  private bringTamed(): void {
    const foe = this.tamer && ENEMY_MAP[this.runState.tamed ?? ''];
    if (foe) this.combat.joinTamed(tamedUnit(foe, this.stage.enemyStatScale, this.runState.clearedCampIds.length, TAME_CONFIG), TAME_CONFIG.size);
  }

  /** Saving, streaks, trades and the free pick belong to runs over a map, once the player knows the shop. */
  private get canSave(): boolean {
    return !this.isDuelGround && !this.first && !this.runState.tower && isFeatureOpen('savings', this.saveState, FEATURES);
  }

  private settleAccounts(fallen: number): void {
    const { gold, runLevel, clearedCampIds } = this.runState;
    const streak = streakAfter(this.runState.streak, fallen);
    const saved = savingsOf(gold, ECONOMY_CONFIG);
    const bonus = streakGold(streak, ECONOMY_CONFIG);
    const hasPick = ECONOMY_CONFIG.pick.afterCamps.includes(clearedCampIds.length);
    this.runState = {
      ...this.runState,
      gold: gold + saved + bonus,
      streak,
      trades: ECONOMY_CONFIG.tradesPerCamp,
      ...(hasPick && { pick: rollPick(runLevel, this.unitPool, SHOP_CONFIG, GEAR_CONFIG, ECONOMY_CONFIG, Math.random) }),
    };
    if (saved + bonus === 0) return;
    const parts = [...(saved > 0 ? [t('gold.saved', { gold: saved })] : []), ...(bonus > 0 ? [t(`gold.streak.${streak.kind}`, { gold: bonus, count: streak.count })] : [])];
    EventBus.emit('world:toast', { text: parts.join(' · '), tone: 'loot' });
  }

  /** The Fortune God pays on the gold in hand after every won camp. */
  private payInterest(): void {
    const amount = interestOf(this.runState.gold, this.runState.roster, UNIT_MAP);
    if (amount === 0) return;
    this.runState = { ...this.runState, gold: this.runState.gold + amount };
    const payer = this.squad.find(({ definition }) => definition.passive?.interest) ?? this.commander;
    sfx('coin');
    this.floatText(payer.x, payer.y - 50, t('gold.interest', { amount }), '#fde047');
  }

  /** Opens the locks once enough camps are cleared. Returns whether any lock opened. */
  private unlockChests(): boolean {
    if (this.runState.clearedCampIds.length < PROGRESSION_CONFIG.lockedChestCampsRequired) return false;
    const lockedChests = this.chests.filter((chest) => chest.locked && !chest.opened);
    for (const chest of lockedChests) {
      chest.locked = false;
      chest.sprite.setTexture('world_chest_closed');
      chest.glow.setFillStyle(0xfbbf24, 0.22);
    }
    return lockedChests.length > 0;
  }

  private cooldownOf(skill: ActiveSkillDefinition): number {
    return skill.cooldownSec * (1 - this.relicRules.commandHastePct / 100);
  }

  private tryCastSkill(skillId: string, drawn?: DrawnGrade['id']): void {
    if (this.isPuzzle || this.runEnded || this.isPaused || this.bossIntro || !this.commander.alive) return;
    const skill = this.skills.find(({ id }) => id === skillId);
    if (!skill) return;
    if (NEEDS_FIGHT.has(skill.effect) && !this.combat.isActive) {
      EventBus.emit('world:toast', { text: t('combat.skillNeedsFight', { name: t(skill.nameKey) }), tone: 'info' });
      return;
    }

    const remaining = this.skillCooldowns[skillId] ?? 0;
    if (remaining > 0) {
      EventBus.emit('world:toast', {
        text: t('combat.skillCooling', { name: t(skill.nameKey), sec: Math.ceil(remaining) }),
        tone: 'info',
      });
      return;
    }

    if (skill.effect === 'raise_fallen' && this.fallen.length === 0) {
      EventBus.emit('world:toast', { text: t('combat.nobodyFell'), tone: 'info' });
      return;
    }
    if (skill.hpCostPct) this.commander.payHp(skill.hpCostPct);

    const level = this.runState.skillLevels[skillId] ?? 1;
    const { bloodPowerPct } = this.runEffects;
    const blood = GENTLE_EFFECTS.has(skill.effect) ? 0 : bloodPowerPct * (1 - this.commander.hp / this.commander.maxHp);
    const power = computeCommanderSkillPower(skill, level, this.computeCommanderStats(), COMMANDER_BASE_STATS) * (1 + blood / 100) * elementMult(this.weather, skill.element) * this.playOnBeat() * this.praiseDrawing(drawn);
    this.skillCooldowns[skillId] = this.cooldownOf(skill);
    this.commander.playCommand();
    this.skillsInFight += 1;
    if (!this.villain) EventBus.emit('quest:progress', { metric: 'skillsCast' });

    EventBus.emit('world:toast', {
      text: t('combat.skillCast', { name: t(skill.nameKey) }),
      tone: 'info',
    });

    this.castEffect(skill, power);
    this.spells.addTwists(skill, power);
    this.emitSkillCooldowns();
  }

  /** What the timing of a skill makes of its power. Only a minstrel plays for more. */
  /** A skill that was drawn well is worth more. */
  private praiseDrawing(drawn?: DrawnGrade['id']): number {
    const grade = GESTURE_CONFIG.grades.find(({ id }) => id === drawn);
    if (!grade) return 1;
    const color = grade.id === 'great' ? '#f0abfc' : '#e2e8f0';
    this.floatText(this.commander.x, this.commander.y - 70, t(`draw.${grade.id}`, { pct: grade.powerPct }), color);
    if (grade.powerPct > 0) {
      this.vfx.ring(this.commander.x, this.commander.y, 70, hexColor(color), 420);
      sfx('onBeat');
    }
    return 1 + grade.powerPct / 100;
  }

  private playOnBeat(): number {
    if (!this.leader.rhythm) return 1;
    const verdict = this.judgePress();
    this.song = advanceSong(this.song, verdict, RHYTHM_CONFIG);
    EventBus.emit('song:changed', { combo: this.song.combo, verdict });
    if (verdict !== 'off') {
      sfx('onBeat');
      const color = hexColor(this.leader.color);
      for (const { x, y } of [this.commander, ...this.squad.filter((unit) => unit.alive)]) this.vfx.ring(x, y, verdict === 'perfect' ? 46 : 32, color, 360);
    }
    return 1 + RHYTHM_CONFIG.powerPct[verdict] / 100;
  }

  private judgePress(): BeatVerdict {
    return beatClock.judge();
  }

  private castEffect(skill: ActiveSkillDefinition, power: number): void {
    if (skill.sfx) sfx(skill.sfx);
    if (this.spells.cast(skill, power)) return;
    const look = VFX_CONFIG.skills[skill.id];
    if (skill.effect === 'aoe_heal') {
      this.combat.creditCommander('healed', this.commander.heal(power));
      const healed: Array<AutoUnit | Commander> = [this.commander];
      for (const unit of this.combat.isActive ? this.combat.fighters : this.squad) {
        if (unit.alive && Math.hypot(unit.x - this.commander.x, unit.y - this.commander.y) <= skill.radius) {
          this.combat.creditCommander('healed', unit.heal(power));
          healed.push(unit);
        }
      }
      if (look) this.vfx.healWave(this.commander.x, this.commander.y, skill.radius, look, healed);
      if (this.runEffects.holyFirePct > 0) {
        const fire = (power * this.runEffects.holyFirePct) / 100;
        this.blast(this.commander.x, this.commander.y, skill.radius, fire, 0xfde047);
      }
    } else if (skill.effect === 'squad_haste') {
      this.hasteRemainingSec = skill.durationSec;
      this.hastePct = Math.round(power);
      if (look) {
        const allies = this.squad.filter((unit) => unit.alive);
        this.vfx.warCry(this.commander.x, this.commander.y, VFX_CONFIG.warCryRadius, look, skill.iconKey, allies);
      }
      for (const unit of this.squad) {
        unit.setHasteAura(true);
        if (this.runEffects.orderManaPct > 0) {
          unit.gainMana((unit.maxMana * this.runEffects.orderManaPct) / 100);
        }
      }
      this.emitBuffState();
    } else if (skill.effect === 'loot_magnet_aoe') {
      this.vortexRemainingSec = skill.durationSec;
      this.vortexTickAccum = 0;
      this.vortexDamage = power;
      this.vortexRadius = skill.radius;
      this.commander.setMagnetBoost(skill.radius);
      this.vortexRing?.destroy();
      if (look) {
        const { x, y } = this.commander;
        this.vortexRing = this.vfx.createVortex(x, y, skill.radius, look);
        this.vfx.vortexPull(x, y, skill.radius, look);
      }
      this.emitBuffState();
    } else if (skill.effect === 'meteor_stun') {
      const target = this.skillTarget();
      const tx = target ? target.x : this.commander.x;
      const ty = target ? target.y : this.commander.y - 120;

      this.telegraphs.spawnMeteorTelegraph({
        x: tx,
        y: ty,
        radius: skill.radius,
        durationSec: 0.45,
        onDetonate: () => {
          this.tactics?.blast(tx, ty, skill.radius);
          this.ground?.touch('fire', tx, ty, skill.radius * 0.8);
          if (this.runEffects.meteorBurnPct > 0) {
            this.spawnBurnZone(tx, ty, skill.radius, (power * this.runEffects.meteorBurnPct) / 100);
          }
          const candidates = this.getAllAliveEnemies();
          for (const enemy of candidates) {
            if (Math.hypot(enemy.x - tx, enemy.y - ty) <= skill.radius) {
              const dmg = computeMitigatedDamage(power, enemy.def);
              if (!this.strikeByCommander(enemy, dmg, true)) enemy.applyStun(skill.durationSec);
              if (enemy.alive) this.combat.touch(enemy, 'fire', null);
            }
          }
        },
      });
    }
  }

  private updateSkillsAndBuffs(dtSec: number): void {
    let cdDirty = false;
    for (const skill of this.skills) {
      const prev = this.skillCooldowns[skill.id] ?? 0;
      if (prev > 0) {
        this.skillCooldowns[skill.id] = Math.max(0, prev - dtSec);
        cdDirty = true;
      }
    }

    this.cooldownEmitTimer += dtSec;
    if (cdDirty && this.cooldownEmitTimer >= 0.1) {
      this.cooldownEmitTimer = 0;
      this.emitSkillCooldowns();
    }

    let buffDirty = false;
    const { combo } = this.song;
    this.song = tickSong(this.song, dtSec, RHYTHM_CONFIG);
    if (this.song.combo !== combo) EventBus.emit('song:changed', { combo: this.song.combo });

    if (this.hasteRemainingSec > 0) {
      this.hasteRemainingSec = Math.max(0, this.hasteRemainingSec - dtSec);
      buffDirty = true;
      if (this.hasteRemainingSec <= 0) {
        this.hastePct = 0;
        for (const unit of this.squad) {
          unit.setHasteAura(false);
        }
      }
    }

    if (this.vortexRemainingSec > 0) {
      this.vortexRemainingSec = Math.max(0, this.vortexRemainingSec - dtSec);
      buffDirty = true;

      if (this.vortexRing) {
        this.vortexRing.setPosition(this.commander.x, this.commander.y);
        this.vortexRing.setAlpha(0.8 + Math.sin(this.worldTime * 8) * 0.2);
        this.vortexRing.rotation -= dtSec * 3.2;
      }

      // Periodic AoE damage around Commander while vortex is active
      this.vortexTickAccum += dtSec;
      if (this.vortexTickAccum >= 0.65) {
        this.vortexTickAccum = 0;
        const dmgTick = Math.round(this.vortexDamage * 0.35);
        this.damageEnemiesAround(this.commander.x, this.commander.y, this.vortexRadius, dmgTick);
        const look = VFX_CONFIG.skills.loot_vortex;
        if (look) this.vfx.vortexPull(this.commander.x, this.commander.y, this.vortexRadius, look);
      }

      if (this.vortexRemainingSec <= 0) {
        this.commander.setMagnetBoost(null);
        this.vortexRing?.destroy();
        this.vortexRing = null;
      }
    }

    if (buffDirty) {
      this.emitBuffState();
    }
  }

  private getAllAliveEnemies(): Enemy[] {
    if (this.combat.isActive) {
      return this.combat.getAliveEnemies();
    }
    const list: Enemy[] = [];
    for (const camp of this.camps) {
      if (camp.cleared) continue;
      for (const e of camp.enemies) {
        if (e.alive) list.push(e);
      }
    }
    if (this.bossZone && !this.bossZone.defeated && this.bossZone.enemy.alive) {
      list.push(this.bossZone.enemy);
    }
    if (this.secretZone && !this.secretZone.defeated && this.secretZone.enemy.alive) list.push(this.secretZone.enemy);
    return list;
  }

  /** 0 for the nearest enemy, 1 for the one after it: a skill cast twice should not hit the same one. */
  private targetPick = 0;

  private skillTarget(): Enemy | null {
    const { x, y } = this.commander;
    if (this.targetPick === 0) return this.findNearestActiveEnemy(x, y);
    const near = this.getAllAliveEnemies()
      .map((enemy) => ({ enemy, distance: Math.hypot(enemy.x - x, enemy.y - y) }))
      .filter(({ distance }) => distance < ECHO_REACH)
      .sort((a, b) => a.distance - b.distance);
    return near[this.targetPick % Math.max(1, near.length)]?.enemy ?? null;
  }

  private findNearestActiveEnemy(x: number, y: number): Enemy | null {
    let best: Enemy | null = null;
    let bestDist = Infinity;
    for (const enemy of this.getAllAliveEnemies()) {
      const dist = Math.hypot(enemy.x - x, enemy.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        best = enemy;
      }
    }
    return best;
  }

  private updateChests(dtSec: number): void {
    for (const chest of this.chests) {
      if (chest.opened) continue;
      chest.lockedWarnCooldown = Math.max(0, chest.lockedWarnCooldown - dtSec);
      chest.glow.setScale(1 + Math.sin(this.worldTime * 3.2) * 0.1);

      const dist = Math.hypot(this.commander.x - chest.def.x, this.commander.y - chest.def.y);
      if (dist > 44) continue;

      if (chest.locked) {
        if (chest.lockedWarnCooldown <= 0) {
          chest.lockedWarnCooldown = 3.5;
          EventBus.emit('world:toast', {
            text: t('world.chest.locked', {
              count: PROGRESSION_CONFIG.lockedChestCampsRequired,
            }),
            tone: 'warning',
          });
        }
        continue;
      }

      chest.opened = true;
      chest.sprite.setTexture('world_chest_open');
      chest.glow.setVisible(false);

      this.runState = {
        ...this.runState,
        openedChestIds: [...this.runState.openedChestIds, chest.def.id],
      };
      const { tide } = this.stage;
      if (tide && flatAt(tide.flats, chest.def)) this.noteSecret('seaChests', (this.runState.secret?.count ?? 0) + 1);
      if (this.lava && this.lavaEdge.y - chest.def.y < this.stage.lava!.hotPx) this.noteSecret('hotChests', (this.runState.secret?.count ?? 0) + 1);

      const burst = this.add.particles(chest.def.x, chest.def.y, 'particle_dot', {
        speed: { min: 40, max: 130 },
        lifespan: 450,
        scale: { start: 0.9, end: 0 },
        tint: [0xfde047, 0xf59e0b, 0x38bdf8],
        quantity: 14,
        emitting: false,
      });
      burst.setDepth(50);
      burst.explode(14);
      this.time.delayedCall(500, () => burst.destroy());

      this.lootDrops.push(
        new LootDrop(this, { kind: 'gold', x: chest.def.x, y: chest.def.y, amount: this.goldWorth(chest.def.gold) }),
        new LootDrop(this, { kind: 'exp', x: chest.def.x, y: chest.def.y, amount: chest.def.exp }),
      );

      let rolledItem;
      if (chest.def.guaranteedItem) {
        const steps = chestUpgrades(SURPRISE_CONFIG.chest);
        rolledItem = this.rollItem(steps.at(-1));
        this.playChestUpgrades(steps, chest.sprite);
        this.dropItem(rolledItem, chest.def.x, chest.def.y, steps.length > 0 ? (steps.length + 0.4) * SURPRISE_CONFIG.chest.stepSec : 0);
      }

      EventBus.emit('world:chestOpened', {
        chestId: chest.def.id,
        gold: this.goldWorth(chest.def.gold),
        exp: chest.def.exp,
        item: rolledItem,
      });
      EventBus.emit('world:toast', {
        text: t('world.chest.opened', { gold: this.goldWorth(chest.def.gold), exp: chest.def.exp }),
        tone: 'loot',
      });
      this.emitRunState();
    }
  }

  private updateShrines(dtSec: number): void {
    for (const shrine of this.shrines) {
      shrine.warnCooldown = Math.max(0, shrine.warnCooldown - dtSec);
      if (shrine.remainingCooldown > 0) {
        shrine.remainingCooldown = Math.max(0, shrine.remainingCooldown - dtSec);
        shrine.sprite.setAlpha(0.5);
        shrine.ring.setAlpha(0.25);

        shrine.cooldownGraphics.clear();
        const progress = 1 - shrine.remainingCooldown / shrine.def.cooldownSec;
        shrine.cooldownGraphics.lineStyle(3, 0x34d399, 0.85);
        shrine.cooldownGraphics.beginPath();
        shrine.cooldownGraphics.arc(
          shrine.def.x,
          shrine.def.y,
          28,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * progress,
          false,
        );
        shrine.cooldownGraphics.strokePath();
      } else {
        shrine.sprite.setAlpha(1);
        shrine.ring.setAlpha(0.6 + Math.sin(this.worldTime * 3) * 0.25);
        shrine.cooldownGraphics.clear();
      }

      const dist = Math.hypot(this.commander.x - shrine.def.x, this.commander.y - shrine.def.y);
      if (dist > 48) continue;

      if (shrine.remainingCooldown > 0) {
        if (shrine.warnCooldown <= 0) {
          shrine.warnCooldown = 3.0;
          EventBus.emit('world:toast', {
            text: t('world.shrine.cooling', { sec: Math.ceil(shrine.remainingCooldown) }),
            tone: 'info',
          });
        }
        continue;
      }

      shrine.remainingCooldown = shrine.def.cooldownSec;
      const healPct = shrine.def.healPct * (1 + this.tierMods.shrineHealPct / 100);
      const healAmount = Math.round((this.commander.maxHp * healPct) / 100);
      this.commander.heal(healAmount);
      for (const unit of this.squad) {
        unit.heal((unit.maxHp * healPct) / 100);
      }

      const pulse = this.add
        .image(shrine.def.x, shrine.def.y, 'particle_ring')
        .setTint(0x34d399)
        .setScale(0.5)
        .setAlpha(0.95)
        .setDepth(45);
      this.tweens.add({
        targets: pulse,
        scale: 3.0,
        alpha: 0,
        duration: 600,
        ease: 'Cubic.easeOut',
        onComplete: () => pulse.destroy(),
      });

      EventBus.emit('world:shrineUsed', { shrineId: shrine.def.id, healAmount });
      EventBus.emit('world:toast', {
        text: t('world.shrine.healed', { hp: healAmount }),
        tone: 'heal',
      });
    }
  }

  private updateLootDrops(dtSec: number): void {
    const remaining: LootDrop[] = [];
    let stateDirty = false;
    let gainedLevels = 0;

    for (const drop of this.lootDrops) {
      const picked = drop.update(
        dtSec,
        this.commander.x,
        this.commander.y,
        // Between tower floors everything left lying comes by itself.
        this.runState.tower && !this.runState.tower.fighting ? this.stage.mapHeight : this.commander.magnetRadius,
      );

      if (!picked) {
        remaining.push(drop);
        continue;
      }

      if (drop.kind === 'gold') {
        this.runState = { ...this.runState, gold: this.runState.gold + drop.amount };
        EventBus.emit('loot:pickedUp', { gold: drop.amount, exp: 0 });
        stateDirty = true;
      } else if (drop.kind === 'exp') {
        gainedLevels += this.gainRunExp(drop.amount);
        EventBus.emit('loot:pickedUp', { gold: 0, exp: drop.amount });
        stateDirty = true;
      } else if (drop.kind === 'gear' && drop.gearId) {
        this.runState = { ...this.runState, gearBag: [...this.runState.gearBag, drop.gearId] };
        sfx('exp');
        EventBus.emit('world:toast', { text: t('gear.found', { name: t(`gear.${drop.gearId}.name`) }), tone: 'loot' });
        stateDirty = true;
      } else if (drop.kind === 'item' && drop.item) {
        const tpl = ITEM_TEMPLATE_MAP[drop.item.templateId];
        const rarityInfo = ITEM_RARITIES[drop.item.rarity];
        EventBus.emit('loot:pickedUp', { gold: 0, exp: 0, item: drop.item });
        EventBus.emit('world:toast', {
          text: t('world.loot.item', {
            rarity: t(rarityInfo.nameKey),
            name: tpl ? t(tpl.nameKey) : drop.item.templateId,
          }),
          tone: 'loot',
        });
      }

      drop.destroy();
    }

    this.lootDrops = remaining;
    if (stateDirty) {
      this.emitRunState();
    }
    this.queueDrafts(gainedLevels);
  }

  /** Adds run EXP and returns how many levels that gave. */
  private gainRunExp(amount: number): number {
    const result = addRunExp(
      this.runState.runLevel,
      this.runState.runExp,
      Math.round(amount * (1 + (this.quick ? QUICK_CONFIG.runExpPct : this.workshop ? WORKSHOP_CONFIG.runExpPct : 0) / 100)),
      PROGRESSION_CONFIG,
    );
    this.runState = { ...this.runState, runLevel: result.level, runExp: result.exp };
    return result.levelsGained;
  }

  private queueDrafts(levels: number): void {
    if (levels <= 0) return;
    this.pendingDraftLevels += levels;
    if (!this.isDraftPaused) this.openNextDraft();
  }

  private updatePropVisibility(): void {
    this.tactics?.showExplored();
    for (const camp of this.camps) {
      if (camp.cleared) continue;
      const explored = this.fog.isExplored(camp.def.x, camp.def.y);
      const visible = this.fog.isVisible(camp.def.x, camp.def.y);
      camp.ring.setVisible(explored);
      camp.label.setVisible(explored);
      for (const e of camp.enemies) {
        e.setVisible(explored);
        e.setAlpha(visible ? 1 : 0.45);
      }
    }

    for (const chest of this.chests) {
      chest.sprite.setVisible(this.fog.isExplored(chest.def.x, chest.def.y));
      chest.glow.setVisible(!chest.opened && this.fog.isExplored(chest.def.x, chest.def.y));
    }

    for (const shrine of this.shrines) {
      const explored = this.fog.isExplored(shrine.def.x, shrine.def.y);
      shrine.sprite.setVisible(explored);
      shrine.ring.setVisible(explored);
    }

    for (const event of this.worldEvents) {
      const explored = this.fog.isExplored(event.point.x, event.point.y);
      event.sprite.setVisible(explored);
      event.ring.setVisible(explored && !event.resolved);
      event.label.setVisible(explored && !event.resolved);
    }

    if (this.bossZone && !this.bossZone.defeated) {
      const bossExplored = this.fog.isExplored(this.bossZone.x, this.bossZone.y);
      this.bossZone.enemy.setVisible(bossExplored);
      this.bossZone.dangerRing.setVisible(bossExplored);
    }
  }

  /** Only where there is a map to explore. */
  private placeLandmarks(): LandmarkSystem | null {
    const lair = SCENERY_CONFIG[this.stage.id]?.lair;
    if (!lair || this.isDuelGround || this.siege || this.runState.tower || this.workshop) return null;
    const { boss, camps, chests, shrines } = this.stage;
    return new LandmarkSystem(
      this,
      [
        { id: boss.id, kind: 'boss', x: boss.x, y: boss.y, icon: lair.key },
        ...camps.map(({ id, x, y }) => ({ id, kind: 'camp' as const, x, y, icon: 'fx_sword' })),
        ...chests.map(({ id, x, y }) => ({ id, kind: 'chest' as const, x, y, icon: 'world_chest_closed' })),
        ...shrines.map(({ id, x, y }) => ({ id, kind: 'shrine' as const, x, y, icon: 'world_shrine' })),
        ...this.eventPoints.map(({ id, eventId, x, y }) => ({ id, kind: 'event' as const, x, y, icon: `event_${eventId}` })),
      ],
      lair,
    );
  }

  private isPlaceGone({ id, kind }: Place): boolean {
    if (kind === 'boss') return this.bossZone?.defeated === true;
    if (kind === 'camp') return this.camps.find(({ def }) => def.id === id)?.cleared !== false;
    if (kind === 'event') return this.worldEvents.find(({ point }) => point.id === id)?.resolved !== false;
    if (kind === 'shrine') return (this.shrines.find(({ def }) => def.id === id)?.remainingCooldown ?? 1) > 0;
    const chest = this.chests.find(({ def }) => def.id === id);
    return !chest || chest.opened || chest.locked;
  }

  private emitSkillCooldowns(): void {
    for (const skill of this.skills) {
      EventBus.emit('skill:cooldownUpdated', {
        skillId: skill.id,
        remainingSec: this.skillCooldowns[skill.id] ?? 0,
        totalSec: this.cooldownOf(skill),
      });
    }
  }

  private emitBuffState(): void {
    EventBus.emit('skill:buffUpdated', {
      hasteRemainingSec: this.hasteRemainingSec,
      hastePct: this.hastePct,
      vortexRemainingSec: this.vortexRemainingSec,
    });
  }

  private emitRunState(): void {
    if (this.hasTempers) this.runState = { ...this.runState, roster: [...giveTempers(this.runState.roster, TEMPER_CONFIG, Math.random)] };
    this.checkpointIn = 0;
    const synergies = this.computeSynergies();
    EventBus.emit('run:stateChanged', { runState: this.runState, synergies });
  }

  private emitTelemetry(nearbyCampId: string | null, nearbyIsBoss: boolean): void {
    EventBus.emit('exploration:telemetry', {
      commanderX: Math.round(this.commander.x),
      commanderY: Math.round(this.commander.y),
      commanderHp: this.commander.hp,
      commanderMaxHp: this.commander.maxHp,
      fogExploredPct: this.fog.getExploredPercent(),
      nearbyCampId,
      nearbyIsBoss,
      clearedChests: this.runState.openedChestIds.length,
      totalChests: this.stage.chests.length,
      totalCamps: this.stage.camps.length,
    });
  }

  private cleanup(): void {
    this.sceneReady = false;
    this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
    this.tweens?.resumeAll();
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.coopView?.destroy();
    this.unsubscribers = [];

    this.vortexRing?.destroy();
    this.vortexRing = null;
    this.combat?.destroy();
    this.telegraphs?.destroy();
    this.joystick?.destroy();
    this.orders?.destroy();
    this.fog?.destroy();
    this.commander?.destroy();
    for (const unit of this.squad) {
      unit.destroy();
    }
    this.squad = [];
    for (const camp of this.camps) {
      for (const e of camp.enemies) {
        e.destroy();
      }
    }
    this.bossZone?.enemy?.destroy();
    this.secretZone?.enemy.destroy();
    for (const minion of this.minions) minion.destroy();
    this.minions = [];
    for (const drop of this.lootDrops) {
      drop.destroy();
    }
    this.lootDrops = [];
  }
}
