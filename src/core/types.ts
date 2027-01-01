export type OriginId = 'thiet_giap' | 'rung_sau' | 'hu_khong' | 'bang_tinh' | 'liet_hoa';
export type ClassId = 'do_don' | 'xa_thu' | 'phap_su' | 'sat_thu' | 'trieu_hoi';
export type SynergyId = OriginId | ClassId;
export type SynergyKind = 'origin' | 'class';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'ancient';
/** Rarities that bad luck brings closer. */
export type PityRarity = 'legendary' | 'ancient';
export type EquipmentSlot = 'weapon' | 'armor' | 'accessory';
export type StarLevel = 1 | 2 | 3;

export interface StatModifier {
  flatHp?: number;
  hpPct?: number;
  flatAtk?: number;
  atkPct?: number;
  flatDef?: number;
  attackSpeedPct?: number;
  skillPowerPct?: number;
  manaRegenPct?: number;
  hpRegenPctPerSec?: number;
  critChancePct?: number;
  critDamagePct?: number;
  damageReductionPct?: number;
}

export interface UnitBaseStats {
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  maxMana: number;
  startingMana: number;
  critChancePct: number;
  critDamagePct: number;
}

export type UnitUltimateEffect =
  | 'shield_bash'
  | 'aoe_heal'
  | 'pierce_volley'
  | 'void_burst'
  /** Jumps to the weakest enemies, one after the other. */
  | 'assassinate'
  /** Calls helpers that fight until the end or until they fall. */
  | 'summon'
  /** Damages and freezes everyone around the target. */
  | 'freeze_nova'
  /** Lightning that jumps from enemy to enemy. */
  | 'storm';

export type ElementId = 'fire' | 'ice' | 'lightning';

/** What the sky does during one run. */
export interface WeatherDefinition {
  id: string;
  weight: number;
  icon: string;
  color: string;
  /** Change of everything an element does. */
  elementPct?: Partial<Record<ElementId, number>>;
  /** More enemies reached by lightning. */
  extraJumps?: number;
  visionPct?: number;
  /** Change of how far off camps notice the Commander. */
  aggroPct?: number;
  /** An ambush from a thicket does this much more. */
  ambushPct?: number;
  squadCritPct?: number;
  tint?: { color: string; alpha: number };
  /** Rain or mist drifting over the screen, in points per second. */
  drops?: { speedX: number; speedY: number; alpha: number };
  /** Light around the Commander. */
  lantern?: { radius: number; alpha: number };
  /** Heard on top of the land. */
  sound?: PlaceAmbience;
}

export interface WeatherConfig {
  /** The first one is what a new player gets. */
  kinds: WeatherDefinition[];
}

export interface UnitUltimateConfig {
  /** What the weather acts on. */
  element?: ElementId;
  /** Sets everyone it strikes on fire: this part of the caster's attack while it burns. */
  ignitePct?: number;
  id: string;
  nameKey: string;
  descriptionKey: string;
  effect: UnitUltimateEffect;
  powerMultiplier: number;
  radius: number;
  durationSec?: number;
  /** Enemies struck by an assassination or a storm, or helpers called by a summon. */
  count?: number;
  summonId?: string;
  /** Most enemies shot at by a volley. */
  maxTargets?: number;
  /** Whom an assassination goes for: the weakest unless told otherwise. */
  prey?: 'strongest';
  /** Its wounds go on bleeding for this share of the strike. */
  bleedPct?: number;
  /** Freezes whoever a volley hits. */
  hitFreezeSec?: number;
  /** Health every friend gets back, as a share of their own. */
  squadHealPct?: number;
  /** Takes this much off the cooldown of every Commander skill. */
  commanderHastenSec?: number;
  /** Hits harder with the gold in hand. */
  goldPower?: { pctPerGold: number; maxPct: number };
  /** Repeats the last ultimate a friend has cast, this much stronger. Its own is used until then. */
  copy?: { powerMult: number };
  /** What it becomes at 3 stars. */
  mastery?: UltimateMastery;
}

/** How the ultimate works at 3 stars. Shares of power refer to the ultimate's own damage. */
export interface UltimateMastery {
  nameKey: string;
  descriptionKey: string;
  /** Numbers of the ultimate itself that differ. */
  change?: Partial<Pick<UnitUltimateConfig, 'radius' | 'count' | 'durationSec' | 'maxTargets' | 'bleedPct' | 'hitFreezeSec' | 'commanderHastenSec'>>;
  /** Shield for the whole squad, as a share of the caster's health. */
  squadShieldPct?: number;
  /** Health with which one fallen friend stands up again. */
  reviveAllyPct?: number;
  /** Draws enemies together first: share of the way, from how far, and how long they stay put. */
  pull?: { share: number; radius: number; holdSec: number };
  aftershock?: {
    delaySec: number;
    powerPct: number;
    radius: number;
    stunSec?: number;
    onlyFrozen?: boolean;
    aroundCaster?: boolean;
  };
  /** Stays on the ground and hurts whoever stands in it. */
  field?: { sec: number; tickSec: number; powerPct: number; radius: number; pull?: number };
  /** One shot through everybody in line. */
  beam?: { width: number; powerPct: number };
  /** An assassin that kills goes on to the next, up to this many. */
  huntMax?: number;
  strikeFreezeSec?: number;
  /** Nothing hits the caster during its strikes. */
  untouchable?: boolean;
  giantHelper?: { powerPct: number; sizePct: number };
}

/** What two units do together when they stand side by side. */
export interface DuoMove {
  id: string;
  units: [string, string];
  color: string;
  glow: string;
  /** Health given back to everyone, as a share of their own. */
  squadHealPct?: number;
  strike: Pick<UltimateMastery, 'squadShieldPct' | 'pull' | 'aftershock' | 'field' | 'beam'>;
}

export type ReplayMove =
  | 'hit' | 'slam' | 'charge' | 'row_strike' | 'eruption' | 'whirlpool' | 'sweep' | 'chase' | 'refuge' | 'bullet_ring' | 'summon'
  | 'mend' | 'explode' | 'burst' | 'skill' | 'thorns' | 'lava';

/** Who struck a blow, and how. */
export interface ReplayBlame {
  /** Missing when it was the ground. */
  nameKey?: string;
  move: ReplayMove;
}

export interface ReplayLooks {
  isFoe: boolean;
  nameKey: string;
  textureKey: string;
  color: string;
  star: StarLevel;
  /** Height on the map. */
  size: number;
}

export interface ReplayActor extends ReplayLooks {
  id: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface ReplaySpot {
  id: string;
  x: number;
  y: number;
  hpPct: number;
}

/** The end of a fight. Times are seconds since it began. */
export interface FightReplay {
  fromSec: number;
  toSec: number;
  cast: Record<string, ReplayLooks>;
  frames: Array<{ sec: number; spots: ReplaySpot[] }>;
  /** Everyone of the player's side who fell, also before `fromSec`. */
  falls: Array<{ sec: number; id: string; by: ReplayBlame }>;
  /** Skills called out. */
  lines: Array<{ sec: number; id: string; text: string }>;
}

export interface ReplayConfig {
  keepSec: number;
  everySec: number;
  /** A tap on a fall starts this long before it. */
  leadInSec: number;
  /** How long a skill's name stays. */
  lineSec: number;
  slowPct: number;
  /** The picture never shows less of the map than this, in both directions. */
  minViewPx: number;
  moves: ReplayMove[];
}

export interface PlanConfig {
  kept: number;
}

export interface DuoConfig {
  /** Paid once for finding a pair. */
  foundGold: number;
  /** A pair rests this long between two moves. */
  cooldownSec: number;
  /** After the ultimate that sets it off. */
  delaySec: number;
  duos: DuoMove[];
}

/** A helper that a Summoner calls into the fight. */
export interface SummonDefinition {
  id: string;
  nameKey: string;
  /** Shares of the caller's own health and attack. */
  hpPct: number;
  atkPct: number;
  def: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  /** Most helpers of one caller at the same time; the oldest makes room. */
  maxAlive: number;
  size: number;
  visual: UnitVisualConfig;
  /** Pale and see-through. */
  ghost?: boolean;
}

export interface ControlConfig {
  /** Share of a freeze that a boss feels. */
  bossFreezePct: number;
  /** After thawing, nobody can be frozen for this long. */
  freezeImmuneSec: number;
  /** How long the freeze of a basic attack lasts. */
  attackFreezeSec: number;
}

/** What a Sát Thủ does as a fight starts. */
export interface AssassinConfig {
  leapDelaySec: number;
  leapSec: number;
  landGap: number;
}

export interface UnitVisualConfig {
  textureKey: string;
  primaryColor: string;
  accentColor: string;
  shape: 'shield' | 'circle' | 'diamond' | 'triangle' | 'hex';
}

export interface UnitDefinition {
  id: string;
  nameKey: string;
  cost: number;
  origins: OriginId[];
  classes: ClassId[];
  baseStats: UnitBaseStats;
  ultimate: UnitUltimateConfig;
  /** Works for as long as the unit is on the field of the squad. */
  passive?: UnitPassive;
  visual: UnitVisualConfig;
}

/** A rule that a rare unit bends for the whole squad. */
export interface UnitPassive {
  descriptionKey: string;
  /** Every trait the squad has counts this many units more. */
  traitCount?: number;
  /** After a won camp: 1 gold for every `per` in hand, up to `max`. */
  interest?: { per: number; max: number };
}

/** Column 0..3 from the left, row 0..2 from the front. */
export interface GridCell {
  col: number;
  row: number;
}

export interface FormationConfig {
  /** How much less a unit takes from enemy shots while an ally stands ahead of it. */
  coverReductionPct: number;
}

export interface UnitInstance {
  instanceId: string;
  definitionId: string;
  star: StarLevel;
  deployed: boolean;
  gridCol?: number;
  gridRow?: number;
  /** Fragments and finished gear it wears, for this run only. */
  gear?: string[];
  /** Copies it took in at 3 stars, on the way to its awakening. */
  fed?: number;
  /** How many others were awake while this one still took copies in; each makes it take longer. */
  late?: number;
  /** The way it chose at 3 stars. */
  evolution?: string;
  /** The hero it became one with: it has their skill and families too. */
  fused?: string;
  /** Its nature, which two of the same hero need not share. */
  temper?: string;
}

export interface UnionConfig {
  unlockStage: number;
  /** Stars that both heroes need. */
  star: number;
  /** How long after its own skill the other one comes, and how strong. */
  delaySec: number;
  castPct: number;
  sizeMult: number;
  modifiers: StatModifier;
}

/** One of the two ways a unit can go at 3 stars. */
export interface UnitEvolution {
  id: string;
  /** Of its aura and its skills. */
  color: string;
  modifiers: StatModifier;
  effects?: Partial<GearEffects>;
  /** What its 3-star ultimate does differently. */
  mastery?: Partial<Omit<UltimateMastery, 'nameKey' | 'descriptionKey'>>;
}

/** By unit. */
export type Evolutions = Readonly<Record<string, UnitEvolution[] | undefined>>;

/** What finished gear does beyond stats; every number is a sum over the pieces worn. */
export interface GearEffects {
  /** Kills targets left with less than this share of health. Not bosses. */
  executePct: number;
  /** Share of each hit that also reaches the neighbours of the target. */
  splashPct: number;
  /** Share of the damage dealt that comes back as health. */
  lifestealPct: number;
  /** Extra damage per hit, as a share of the target's full health. */
  giantHitPct: number;
  manaPerHit: number;
  /** Attack speed for the first seconds of a fight. */
  openingHastePct: number;
  /** Chance to take nothing from a blow. */
  dodgePct: number;
  freezeChancePct: number;
  /** Power of the lightning that every few hits send out. */
  chainPct: number;
  /** Share of a melee blow thrown back at the attacker. */
  thornsPct: number;
  /** Damage taken by friends standing next to the wearer is cut by this much. */
  guardPct: number;
  /** Shield at the start of a fight, as a share of full health. */
  openingShieldPct: number;
  /** Gets up once per fight with this share of health. */
  revivePct: number;
  /** Each ultimate heals the whole squad by this share of its health. */
  castHealPct: number;
  /** Mana at the start of a fight, as a share of the full bar. */
  openingManaPct: number;
}

export interface GearDefinition {
  id: string;
  iconKey: string;
  color: string;
  modifiers: StatModifier;
  effects?: Partial<GearEffects>;
}

export interface CraftedGear extends GearDefinition {
  from: [string, string];
  effects: Partial<GearEffects>;
}

export interface GearConfig {
  slotsPerUnit: number;
  fragmentsPerCamp: number;
  fragmentsPerElite: number;
  splashRadius: number;
  /** Every how many hits the lightning strikes, and how many enemies it reaches. */
  chainEvery: number;
  chainTargets: number;
  /** How much of `giantHitPct` still counts against bosses. */
  giantHitBossPct: number;
  openingHasteSec: number;
  fragments: GearDefinition[];
  crafted: CraftedGear[];
}

export interface UnitEffectiveStats {
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  maxMana: number;
  manaRegenPct: number;
  hpRegenPctPerSec: number;
  skillPowerPct: number;
  critChancePct: number;
  critDamagePct: number;
  damageReductionPct: number;
}

export interface StarScalingEntry {
  hpMult: number;
  atkMult: number;
  defMult: number;
  skillMult: number;
}

export type StarScalingTable = Record<'1' | '2' | '3', StarScalingEntry>;

/** Gold a unit costs, as the shop's weights are keyed. */
export type UnitCost = '1' | '2' | '3' | '4' | '5';

export interface TierWeightEntry {
  minLevel: number;
  weights: Record<UnitCost, number>;
}

/** What a unit of 3 stars becomes with enough spare copies. */
export interface AwakeningConfig {
  copiesByCost: Record<UnitCost, number>;
  /** More copies for each other hero who is awake already. */
  latePct: number;
  modifiers: StatModifier;
  /** Of its ultimate. */
  powerMult: number;
  /** The ultimate comes a second time, with this share of its power. */
  secondCastPct: number;
  secondCastDelaySec: number;
  sizeMult: number;
}

export interface ShopConfig {
  awakening: AwakeningConfig;
  slotsCount: number;
  rerollCost: number;
  /** Every so many rerolls the next ones cost 1 more, up to `most`; a won camp resets it. */
  rerollRise: { every: number; most: number };
  /** For every so many copies of a hero the player has, the next one costs `gold` more. */
  priceRise: { copies: number; gold: number; /** On top, for each step from three stars on. */ fullStarGold: number };
  sellRefundRatio: number;
  benchCapacity: number;
  /** How much likelier a unit the player already has is than another of its cost. */
  ownedWeight: number;
  /** The same for a pinned unit, owned or not. */
  pinnedWeight: number;
  maxPinned: number;
  /** How long a sale can be taken back. */
  undoSec: number;
  tierWeightsByLevel: TierWeightEntry[];
}

export interface UnitsConfigFile {
  units: UnitDefinition[];
  starScaling: StarScalingTable;
  shopConfig: ShopConfig;
  formation: FormationConfig;
  summons: SummonDefinition[];
  control: ControlConfig;
  assassin: AssassinConfig;
  burn: BurnConfig;
}

export interface BurnConfig {
  sec: number;
  tickSec: number;
  /** How far fire jumps from a fallen foe. */
  spreadRadius: number;
}

export interface SynergyThreshold {
  count: number;
  labelKey: string;
  modifiers: StatModifier;
  effects?: Partial<RunEffects>;
}

export interface SynergyDefinition {
  id: SynergyId;
  kind: SynergyKind;
  nameKey: string;
  descriptionKey: string;
  color: string;
  appliesTo: 'all' | 'trait_units';
  thresholds: SynergyThreshold[];
}

export interface SynergyStatus {
  id: SynergyId;
  kind: SynergyKind;
  count: number;
  activeThreshold: number;
  nextThreshold: number | null;
  activeModifiers: StatModifier | null;
}

export interface SynergiesConfigFile {
  synergies: SynergyDefinition[];
}

export type CommanderSkillEffect =
  | 'aoe_heal'
  | 'squad_haste'
  | 'loot_magnet_aoe'
  | 'meteor_stun'
  /** Calls helpers into the fight; power is their strength in percent. */
  | 'summon'
  /** Hurts and holds everyone around the nearest enemy. */
  | 'snare'
  /** A shield for the whole squad; may freeze enemies standing next to it. */
  | 'squad_shield'
  /** A spring that keeps healing whoever stands near. */
  | 'heal_zone'
  /** Pierces everyone on a line towards the nearest enemy and freezes them. */
  | 'ice_lance'
  /** Hurts and freezes everyone around the Commander. */
  | 'freeze_nova'
  /** Calls the enemies that fell last to fight for the squad. */
  | 'raise_fallen'
  /** Hurts everyone around the nearest enemy and heals the Commander with it. */
  | 'soul_drain'
  /** Enemies around the nearest one suffer more from every blow; power is how much, in percent. */
  | 'curse'
  /** Fills a share of every unit's mana. */
  | 'blood_pact'
  /** Notes fly out one after the other, at the nearest enemies in turn. */
  | 'note_volley'
  /** Heals the squad and fills some mana. */
  | 'encore';

/** How well a skill was timed. */
export type BeatVerdict = 'perfect' | 'good' | 'off';

export interface RhythmConfig {
  minPulseSec: number;
  /** Largest distance from the beat. */
  perfectSec: number;
  goodSec: number;
  /** Tempo when no music has been played yet. */
  restBpm: number;
  maxCombo: number;
  /** The song dies away this long after the last skill on the beat. */
  holdSec: number;
  damagePctPerCombo: number;
  hastePctPerCombo: number;
  /** Added to the skill itself. */
  powerPct: Record<BeatVerdict, number>;
}

export interface SongState {
  combo: number;
  quietSec: number;
}

export interface CommanderDefinition {
  cloth: ClothColor;
  id: string;
  nameKey: string;
  descriptionKey: string;
  textureKey: string;
  color: string;
  /** Campaign stage that has to be cleared first. */
  unlockStage: number;
  skills: string[];
  /** Skills pressed on the beat of the music do more. */
  rhythm?: boolean;
  /** For the whole squad, all run long. */
  modifiers?: StatModifier;
  effects?: Partial<RunEffects>;
}

/** Something that happens on top of a skill: `pct` of its power, or `flat`, which grows with the skill. */
export interface SkillAfter {
  kind: 'burn' | 'spring' | 'blast' | 'freeze' | 'pull' | 'shield' | 'heal' | 'mana';
  at?: 'commander' | 'target';
  pct?: number;
  flat?: number;
  radius?: number;
  sec?: number;
}

/** The skill is cast again a moment later, on another enemy if there is one. */
export interface SkillEcho {
  times: number;
  powerPct: number;
  delaySec: number;
}

/** Changes what a skill does. */
export interface SkillTwist {
  powerPct?: number;
  cooldownPct?: number;
  radiusPct?: number;
  hpCostPct?: number;
  /** More helpers. */
  count?: number;
  echo?: SkillEcho;
  after?: SkillAfter[];
}

export interface PathStep {
  /** For the Commander alone. */
  commander?: StatModifier;
  effects?: Partial<RunEffects>;
  twists?: Record<string, SkillTwist>;
}

export interface CommanderPath {
  id: string;
  steps: PathStep[];
}

export interface PathConfig {
  /** Points needed for each step. */
  points: number[];
  campPoints: number;
  bossPoints: number;
  /** Two ways for every Commander. */
  commanders: Record<string, CommanderPath[]>;
}

export interface ActiveSkillDefinition {
  element?: ElementId;
  id: string;
  nameKey: string;
  descriptionKey: string;
  effect: CommanderSkillEffect;
  cooldownSec: number;
  radius: number;
  durationSec: number;
  powerValue: number;
  levelScalingPct: number;
  color: string;
  iconKey: string;
  sfx?: string;
  summonId?: string;
  count?: number;
  /** For `encore`. */
  manaPct?: number;
  /** Width of a lance. */
  width?: number;
  /** Enemies this close to a shielded unit freeze for `durationSec`. */
  freezeRadius?: number;
  /** Paid with the Commander's own health, in percent of the most they can have. */
  hpCostPct?: number;
  /** Share of the damage dealt that heals the Commander. */
  healPct?: number;
  /** Set by twists. */
  echoes?: SkillEcho[];
  after?: SkillAfter[];
}

export interface PassiveTalentDefinition {
  id: string;
  nameKey: string;
  descriptionKey: string;
  maxRank: number;
  baseCost: number;
  costGrowth: number;
  effectPerRank: StatModifier;
}

export interface CommanderBaseStats {
  hp: number;
  atk: number;
  def: number;
  moveSpeed: number;
  magnetRadius: number;
}

export interface CommanderEffectiveStats extends CommanderBaseStats {
  skillPowerPct: number;
  hpRegenPctPerSec: number;
  damageReductionPct: number;
}

export type StatKey = keyof UnitEffectiveStats | keyof CommanderEffectiveStats;

/** The numbers of the Commander and every hero of the run, as they are right now. */
export interface StatSheet {
  /** `commander` or the instance of a hero. */
  focus: string;
  commander: { id: string; hp: number; stats: CommanderEffectiveStats };
  units: Array<{ unit: UnitInstance; hp: number; stats: UnitEffectiveStats }>;
}

export interface SkillsConfigFile {
  commanderBaseStats: CommanderBaseStats;
  activeSkills: ActiveSkillDefinition[];
  passiveTalents: PassiveTalentDefinition[];
}

export interface ItemTemplate {
  id: string;
  nameKey: string;
  slot: EquipmentSlot;
  baseStats: StatModifier;
  iconKey: string;
  /** Only a hidden boss gives it. */
  secret?: boolean;
  /** What it does on top of its stats once ancient. */
  ancient?: Partial<GearEffects>;
}

/** Items since the last one this good. */
export type LuckState = Record<PityRarity, number>;

export type GroundKind = 'grass' | 'fire' | 'ash' | 'water' | 'ice';

export interface GroundCell {
  column: number;
  row: number;
  kind: GroundKind;
}

interface GroundPatches {
  /** How many at each fight; a fraction is a chance. */
  perFight: number;
  cells: [number, number];
}

export interface GroundConfig {
  cell: number;
  stepSec: number;
  fireSec: number;
  /** Chance per second that a burning cell lights the next one. */
  spreadPerSec: number;
  windBoost: number;
  rainQuench: number;
  puddleSec: number;
  iceSec: number;
  spawnRoom: number;
  patchFrom: number;
  patchTo: number;
  tickSec: number;
  burnPctPerSec: { commander: number; unit: number; enemy: number };
  shock: { commanderPct: number; unitPct: number; enemyPct: number; bossPct: number; enemyStunSec: number; againSec: number };
  /** What fire does to a boss, compared to others. */
  bossShare: number;
  warnEverySec: number;
  stages: Record<string, { grass?: GroundPatches; water?: GroundPatches }>;
}

export interface DiegeticConfig {
  /** The light of the Commander's lantern; pairs are for no health and full health. */
  lantern: { steps: Array<{ fromPct: number; color: string }>; glowPx: [number, number]; glowAlpha: [number, number]; weakPct: number };
  /** One orb for each skill, on an ellipse around the Commander. */
  orbs: { radius: number; squash: number; turnSec: number; size: number; coolSize: number; coolAlpha: number };
  wagon: { gapPx: number; size: number; tapPx: number; stepPx: number };
}

export interface SurpriseConfig {
  /** A chest that is opened may turn into a better one, step by step. */
  chest: { stepSec: number; steps: Array<{ chancePct: number; rarity: Rarity }> };
  /** The chest that runs away; `chancePct` is for each camp won. */
  runner: {
    chancePct: number;
    startPx: number;
    speed: number;
    sec: number;
    catchPx: number;
    coinEverySec: number;
    coinGold: number;
    caughtGold: number;
    minRarity: Rarity;
  };
  /** Chance of one more item for each broken part of the boss. */
  bossParts: { chancePct: number; minRarity: Rarity };
}

export interface LootLook {
  /** Width and height of the pillar of light. */
  beam: [number, number];
  glow: number;
  sparks: number;
  sound: string;
  shake: ShakeStrength | null;
  /** Shines through the fog. */
  fromAfar: boolean;
}

export interface LootConfig {
  /** From `softFrom` misses the chance grows; item number `sureAt` is always one. */
  pity: Record<PityRarity, { softFrom: number; sureAt: number }>;
  /** Share of an ancient effect the squad gets when the Commander wears the piece. */
  commanderSharePct: number;
  looks: Record<Rarity, LootLook>;
}

export interface ItemInstance {
  instanceId: string;
  templateId: string;
  rarity: Rarity;
  enhanceLevel: number;
  equippedBy: string | null;
  /** A second line written by the smith. */
  sub?: SubStat;
}

export interface SubStat {
  stat: keyof StatModifier;
  value: number;
}

/** What was spent at the market, and what is waiting there. */
export interface MarketState {
  /** The week `bought` and `rolls` belong to. */
  weekKey: string;
  bought: string[];
  rolls: number;
  /** Pieces of an ancient item. */
  shards: number;
  /** A new second line the player has not decided on yet. */
  offer: { itemId: string; sub: SubStat } | null;
  /** Eaten at the start of the next run. */
  feast: string | null;
  decor: string[];
  outfits: string[];
}

export interface FeastDefinition {
  id: string;
  cost: number;
  gold?: number;
  squad?: StatModifier;
}

export interface MarketConfig {
  reforge: {
    minRarity: Rarity;
    baseCost: number;
    costStep: number;
    maxCost: number;
    /** A line is worth this much of its value. */
    rollPct: [number, number];
    lines: SubStat[];
  };
  /** One without a rarity is a shard. */
  goods: Array<{ id: string; cost: number; rarity?: Rarity }>;
  shardsForAncient: number;
  feasts: FeastDefinition[];
  decor: Array<{ id: string; key: string; stage: number; cost: number; x: number; y: number; size: number }>;
  outfits: Array<{ id: string; cost: number }>;
}

export interface RarityConfigEntry {
  id: Rarity;
  nameKey: string;
  color: string;
  statMultiplier: number;
  dropWeightBase: number;
  dropWeightStageScale: number;
  /** First stage that can give it. */
  dropMinStage?: number;
}

export interface EnhanceConfig {
  maxLevel: number;
  baseGoldCost: number;
  costPerLevel: number;
  statBonusPerLevelPct: number;
  /** Off the price, thanks to the forge of the village. */
  discountPct?: number;
}

export interface FusionConfig {
  requiredCopies: number;
  keepHighestEnhance: boolean;
}

export interface ItemsConfigFile {
  templates: ItemTemplate[];
  rarities: Record<Rarity, RarityConfigEntry>;
  enhanceConfig: EnhanceConfig;
  fusionConfig: FusionConfig;
}

export type BossAbility =
  | { kind: 'summon'; telegraphSec: number; archetypeId: string; count: number; maxAlive: number }
  | { kind: 'charge'; telegraphSec: number; width: number; length: number; damageMult: number }
  | {
      kind: 'bullet_ring';
      telegraphSec: number;
      bullets: number;
      waves: number;
      waveGapSec: number;
      speed: number;
      range: number;
      bulletRadius: number;
      damageMult: number;
    }
  /** Lava bursts out under the Commander and the squad, and stays for a while. */
  | { kind: 'eruption'; telegraphSec: number; count: number; radius: number; damageMult: number; poolSec: number }
  /** A beam that turns past the Commander, one strip after the other. */
  | { kind: 'sweep'; telegraphSec: number; beams: number; stepSec: number; arcDeg: number; width: number; length: number; damageMult: number }
  /** Strikes that follow the Commander step by step. */
  | { kind: 'chase'; telegraphSec: number; count: number; gapSec: number; radius: number; damageMult: number }
  /** Only one circle is safe for the Commander. */
  | { kind: 'refuge'; telegraphSec: number; radius: number; distance: number; damageMult: number }
  /** Draws the Commander in, then bursts. */
  | { kind: 'whirlpool'; telegraphSec: number; radius: number; reach: number; pullPxPerSec: number; damageMult: number }
  /** Hits the whole grid row that holds the most units. */
  | { kind: 'row_strike'; telegraphSec: number; damageMult: number }
  /** The boss heals itself, unless it is stunned in time. */
  | { kind: 'mend'; telegraphSec: number; healPct: number }
  /** Whatever the Commander could do, turned against them. */
  | { kind: 'mimic'; telegraphSec: number };

/** How a squad and its Commander come out of a mirror. */
export interface MirrorConfig {
  /** Strength of the reflections in the first and in the last camp, compared with the squad. */
  statPct: [number, number];
  goldReward: number;
  expReward: number;
  tint: string;
  /** By skill of a Commander. */
  moves: Record<string, BossAbility>;
}

/** Extra moves a boss gains once its HP falls to `hpPct`. */
export interface BossPhaseConfig {
  hpPct: number;
  firstDelaySec: number;
  intervalSec: number;
  abilities: BossAbility[];
}

export interface EnemyBossConfig {
  slamCooldownSec: number;
  slamTelegraphSec: number;
  slamRadius: number;
  slamDamageMult: number;
  /** From the first to the last one, each at less health than the one before. */
  phases?: BossPhaseConfig[];
}

export type TerrainKind = 'ice' | 'lava';

/** An ellipse of special ground. */
export interface TerrainPatch {
  kind: TerrainKind;
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface TerrainLook {
  tile: string;
  color: string;
  rim: string;
  shore: string;
}

export interface TerrainConfig {
  /** How fast the Commander's speed follows the stick on ice, per second. */
  iceGrip: number;
  lavaTickSec: number;
  lavaCommanderPctPerSec: number;
  lavaUnitPctPerSec: number;
  lavaEnemyPctPerSec: number;
  warnEverySec: number;
  triesPerPatch: number;
  /** Height of a patch as a share of its width. */
  flatness: [number, number];
  spawnRoom: number;
  patchGap: number;
  lavaPathRoom: number;
  lavaGoalRoom: number;
  looks: Record<TerrainKind, TerrainLook>;
}

/** What a monster does besides walking up and hitting. */
export type EnemyBehavior =
  /** Runs in, lights its fuse and blows up. Killing or stunning it first stops the blast. */
  | { kind: 'exploder'; fuseSec: number; radius: number; damageMult: number }
  /** Puts the strongest hero in chains, until the time is up or it is killed or stunned. */
  | { kind: 'jailer'; everySec: number; firstSec: number; holdSec: number; range: number }
  /** Jumps over the front line onto whoever shoots from the back. */
  | { kind: 'leaper'; everySec: number; firstSec: number; damageMult: number }
  /** Throws a flask at the weakest hero: nobody near it can be healed for a while. */
  | { kind: 'plague'; everySec: number; firstSec: number; warnSec: number; holdSec: number; radius: number; damageMult: number }
  /** Mends the friend that needs it most. */
  | { kind: 'healer'; intervalSec: number; healPct: number; range: number }
  /** Aimed blows from the front lose this much. */
  | { kind: 'shield'; blockPct: number }
  /** Heads for the gate, whoever stands in the way, and hits it this many times harder. */
  | { kind: 'breaker'; gateMult: number }
  /** A unit of a friend's squad, using the skill it has there. */
  | {
      kind: 'caster';
      effect: UnitUltimateConfig['effect'];
      nameKey: string;
      everySec: number;
      power: number;
      radius: number;
      holdSec: number;
      targets: number;
    };

export interface EnemyArchetype {
  /** Walks through lava unharmed. */
  lavaProof?: boolean;
  /** Its shots fly straight in any wind. */
  windProof?: boolean;
  id: string;
  nameKey: string;
  role: 'melee' | 'ranged' | 'tank' | 'boss';
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  goldReward: number;
  expReward: number;
  color: string;
  radius: number;
  bossConfig?: EnemyBossConfig;
  /** Health its parts are measured by, when its own is out of proportion. */
  partsHp?: number;
  behavior?: EnemyBehavior;
  /** What can be broken off it, when that is not what is usual for its id. */
  parts?: BossPart[];
  /** Drawn like this instead of by its id. */
  textureKey?: string;
  star?: StarLevel;
  /** Set for elites: they always drop an item at least this good. */
  dropMinRarity?: Rarity;
}

/** Something strange about all foes of one camp. */
export interface MutationDefinition {
  id: string;
  color: string;
  hpPct?: number;
  attackSpeedPct?: number;
  movePct?: number;
  /** Falls apart into smaller ones. */
  split?: { count: number; statPct: number };
  /** Part of each close blow that comes back, up to a share of the attacker's health. */
  reflectPct?: number;
  reflectCapPct?: number;
  /** Out of sight and out of reach by turns. */
  veil?: { hiddenSec: number; shownSec: number };
  /** Heals by this part of the damage it deals. */
  leechPct?: number;
  /** Blows that do nothing at first. */
  bubbles?: number;
  /** Blows up a moment after it fell. */
  burst?: { radius: number; fuseSec: number; damageMult: number };
}

export interface MutationConfig {
  /** Stages before this one have none. */
  fromStage: number;
  chancePct: number;
  /** Extra gold of its foes. */
  goldPct: number;
  /** Gear pieces for clearing the camp. */
  fragments: number;
  /** How much harder it looks when scouted. */
  dangerMult: number;
  kinds: MutationDefinition[];
}

export interface MutationRoll {
  campId: string;
  mutationId: string;
}

export interface CampEnemySpawn {
  archetypeId: string;
  count: number;
}

export interface CampDefinition {
  id: string;
  x: number;
  y: number;
  aggroRadius: number;
  enemies: CampEnemySpawn[];
  /** So many of the player's own squad step out of the mirrors to fight along. */
  mirror?: number;
  /** On the dangerous side of a fork, where there is more to gain. */
  risky?: boolean;
  /** Groups that arrive later in the same fight. */
  later?: CampEnemySpawn[][];
  lootChance: number;
}

export interface ChestDefinition {
  id: string;
  x: number;
  y: number;
  gold: number;
  exp: number;
  guaranteedItem: boolean;
  locked: boolean;
}

export interface ShrineDefinition {
  id: string;
  x: number;
  y: number;
  healPct: number;
  cooldownSec: number;
}

export interface BossDefinition {
  id: string;
  archetypeId: string;
  x: number;
  y: number;
  aggroRadius: number;
  goldReward: number;
  expReward: number;
  guaranteedRarityMin: Rarity;
}

/** A stage where the enemies come in waves and the gate has to hold. */
export interface SiegeConfig {
  gate: { x: number; y: number; hp: number };
  /** Time to explore before the first wave, and between waves. */
  firstRestSec: number;
  restSec: number;
  /** Between two groups of the same wave. */
  groupGapSec: number;
  /** Share of the gate that is mended for free after a wave. */
  mendPct: number;
  repair: { gold: number; pct: number };
  secPerEarlyGold: number;
}

export interface SiegeProgress {
  gatePct: number;
  /** Until the next wave comes. */
  restSec: number;
}

export type SecretMetric =
  /** Seconds without a step, outside of fights. */
  | 'stillSec'
  | 'goldHeld'
  /** Camps in a row without losing anyone. */
  | 'flawlessCamps'
  /** Siege waves called before their time. */
  | 'earlyWaves'
  /** Camps beaten on the dangerous side of a fork. */
  | 'riskyCamps'
  /** Chests taken from the sea bed. */
  | 'seaChests'
  /** Camps beaten within `withinSec`. */
  | 'fastCamps'
  /** Chests taken right at the edge of the lava. */
  | 'hotChests';

/** A boss the stage only shows to those who do the right thing. */
export interface SecretDefinition {
  metric: SecretMetric;
  goal: number;
  /** For `fastCamps`. */
  withinSec?: number;
  bossId: string;
  /** Its prize, found nowhere else. */
  itemId: string;
  goldReward: number;
  expReward: number;
  aggroRadius: number;
}

export interface SecretProgress {
  count: number;
  /** The player already had a hint in this run. */
  stirred?: boolean;
  /** Where the boss waits. */
  at?: { x: number; y: number };
  beaten?: boolean;
}

/** A piece of ground in the sky, seen from above as an ellipse. */
export interface Island {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface IslandLayout {
  bridgeWidth: number;
  islands: Island[];
  /** Pairs of island ids. */
  bridges: Array<[string, string]>;
  /** Entering one route makes the others fall. */
  forks: Array<{ routes: string[][] }>;
  /** Where travellers may wait. */
  eventSpots: Array<{ x: number; y: number }>;
}

export interface WindConfig {
  calmSec: number;
  gustSec: number;
  /** Chance that a gust carries off a shot flying `fullRange` or further. */
  missPct: number;
  fullRange: number;
  /** How far beside its target such a shot lands. */
  driftPx: number;
}

export interface SnowBank {
  x: number;
  y: number;
  /** Where it ends up. */
  to: { x: number; y: number };
  /** At 1 it comes loose. */
  load: number;
  state: 'still' | 'loose' | 'gone';
  /** Seconds until it slides, or is there again. */
  left: number;
}

export interface SnowConfig {
  sideX: number;
  upY: number;
  width: number;
  /** Blows this near shake it. */
  reach: number;
  warnSec: number;
  slideSec: number;
  againSec: number;
  settlePerSec: number;
  /** `push` is for every second the Commander leans on it. */
  load: { push: number; element: number; heavy: number };
  foePct: number;
  bossPct: number;
  unitPct: number;
  commanderPct: number;
  stunSec: number;
  pushPx: number;
}

export type WindWeight = 'light' | 'heavy' | 'boss';

export interface SeaCurrent {
  x: number;
  y: number;
  angle: number;
}

export interface CurrentsConfig {
  length: number;
  width: number;
  /** How far from the middle of a camp, from and to. */
  away: [number, number];
  pxPerSec: number;
  heavyShare: number;
  bossShare: number;
}

export interface NatureConfig {
  snow: SnowConfig;
  wind: {
    pxPerSec: Record<WindWeight, number>;
    commanderPx: number;
    edgePx: number;
    /** What slipping off the edge costs. */
    foePct: number;
    unitPct: number;
    backPx: number;
    stunSec: number;
  };
  currents: CurrentsConfig;
  bubbles: {
    everySec: number;
    most: number;
    lifeSec: number;
    radius: number;
    risePxPerSec: number;
    within: number;
    healPct: number;
    hastenSec: number;
    unitMana: number;
    trapSec: number;
  };
}

/** A stretch of sea bed that can only be walked while the tide is out. */
export interface TideFlat {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface TideConfig {
  lowSec: number;
  highSec: number;
  /** How long the water takes from one mark to the other. */
  turnSec: number;
  /** The share of the way up from which nobody can stand in it. */
  deepFrom: number;
  /** What it costs the Commander to be washed ashore, in percent of full HP. */
  washPct: number;
  /** How far from the middle of a fight one can stand. */
  room: { low: number; high: number };
  /** Below this much HP the boss of the stage keeps the water in. */
  bossHoldsPct: number;
  flats: TideFlat[];
  eventSpots: Array<{ x: number; y: number }>;
}

/** Lava that climbs up the map behind the player. Distances are in px. */
export interface LavaConfig {
  /** How long it sleeps at the start of a run. */
  waitSec: number;
  pxPerSec: number;
  fightPxPerSec: number;
  /** How far below the starting point it begins. */
  startBelow: number;
  /** It never falls farther behind the Commander than this. */
  maxBehind: number;
  /** How far below the middle of a fight it stays. */
  room: number;
  /** The same, once the boss has woken the mountain. */
  bossRoom: number;
  /** Below this much HP the boss of the stage does so. */
  bossWakesPct: number;
  bossPxPerSec: number;
  /** Outside of fights it stops this far below the boss. */
  stopBelowBoss: number;
  /** What it costs the Commander to touch it, in percent of full HP a second. */
  burnPct: number;
  /** A chest this close to the edge counts for the secret of the stage. */
  hotPx: number;
}

export interface RegionWall {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Either of these makes it go away. */
  opensWith?: { quest?: string; find?: string };
  /** One picture for the whole wall; a cliff without it. */
  art?: string;
}

export interface RegionFind {
  id: string;
  x: number;
  y: number;
  art: string;
}

export interface RegionQuest {
  id: string;
  giver: string;
  after?: string[];
  goal: { camps?: string[]; finds?: string[]; boss?: boolean };
  reward: WorldEventReward & { gold?: number };
  /** Who walks along from then on. */
  companion?: string;
  /** Two ways to end it, each with a reward of its own on top. */
  choices?: Array<{ id: string; reward: WorldEventReward & { gold?: number }; /** Whoever falls is carried home for free. */ safe?: boolean }>;
}

/** How far the player is in the open valley. */
export interface RegionProgress {
  quests: Record<string, 'active' | 'done'>;
  finds: string[];
  choices: Record<string, string>;
}

/** What stays of the regions between runs. */
export interface RegionsSave {
  /** Where the last run was, so the game opens there again. */
  at: string | null;
  /** How often each was freed. */
  wins: Record<string, number>;
  /** The squad that arrived in each. */
  carry: Record<string, JourneyCarry>;
}

/** One of two things a companion learns at a level. */
export interface CompanionTalent {
  id: string;
  /** For the companion. */
  own?: StatModifier;
  /** For every hero of the squad. */
  squad?: StatModifier;
  /** Its skill hits harder, in percent. */
  skillPct?: number;
  /** Its skill reaches further, in percent. */
  reachPct?: number;
}

export interface CompanionDefinition {
  id: string;
  /** The hero whose body, basic numbers and skill it has. */
  unitId: string;
  /** Colour of its clothes, so it is not taken for that hero. */
  dye: OutfitDye;
  /** By level: at each of these levels one of two is chosen. */
  talents: Array<{ level: number; options: CompanionTalent[] }>;
  /** Levels at which it tells more of its story. */
  tales: number[];
}

export interface CompanionConfig {
  /** How many walk along at once. */
  most: number;
  size: number;
  levelCap: number;
  /** Experience from each level to the next. */
  expCurve: number[];
  campExp: number;
  bossExp: number;
  /** Somebody who already knows the player learns this instead of joining again. */
  againExp: number;
  /** Growth of health and attack per level after the first, in percent. */
  perLevelPct: number;
  /** Health and attack at level 1, in percent of the hero with one star. */
  basePct: number;
  /** From these levels on it looks like a hero of two and three stars. */
  starLevels: [number, number];
  companions: CompanionDefinition[];
}

export interface CompanionsSave {
  /** Everybody who joined, with all experience ever and the talents chosen. */
  known: Record<string, { exp: number; talents: string[] }>;
  /** Who walks along now. */
  along: string[];
}

/** What a villager says now. `chat` when there is nothing to do for them. */
export interface RegionTalk {
  villagerId: string;
  /** A companion who says hello instead of a villager. */
  companionId?: string;
  questId: string | null;
  status: 'offer' | 'active' | 'ready' | 'chat';
}

/** One large map with a village, quests, a cave and ways that open later. */
export interface RegionConfig {
  /** The one that has to be freed first. */
  after?: string;
  /** Pictures of its houses and cliffs. */
  art: { house: string; cliff: string; /** Colours the gates and caves, which all regions share. */ tint?: string };
  /** What somebody brings who comes without a squad from the region before. */
  bare?: { gold: number; slots: number };
  /** The most gold a squad may bring along, so that the shop still matters. */
  purse?: number;
  stage: StageDefinition;
  home: { x: number; y: number; radius: number };
  /** Gold lost when the squad is carried home. */
  fallGoldPct: number;
  winGold: number;
  winExp: number;
  /** What beating it again pays, compared to the first time. */
  againPct: number;
  houses: Array<{ x: number; y: number; size: number; flip?: boolean }>;
  villagers: Array<{ id: string; x: number; y: number; needsFind?: string; size?: number }>;
  walls: RegionWall[];
  warps: Array<{ id: string; x: number; y: number; to: { x: number; y: number } }>;
  /** Closed off from the rest: `way` and `out` are the warps in and out. */
  rooms: Array<{ x: number; y: number; w: number; h: number; way: string; out: string }>;
  /** How near the Commander comes to a villager before they talk. */
  talkPx: number;
  /** How near a find or a warp works. */
  checkPx: number;
  /** Half the width of the Commander, for walls. */
  body: number;
  finds: RegionFind[];
  quests: RegionQuest[];
}

export interface StageDefinition {
  /** Worn tracks drawn by hand instead of one from camp to camp. */
  trails?: Array<Array<{ x: number; y: number }>>;
  /** Above this line the land looks like another stage. */
  north?: { untilY: number; lookOf: string };
  lava?: LavaConfig;
  tide?: TideConfig;
  islands?: IslandLayout;
  wind?: WindConfig;
  secret?: SecretDefinition;
  siege?: SiegeConfig;
  /** Special ground, spread anew each run. */
  terrain?: Array<{ kind: TerrainKind; count: number; size: [number, number] }>;
  id: string;
  index: number;
  nameKey: string;
  descriptionKey: string;
  recommendedPower: number;
  mapWidth: number;
  mapHeight: number;
  tileSize: number;
  spawnPoint: { x: number; y: number };
  camps: CampDefinition[];
  chests: ChestDefinition[];
  shrines: ShrineDefinition[];
  boss: BossDefinition;
  /** Who may join one of the later camps, and how often. */
  elite: { archetypeId: string; chancePct: number };
  themeColor: string;
  fogColor: string;
  enemyStatScale: number;
  /** Strength of the first and the last camp, on top of enemyStatScale. */
  campRamp: [number, number];
  /** Strength of the boss, on top of enemyStatScale. */
  bossStatMult: number;
}

/** Rules for rearranging a stage at the start of a run. Distances are in world pixels. */
export interface PacingConfig {
  /** Maps that fit and are compared before one is taken. */
  candidates: number;
  /** Something of another kind should come this often. */
  everySec: number;
  fightSec: number;
  stopSec: number;
  speed: number;
  clumpPx: number;
  repeatCost: number;
  clumpCost: number;
}

export type MarkKind = 'boss' | 'camp' | 'chest' | 'shrine' | 'event';

export interface LandmarkConfig {
  /** Part of the view that the panels cover, in pixels of the page. */
  edgeInset: { top: number; right: number; bottom: number; left: number };
  edgeFadePx: number;
  edgeSize: number;
  edgeIcon: number;
  /** The one the player is being sent to. */
  edgeCalled: number;
  /** It stays below the guide, which hangs at the top: this replaces `edgeInset.top`. */
  calledTop: number;
  /** How much the lair grows there while the player comes closer. */
  edgeLair: number;
  lairSize: number;
  /** `reach` is how far off it can be seen. */
  looks: Record<MarkKind, { color: string; reach: number; glow: number }>;
}

export interface RunVariationConfig {
  rhythm: PacingConfig;
  terrain: TerrainConfig;
  eventsPerRun: number;
  layoutTries: number;
  triesPerPoint: number;
  campMargin: number;
  campJitterY: number;
  bossJitterX: number;
  zoneGap: number;
  spawnClearance: number;
  propMargin: number;
  propJitterY: number;
  propZoneGap: number;
  propGap: number;
}

export interface WorldEventReward {
  exp?: number;
  healPct?: number;
  itemMinRarity?: Rarity;
  squadBuffs?: StatModifier;
  /** Gear fragments to pick up. */
  fragments?: number;
  /** Opens a choice of relics. */
  relic?: boolean;
  /** A unit of this cost joins for free. */
  unitCost?: number;
  /** One more of a unit in the squad joins for free. */
  copyUnit?: boolean;
  /** Another event that comes after this many more camps. */
  followUp?: { eventId: string; camps: number };
}

/** An event promised by an earlier one. It has a place once it came. */
export interface FollowUp {
  id: string;
  eventId: string;
  dueAtCamps: number;
  at?: { x: number; y: number };
}

export interface WorldEventChoice {
  id: string;
  labelKey: string;
  goldCost?: number;
  hpCostPct?: number;
  /** Chance that the reward is given. Leave out for a sure thing. */
  successPct?: number;
  failHpCostPct?: number;
  reward?: WorldEventReward & { gold?: number };
  /** Enemies to beat first; the reward comes with the victory. */
  fight?: CampEnemySpawn[];
  /** What happened, told afterwards. */
  resultKey?: string;
  /** Walks away; the event can be visited again. */
  leaves?: boolean;
}

export interface WorldEventDefinition {
  id: string;
  nameKey: string;
  descriptionKey: string;
  color: string;
  /** How often it is found; 0 for one that only follows from another. */
  weight: number;
  choices: WorldEventChoice[];
}

export interface WorldEventPoint {
  id: string;
  eventId: string;
  x: number;
  y: number;
}

export interface WorldEventOutcome {
  success: boolean;
  goldDelta: number;
  hpCostPct: number;
  reward: WorldEventReward;
}

export interface EventsConfigFile {
  variation: Omit<RunVariationConfig, 'terrain'>;
  events: WorldEventDefinition[];
}

export interface RunStage {
  terrain: TerrainPatch[];
  stage: StageDefinition;
  eventPoints: WorldEventPoint[];
  /** The camp led by an elite this run. */
  eliteCampId: string | null;
}

/** From `fromSec` on, and again every `everySec`, a boss hits `pct` percent harder. */
export interface BossRage {
  fromSec: number;
  everySec: number;
  pct: number;
}

export interface TierAffix {
  id: string;
  minTier: number;
  descriptionKey: string;
  enemyAttackSpeedPct?: number;
  bossCooldownPct?: number;
  shrineHealPct?: number;
  bossRage?: BossRage;
}

export interface TierConfig {
  maxTier: number;
  enemyStatPctPerTier: number;
  /** How much of that the first camp shows; it grows to all of it at the last one. */
  firstCampPct: number;
  rewardPctPerTier: number;
  lootStagePerTier: number;
  affixes: TierAffix[];
}

export interface TierModifiers {
  enemyStatMult: number;
  rewardMult: number;
  lootStageBonus: number;
  enemyAttackSpeedPct: number;
  bossCooldownPct: number;
  shrineHealPct: number;
  bossRage?: BossRage;
  affixes: TierAffix[];
}

export type DraftUpgradeKind = 'skill_upgrade' | 'skill_twist' | 'squad_buff' | 'max_slots' | 'run_effect';

/** Effects that change how a run plays instead of raising a stat. Percentages unless said otherwise. */
export interface RunEffects {
  /** Meteor leaves burning ground: share of its damage dealt every second. */
  meteorBurnPct: number;
  /** A fallen unit explodes for this share of its max HP. */
  deathBlastPct: number;
  /** A killed enemy explodes for this share of its max HP. */
  corpseBlastPct: number;
  /** Crits of basic attacks jump to another enemy for this share of the hit. */
  critBouncePct: number;
  /** The heal skill also burns enemies around the Commander for this share of the heal. */
  holyFirePct: number;
  /** The attack order fills this share of every unit's mana. */
  orderManaPct: number;
  /** Once per fight a fallen unit stands up with this share of its HP. */
  secondWindPct: number;
  /** Chance that a unit's basic attack freezes its target. */
  /** Normal attacks set foes on fire: this part of the attack while it burns. */
  burnPct: number;
  /** How many others catch fire when a burning foe falls. */
  burnSpread: number;
  freezeChancePct: number;
  /** Extra health and attack of summoned helpers. */
  summonPowerPct: number;
  /** The Commander takes this share of the blows on units nearby. */
  guardPct: number;
  /** What the Commander took for others bursts out around them, times this share. */
  guardReflectPct: number;
  /** Running through enemies hurts them for this share of the Commander's attack. */
  tramplePct: number;
  /** A helper that falls explodes for this share of its max HP. */
  helperBlastPct: number;
  /** Extra damage to frozen enemies. */
  shatterPct: number;
  /** Extra skill power with no health left; grows as health is lost. */
  bloodPowerPct: number;
  /** Helpers added to every summon. A number, not a percentage. */
  extraSummons: number;
}

/** Sizes and timings shared by the run effects. */
export interface RunEffectTuning {
  burnDurationSec: number;
  burnTickSec: number;
  deathBlastRadius: number;
  corpseBlastRadius: number;
  critBounceRange: number;
  helperBlastRadius: number;
  /** How near a unit has to be for the Commander to take its blows. */
  guardRadius: number;
  /** The Commander stops taking blows for others below this share of health. */
  guardFloorPct: number;
  guardBurstEverySec: number;
  guardBurstRadius: number;
  trampleEverySec: number;
  trampleRadius: number;
}

export interface DraftUpgradeDefinition {
  id: string;
  kind: DraftUpgradeKind;
  nameKey: string;
  descriptionKey: string;
  /** Offered only to the Commander who has this skill. */
  skillId?: string;
  buffModifiers?: StatModifier;
  slotDelta?: number;
  effects?: Partial<RunEffects>;
  twist?: SkillTwist;
  maxPicks: number;
  weight: number;
}

export interface DraftOption {
  upgradeId: string;
  kind: DraftUpgradeKind;
  nameKey: string;
  descriptionKey: string;
  skillId?: string;
  buffModifiers?: StatModifier;
  slotDelta?: number;
}

/** Help after losing a stage, per loss in a row. */
export interface ResolveConfig {
  maxStacks: number;
  hpPct: number;
  atkPct: number;
}

export interface ProgressionConfig {
  /** How many runs the history shows. */
  historyKept: number;
  startingGold: number;
  startingMaxSquadSlots: number;
  maxSquadSlotsCap: number;
  runLevelCap: number;
  runExpCurve: number[];
  runExpOverflowBase: number;
  runExpOverflowStep: number;
  commanderLevelCap: number;
  commanderExpCurve: number[];
  commanderExpOverflowBase: number;
  commanderExpOverflowStep: number;
  draftOptionsCount: number;
  lockedChestCampsRequired: number;
  /** Units a run begins with. */
  starterUnits: string[];
  runEffectTuning: RunEffectTuning;
  resolve: ResolveConfig;
  draftUpgrades: DraftUpgradeDefinition[];
}

export interface IdleConfig {
  minMinutes: number;
  /** After less time away the gains are added without a window. */
  showMinutes: number;
  maxHours: number;
  baseGoldPerMinute: number;
  baseExpPerMinute: number;
  goldStageMultiplier: number;
  expStageMultiplier: number;
  minutesPerLootChest: number;
  maxLootChests: number;
  /** How many stages one cleared difficulty tier is worth. */
  stagesPerTier: number;
}

export interface StagesConfigFile {
  enemyArchetypes: EnemyArchetype[];
  stages: StageDefinition[];
  progressionConfig: ProgressionConfig;
  idleConfig: IdleConfig;
  tierConfig: TierConfig;
}

export interface ShopSlot {
  slotIndex: number;
  unitId: string | null;
  cost: number;
  sold: boolean;
  /** Stays when the shop is refreshed. */
  locked?: boolean;
}

export interface ShopState {
  slots: ShopSlot[];
  /** Units the player is looking for, oldest first. */
  pinned?: string[];
  rerollCost: number;
  /** Since the last won camp. */
  rerolls?: number;
  freeRerolls?: number;
}

export interface MergeEvent {
  definitionId: string;
  fromStar: StarLevel;
  toStar: StarLevel;
  consumedInstanceIds: string[];
  resultInstanceId: string;
  /** Set when a copy went into a unit of 3 stars. */
  awakening?: { fed: number; needed: number; isAwake: boolean };
}

export interface RunState {
  stageId: string;
  /** Only in the open valley. */
  region?: RegionProgress;
  /** Who leads this run. */
  commanderId: string;
  tier: number;
  gold: number;
  runLevel: number;
  runExp: number;
  maxSquadSlots: number;
  roster: UnitInstance[];
  /** Fragments and gear nobody wears. */
  gearBag: string[];
  /** The way the player chose before the run. */
  route?: RouteStop[];
  streak?: Streak;
  /** Heroes that can still be traded in before the next camp. */
  trades?: number;
  /** Heroes to choose one from; kept so that leaving the game does not roll again. */
  pick?: PickOffer[] | undefined;
  /** Relics chosen in this run, oldest first. */
  relics: string[];
  shop: ShopState;
  skillLevels: Record<string, number>;
  squadBuffs: StatModifier;
  draftPickCounts: Record<string, number>;
  clearedCampIds: string[];
  openedChestIds: string[];
  resolvedEventIds: string[];
  followUps?: FollowUp[];
  campfire?: CampfireSeat;
  /** Camps that prepared for the way the player fights. */
  answers?: Record<string, HabitId>;
  /** How easily the last camps were won. */
  heat?: number;
  /** How much less each hero hurts foes who know them, and how much more they hurt back, in percent. */
  wary?: Record<string, number>;
  /** The foe that changed sides, and how many camps in a row nobody did. */
  tamed?: string;
  /** What happened so far, for the comic at the end. */
  diary?: RunBeat[];
  /** The bet on the next fight. */
  wager?: Wager | undefined;
  /** Two heroes became one; that works once per run. */
  hasFused?: boolean;
  tameMisses?: number;
  /** The answers so far, the latest at the end. */
  given?: HabitId[];
  secret?: SecretProgress;
  bossDefeated: boolean;
  /** Only while climbing the endless tower. */
  tower?: TowerProgress;
  challenge?: ChallengeProgress;
  /** Two squads against each other, as codes. */
  match?: SquadMatch;
  hunt?: HuntRun;
  coop?: CoopRun;
  villain?: VillainRun;
  forge?: ForgeRun;
  journey?: JourneyPlace;
  /** A short run on a small map. */
  quick?: boolean;
  /** The first run of a new player, which is also a quick one. */
  first?: boolean;
  /** A map somebody made, as its code. */
  workshop?: string;
  /** Only in a stage with a gate to hold. */
  siege?: SiegeProgress;
  /** Kegs that went off and towers that were taken. */
  usedTactics?: string[];
  /** Islands that fell when the player chose another way. */
  closedIslands?: string[];
  /** How high the lava has come, and how long it has been awake. */
  lava?: { y: number; sec: number };
}

/** Something left lying on the ground. */
export interface SavedLoot {
  kind: 'gold' | 'exp' | 'item' | 'gear';
  x: number;
  y: number;
  amount?: number;
  item?: ItemInstance;
  gearId?: string;
}

/** An unfinished run between two fights, so it survives the app being closed. */
export interface RunSnapshot {
  /** How the map was laid out; without it, the first one that fitted. */
  layout?: number;
  version: 1;
  /** Rebuilds the same map. */
  seed: number;
  runState: RunState;
  commander: { x: number; y: number; hpPct: number };
  /** Health of each unit in percent. */
  unitHp: Record<string, number>;
  fog: string;
  loot: SavedLoot[];
  pendingRelics: number;
  pendingDraftLevels: number;
  phoenixUsed: boolean;
  nextUnitSeq: number;
  /** Seconds until each used shrine works again. */
  shrines: Record<string, number>;
}

/** Ids a snapshot may refer to. */
export interface RunContent {
  /** Camp ids by stage. */
  stages: Record<string, string[]>;
  units: ReadonlySet<string>;
  relics: ReadonlySet<string>;
  gear: ReadonlySet<string>;
}

/** An odd rule for one day. */
export interface ChallengeRule {
  id: string;
  /** Dearest unit on sale. */
  maxUnitCost?: number;
  /** Only units with one of these classes are on sale. */
  classes?: ClassId[];
  maxSlots?: number;
  startingGold?: number;
  /** Change of all gold found. */
  goldPct?: number;
  /** Added to every camp. */
  extraEnemies?: number;
  enemyStatPct?: number;
  enemyAttackSpeedPct?: number;
  /** Every camp has its elite. */
  allElite?: boolean;
  squad?: StatModifier;
}

export interface ChallengeConfig {
  /** Campaign stage that opens the challenges. */
  unlockStage: number;
  /** Shorter stages give a smaller squad, so each has its own enemy strength. */
  stages: { id: string; statScale: number }[];
  campRamp: [number, number];
  bossStatMult: number;
  firstWinGold: number;
  /** How many duels with friends are remembered. */
  duelsKept: number;
  /** Stands in for gear, talents and friendship in a fair duel. */
  fairMeta: StatModifier;
  score: { camp: number; boss: number; perHpPct: number; parSec: number; perSec: number };
  rules: ChallengeRule[];
}

export interface DailyChallenge {
  dayKey: string;
  seed: number;
  stageId: string;
  ruleId: string;
}

export type RunKind = 'stage' | 'tower' | 'challenge' | 'duel' | 'quick' | 'workshop';

/** A finished run as the history shows it. */
export interface RunRecord {
  at: number;
  kind: RunKind;
  stageId: string;
  tier: number;
  victory: boolean;
  commanderId: string;
  /** Camps won in a stage, floors cleared in the tower, otherwise the score. */
  result: number;
  /** Camps of the stage. */
  total: number;
  units: Array<{ id: string; star: StarLevel }>;
}

/** A map and a rule shared with friends. */
export interface Duel {
  seed: number;
  stageId: string;
  ruleId: string;
  /** Score to beat; 0 when nobody has played yet. */
  target: number;
  /** Leaves out what each player owns. */
  fair?: boolean;
}

export interface DuelRecord extends Duel {
  best: number;
  tries: number;
}

/** Only while playing a challenge. */
export interface ChallengeProgress {
  /** Set for a duel, which belongs to no day. */
  duel?: Duel;
  dayKey: string;
  ruleId: string;
  seconds: number;
}

export interface ChallengeState {
  dayKey: string;
  /** Best score of that day. */
  best: number;
  tries: number;
  won: boolean;
  bestEver: number;
}

export interface TowerProgress {
  /** The floor being fought, or waiting to be entered. */
  floor: number;
  bossId: string | null;
  fighting: boolean;
  /** The hard way into this floor; a boss has none. */
  door?: TowerDoor | null;
  /** Set while fighting behind the hard door. */
  tookDoor?: boolean;
  /** Record when this climb began. */
  bestBefore: number;
  /** Already banked in this climb. */
  gold: number;
  exp: number;
}

export interface TowerFloor {
  floor: number;
  bossId: string | null;
  enemies: Array<{ archetypeId: string; count: number }>;
  statScale: number;
  attackSpeedPct: number;
}

/** What makes the floor behind the hard door harder. */
export interface TowerRisk {
  id: string;
  budgetPct?: number;
  /** Room for more monsters than usual. */
  extraEnemies?: number;
  statPct?: number;
  attackSpeedPct?: number;
  extra?: { archetypeId: string; count: number };
}

/** What clearing the hard way gives. Relic and draft prizes need no numbers. */
export interface TowerPrize {
  id: 'gold' | 'relic' | 'draft' | 'item' | 'heal';
  gold?: number;
  goldPerFloor?: number;
  minRarity?: Rarity;
  healPct?: number;
}

export interface TowerDoor {
  riskId: string;
  prizeId: TowerPrize['id'];
}

/** A run of a few minutes. */
/** The very first run of a new player. */
export interface FirstRunConfig {
  mapWidth: number;
  mapHeight: number;
  spawn: { x: number; y: number };
  camps: Array<Pick<CampDefinition, 'x' | 'y' | 'aggroRadius' | 'enemies'>>;
  boss: { archetypeId: string; x: number; y: number };
  bossStatMult: number;
  roster: Array<{ unitId: string; star: StarLevel }>;
  /** After this long without a touch the Commander sets off alone, at this part of full speed. */
  nudge: { idleSec: number; pace: number };
  /** All the shop offers, so the first purchases make a hero grow. */
  shopUnits: string[];
  startingGold: number;
}

export interface QuickConfig {
  mapWidth: number;
  mapHeight: number;
  camps: number;
  chests: number;
  shrines: number;
  startingGold: number;
  /** More experience and gold in the run, to make up for the missing camps. */
  runExpPct: number;
  goldPct: number;
  /** Later stages leave less time to grow strong, so their foes are weaker. */
  foePctPerStage: number;
  /** Of what a whole stage would pay. */
  rewardPct: number;
  variation: Partial<RunVariationConfig>;
}

export interface TowerConfig {
  /** Campaign stage that opens the tower. */
  unlockStage: number;
  startingGold: number;
  baseBudget: number;
  budgetPerFloor: number;
  maxEnemies: number;
  bossEvery: number;
  bosses: string[];
  statBase: number;
  statGrowthPct: number;
  bossStatMult: number;
  /** Extra gold and EXP monsters drop, per floor. */
  runRewardPctPerFloor: number;
  relicEvery: number;
  /** A place in the squad is added every so many floors. */
  slotEvery: number;
  /** Health given back after each floor. */
  healPct: number;
  floorsPerLootStage: number;
  itemMinRarityOnBoss: Rarity;
  doors: { risks: TowerRisk[]; prizes: TowerPrize[] };
  reward: { goldBase: number; goldPerFloor: number; expBase: number; expPerFloor: number; bossMult: number };
  pool: Array<{ archetypeId: string; cost: number; minFloor: number; limit?: number }>;
}

/** Rules a relic bends for the rest of the run; every number is a sum over the relics owned. */
export interface RelicRules {
  /** Attack speed of the cheapest units. */
  cheapHastePct: number;
  /** Extra damage at the edge of death; less with more health. */
  lowHpPct: number;
  /** Health and attack while the squad is small. */
  smallSquadPct: number;
  dealtPct: number;
  takenPct: number;
  /** Above 0: every blow is a crit in the first seconds of a fight. */
  openingCrit: number;
  /** Damage cut per step of gold in the purse. */
  goldArmorPct: number;
  /** Chance that an ultimate goes off twice. */
  echoPct: number;
  /** Damage for each friend that fell in this fight. */
  vengeancePct: number;
  /** Damage against stunned and frozen targets. */
  heldPct: number;
  /** Clans and classes already present count this many more units. */
  extraTraitCount: number;
  openingManaPct: number;
  /** Once per run the Commander gets up with this share of health. */
  commanderRevivePct: number;
  /** Health of the most expensive units. */
  costlyHpPct: number;
  goldPct: number;
  /** How much sooner the Commander's skills are ready. */
  commandHastePct: number;
  /** Above 0: nothing heals the Commander any more. */
  commanderNoHeal: number;
  /** Above 0: nobody in the squad heals during a fight. */
  squadNoHeal: number;
  squadHpPct: number;
  hastePct: number;
  skillPowerPct: number;
  /** Health the squad loses every second of a fight, never the last bit. */
  bleedPctPerSec: number;
  /** Gold added to the price of refreshing the shop. */
  rerollExtra: number;
  /** Places in the squad, once, beyond the usual limit. */
  extraSlots: number;
}

export interface RelicDefinition {
  id: string;
  nameKey: string;
  descriptionKey: string;
  iconKey: string;
  color: string;
  /** Stronger than others, at a price. */
  cursed?: boolean;
  rules: Partial<RelicRules>;
}

export interface RelicConfig {
  /** Chance that one of the relics offered is a cursed one. */
  cursedPct: number;
  optionsPerCamp: number;
  smallSquadMax: number;
  cheapCost: number;
  costlyCost: number;
  openingCritSec: number;
  echoDelaySec: number;
  goldPerArmorStep: number;
  goldArmorMaxPct: number;
}

export interface CommanderSaveState {
  level: number;
  exp: number;
  /** Kept between runs and shown as gems ("ngọc"); gold ("vàng") is only for a run. Named so in saves since the first version. */
  gold: number;
  skillLevels: Record<string, number>;
  talentRanks: Record<string, number>;
  talentPoints: number;
}

export type QuestMetric =
  | 'campsCleared'
  | 'bossesBeaten'
  | 'chestsOpened'
  | 'unitsMerged'
  | 'skillsCast'
  | 'eventsResolved'
  | 'itemsEnhanced'
  | 'draftsPicked';

/** Feats noticed at the end of a fight. */
export type FeatMetric = 'flawlessBosses' | 'smallSquadBosses';

export interface FeatLimits {
  /** Largest squad that still counts as small. */
  smallSquad: number;
}

export interface AchievementDefinition {
  id: string;
  nameKey: string;
  descriptionKey: string;
  metric:
    | QuestMetric
    | FeatMetric
    | 'challengesWon'
    | 'journeysWon'
    | 'commandersWon'
    | 'towerBest'
    | 'highestStageCleared'
    | 'highestTierCleared';
  target: number;
  rewardGold: number;
  outfitId?: string;
}

/** Which colour of a picture is cloth, in degrees around the colour wheel. */
export interface ClothColor {
  hue: number;
  range: number;
}

export interface OutfitDye {
  hue: number;
  /** Factors on the cloth's own values, so folds stay visible. */
  saturation: number;
  lightness: number;
}

export type UnitLookId = 'fresh' | 'gold';

export interface BondRank {
  points: number;
  /** Opens this part of the unit's story. */
  story?: 1 | 2;
  look?: UnitLookId;
  modifiers?: StatModifier;
}

/** What a unit gives to a player who often fights with it. */
export interface BondConfig {
  campPoints: number;
  bossPoints: number;
  ranks: BondRank[];
  looks: { gold: OutfitDye };
  /** The coloured part of each unit, and its second colour. */
  units: Record<string, { cloth: ClothColor; fresh: OutfitDye }>;
}

export interface OutfitDefinition {
  id: string;
  nameKey: string;
  /** Swatch in the menu. */
  color: string;
  /** Null keeps the colours of the model. */
  dye: OutfitDye | null;
}

export interface QuestDefinition {
  id: string;
  metric: QuestMetric;
  target: number;
  rewardGold: number;
  nameKey: string;
}

export interface QuestConfig {
  questsPerDay: number;
  /** Lowest rarity of the bonus item for claiming every quest of the day. */
  allDoneMinRarity: Rarity;
  pool: QuestDefinition[];
}

export interface DailyState {
  dayKey: string;
  progress: Record<string, number>;
  claimed: string[];
}

export interface CollectionState {
  /** Highest star seen per unit. */
  units: Record<string, number>;
  /** Best rarity seen per item template. */
  items: Record<string, Rarity>;
}

export type TutorialSignal = 'moved' | 'fought' | 'cast' | 'merged' | 'arranged' | 'boss';

/** Help for the first runs. */
export interface BossHoldConfig {
  /** Stages whose boss waits until the player has cleared some camps. */
  stages: string[];
  camps: number;
  tellEverySec: number;
}

/** How many messages show at once, how many more may wait, and for how long. */
export interface ToastLimits {
  shown: number;
  queued: number;
  staleMs: number;
  showMs: number;
}

export interface NewcomerConfig {
  bossHold: BossHoldConfig;
  toasts: ToastLimits;
}

export interface TutorialStep {
  signal: TutorialSignal;
  /** When it can be done: on the way, or in a fight. */
  during: 'walk' | 'fight';
  textKey: string;
}

export interface GoalsConfigFile {
  quests: QuestConfig;
  tutorial: TutorialStep[];
}

/** The shield a boss gets from its guards, and how open it stands once they fell. */
export interface WardConfig {
  cutPct: number;
  maxSec: number;
  stunSec: number;
  openPct: number;
  openSec: number;
}

/** Longer fights: more groups in a camp and bosses that call guards. */
export interface WavesConfig {
  /** On higher tiers fights stay as short as before. */
  maxTier: number;
  gapSec: number;
  /** What a foe of a later group pays, compared to one that was there from the start. */
  payPct: number;
  entryPx: number;
  leader: { statPct: number; size: number };
  heat: AnswerConfig['heat'];
  ward: WardConfig;
  /** `camps` holds the later groups of each camp, in the order of the stage. */
  stages: Record<string, { bossHpPct: number; bossAtkPct: number; guards: CampEnemySpawn[]; camps: CampEnemySpawn[][][] }>;
}

export interface GameSettings {
  /** Fights in waves, bosses with guards. Off brings back the short fights. */
  epic: boolean;
  /** The open valley with quests. Off hides it. */
  rpg: boolean;
  sound: boolean;
  /** Heroes and bosses calling out. */
  voices: boolean;
  music: boolean;
  shake: boolean;
  /** The phone buzzes with strong blows. */
  buzz: boolean;
  /** One reminder when the store of gems is full. */
  remind: boolean;
  /** Draw at the screen's full resolution. Off saves battery. */
  sharp: boolean;
  /** Fights run at double speed. */
  fast: boolean;
  /** Bigger letters and buttons. */
  large: boolean;
  /** Friend, foe and danger in colours that nearly everyone can tell apart. */
  clear: boolean;
  /** Fewer and softer flashes. */
  calm: boolean;
  /** Health as a bar with numbers, besides the lantern. */
  numbers: boolean;
  /** Buttons mirrored for the left thumb. */
  lefty: boolean;
  /** Fewer pictures a second and fewer sparks, for the battery. */
  saver: boolean;
  /** Adds nameless numbers about won and lost runs to the totals. */
  count: boolean;
  /** Films fights and keeps the best moment of a run. */
  clips: boolean;
}

/** What the game is doing, which decides how often it must be drawn. */
export type PaceState = 'walk' | 'fight' | 'wait';

export interface ComfortColors {
  unit: string;
  commander: string;
  enemy: string;
  boss: string;
  danger: string;
  dangerEdge: string;
}

export interface ComfortConfig {
  largeZoom: number;
  /** Strength of flashes of light for those who want fewer. */
  calmGlow: number;
  /** Share of the sparks that is left when saving power. */
  lightBits: number;
  /** Pictures a second when saving power; 0 is as many as the screen shows. */
  pace: Record<PaceState, number>;
  colors: Record<'normal' | 'clear', ComfortColors>;
}

export interface SoundLayer {
  wave: 'sine' | 'square' | 'sawtooth' | 'triangle' | 'noise';
  /** Pitch in Hz; for noise, the cut-off of its low-pass filter. */
  from: number;
  to: number;
  durationSec: number;
  gain: number;
  delaySec?: number;
  /** Time to swell to full loudness; almost none when left out. */
  attackSec?: number;
}

export type SoundMaterial = 'metal' | 'blade' | 'wood' | 'glass' | 'bell' | 'stone' | 'drum';

interface SoundPartBase {
  sec: number;
  gain: number;
  delay?: number;
}

/** What a sound is made of; `bright` is how strong each overtone is next to the one below it. */
export type SoundPart =
  | (SoundPartBase & {
      kind: 'tone';
      wave: 'sine' | 'square' | 'saw' | 'triangle';
      from: number;
      to: number;
      /** Share of `sec` in which the pitch gets there. */
      fall?: number;
      attack?: number;
      fm?: { ratio: number; depth: number };
      vibrato?: { hz: number; cents: number };
      /** Cents between two voices. */
      detune?: number;
    })
  | (SoundPartBase & { kind: 'noise'; filter: 'low' | 'band' | 'high'; from: number; to: number; q?: number; attack?: number; flutter?: { hz: number; depth: number } })
  | (SoundPartBase & { kind: 'body'; material: SoundMaterial; hz: number; bright?: number })
  | (SoundPartBase & { kind: 'grains'; material: SoundMaterial; count: number; span: number; hz: [number, number]; bright?: number })
  | (SoundPartBase & { kind: 'string'; hz: number; bright?: number })
  | (SoundPartBase & {
      kind: 'voice';
      /** Letters a, e, i, o, u; more than one glides through them. */
      vowels: string;
      from: number;
      to: number;
      /** Of the throat: below 1 is a giant, above 1 a little one. */
      size?: number;
      /** Growl, 0 to 1. */
      rough?: number;
      /** Whisper, 0 to 1. */
      breath?: number;
    });

export type VoiceMood = 'hire' | 'cast' | 'down' | 'roar';

export interface VoiceDefinition {
  hz: number;
  size: number;
  rough?: number;
  breath?: number;
  /** Syllables between spaces, each a run of vowels. */
  say: Partial<Record<VoiceMood, string>>;
}

export interface VoiceConfig {
  throttleMs: number;
  /** Semitones each syllable starts and ends at next to the speaker's own pitch: first, last, and the glide inside. */
  moods: Record<VoiceMood, { first: number; last: number; glide: number; sec: number; gapSec: number; level: number; bossLevel: number }>;
  who: Record<string, VoiceDefinition>;
}

export interface SoundRecipe {
  /** Repeats within this time are dropped. */
  throttleMs: number;
  /** Loudness in dB as a phone plays it. */
  level: number;
  parts: SoundPart[];
  /** Saturation; 1 is none to speak of. */
  drive?: number;
  /** Versions made of it, so the same blow never sounds the same twice in a row. */
  takes?: number;
  /** Random change of pitch, in semitones up or down. */
  spread?: number;
  /** Share sent into the room of the place. */
  room?: number;
  /** Soon after each other, it climbs these semitones. */
  climb?: { steps: number[]; withinMs: number };
  /** Pushes the music down for a moment. */
  duck?: { share: number; sec: number };
  /** Sounds of one group wait for each other: `throttleMs` counts for all of them together. */
  group?: string;
  /** Everyday blows are left out first when a lot happens at once. */
  common?: boolean;
}

export interface RoomDefinition {
  sec: number;
  /** Low-pass of the echo, in Hz. */
  tone: number;
  mix: number;
}

export interface WeaponSounds {
  /** Only for those who fight from afar. */
  shot?: string;
  hit: string;
}

export interface SoundMap {
  /** Loudness of everything here together, next to the music. */
  gain: number;
  /** At most this many sounds together; common ones already stop at `commonVoices`. */
  voices: number;
  commonVoices: number;
  /** Farthest to one side a sound goes, 0 to 1. */
  width: number;
  rooms: Record<string, RoomDefinition>;
  units: Record<string, WeaponSounds>;
  ultimates: Record<string, string>;
  foes: Record<string, WeaponSounds>;
  /** For the skills of another squad, by effect. */
  foeSkills: Record<string, string>;
}

export type MusicMood = 'explore' | 'fight' | 'boss' | 'village';
export type DrumKind = 'kick' | 'snare' | 'hat' | 'tom' | 'shaker' | 'gong';

export interface MusicTone {
  wave: 'sine' | 'square' | 'sawtooth' | 'triangle';
  /** Low-pass filter, in Hz. */
  cutoff: number;
  attackSec: number;
  releaseSec: number;
  gain: number;
  /** Fades from the start instead of holding, like a plucked string. */
  decay?: boolean;
  /** Cents between the two voices of a wide sound. */
  detune?: number;
}

/** A falling tone, or filtered noise. */
export type DrumSound = { durationSec: number; gain: number } & (
  | { noise: number }
  | { noise?: undefined; from: number; to: number }
);

export interface MusicTrack {
  bpm: number;
  /** Loudness beside the other tracks. */
  gain: number;
  /** One per bar. */
  chords: string[];
  voices: Array<{ sound: string; octave: number; pattern: string }>;
  /** Bars such as "A4/6 -/2 C5/8": note or rest, and its length in sixteenths. An empty bar is silent. */
  melody: { sound: string; bars: string[] };
  drums: Array<{ kind: DrumKind; pattern: string }>;
}

export interface MusicConfig {
  gain: number;
  fadeSec: number;
  /** The tunes of every place; a boss has the track of its own id. */
  places: Record<string, { explore: string; fight: string }>;
  drums: Record<DrumKind, DrumSound>;
  sounds: Record<string, MusicTone>;
  tracks: Record<string, MusicTrack>;
}

/** What a land sounds like besides its music. */
export interface PlaceAmbience {
  /** Wind that swells and falls. */
  bed: { cutoff: number; gain: number; swaySec: number };
  /** Heard now and then, after a random time within `everySec`. */
  calls: Array<{ everySec: [number, number]; layers: SoundLayer[] }>;
}

export interface AmbienceConfig {
  fadeSec: number;
  /** How much of it is left during a fight. */
  fightShare: number;
  places: Record<string, PlaceAmbience>;
}

export type MusicNote =
  | { kind: 'tone'; step: number; steps: number; hz: number; sound: string }
  | { kind: DrumKind; step: number; steps: number; loud: boolean };

export type ShakeStrength = 'light' | 'medium' | 'heavy';

export interface FightReportRow {
  id: string;
  definitionId: string;
  star: StarLevel;
  dealt: number;
  taken: number;
  healed: number;
}

export interface FightReport {
  isBoss: boolean;
  victory: boolean;
  seconds: number;
  /** Health the enemies had left. */
  enemyHpPct?: number;
  enemyIds?: string[];
  firstFallSec?: number;
  /** Most damage first. */
  rows: FightReportRow[];
}

export type HitStopKind = 'crit' | 'kill' | 'mighty' | 'boss';

export interface ImpactMaterial {
  /** The body flies apart instead of falling over. */
  breaks: boolean;
  /** Empty = the colour of whoever broke. */
  colors: string[];
  bit: 'particle_dot' | 'fx_leaf' | 'fx_rock' | 'fx_shard';
  count: number;
  speed: number;
  gravityY: number;
  sound: string | null;
}

export interface ImpactConfig {
  stop: { scale: number; gapMs: number; ms: Record<HitStopKind, number> };
  push: { perShare: number; crit: number; weightRadius: number; max: number; backMs: number; fling: number };
  materials: Record<string, ImpactMaterial>;
  /** What each foe is made of. */
  foes: Record<string, string>;
}

export interface FeelConfig {
  /** How much faster fights run with the x2 button on. */
  fightSpeed: number;
  /** Longer steps are simulated in pieces. */
  maxStepSec: number;
  shake: Record<ShakeStrength, { ms: number; intensity: number }>;
  buzz: BuzzConfig;
}

export type BuzzKind = 'merge' | 'medium' | 'duo' | 'heavy' | 'star' | 'part' | 'parry' | 'boss';

/** `pattern` is on, off, on... in milliseconds; a higher level cuts in on a lower one. */
export type BuzzConfig = Record<BuzzKind, { level: number; pattern: number[] }>;

export interface ReminderConfig {
  /** No reminder from the night hour until the morning hour. */
  morningHour: number;
  nightHour: number;
}

export type UltimateStyle =
  | 'inferno'
  | 'shield'
  | 'bloom'
  | 'arrows'
  | 'implosion'
  | 'laser'
  | 'thorns'
  | 'quake_bloom'
  | 'black_hole'
  | 'ice_blades'
  | 'shadow_blades'
  | 'spores'
  | 'blueprint'
  | 'blizzard'
  | 'glacier'
  | 'storm'
  | 'eclipse'
  | 'time_stop'
  | 'gold_rain'
  | 'tidal_wave'
  | 'mirror_blades';

export type ProjectileStyle = 'orb' | 'arrow' | 'bolt';

export interface SkillLook {
  /** Main colour, as #rrggbb. */
  color: string;
  /** Highlight colour, as #rrggbb. */
  glow: string;
  particles: number;
}

export interface UltimateLook extends SkillLook {
  style: UltimateStyle;
}

/** Parts a character drawing can be split into. B = nearer the back, F = nearer the front. */
export type BoneName =
  | 'cloak'
  | 'tail'
  | 'wingB'
  | 'wingF'
  | 'legB'
  | 'legF'
  | 'body'
  | 'head'
  | 'jaw'
  | 'armB'
  | 'armF'
  | 'orb';

export interface BonePose {
  rot?: number;
  x?: number;
  y?: number;
}

export interface RootPose extends BonePose {
  /** Added to a scale of 1. */
  sx?: number;
  sy?: number;
}

/** One moment of a clip. Anything left out is at rest. */
export interface RigClipKey {
  at: number;
  root?: RootPose;
  bones?: Partial<Record<BoneName, BonePose>>;
}

export type AttackMotion =
  | 'swing'
  | 'bash'
  | 'bow'
  | 'recoil'
  | 'cast'
  | 'smash'
  | 'hammer'
  | 'claws'
  | 'bite'
  | 'pounce';
export type RigClipId = 'hurt' | 'ultimate' | 'command' | 'cheer' | 'roar' | 'fall';

export interface RigProfile {
  gait: 'walk' | 'hover' | 'hop';
  attack: AttackMotion;
}

export interface RigConfig {
  windupSec: number;
  strikeSec: number;
  /** How quickly parts catch up with their target pose, per second. */
  smoothing: number;
  /** By texture key. */
  profiles: Record<string, RigProfile>;
  attacks: Record<AttackMotion, { windup: RigClipKey[]; strike: RigClipKey[] }>;
  clips: Record<RigClipId, { durationSec: number; keys: RigClipKey[] }>;
}

export interface SceneryKind {
  key: string;
  count: number;
  size: [number, number];
  /** Solid props keep clear of fights, the path and each other. */
  solid?: boolean;
  /** Tall props cover characters standing behind them. */
  tall?: boolean;
  pathGap: number;
  gap: number;
  /** Degrees it bends in the wind. */
  sway?: number;
  glow?: string;
}

export interface StageScenery {
  /** The huge thing the boss lives under, seen from afar. */
  lair?: { key: string; color: string };
  ground: {
    base: string;
    patches: string[];
    path: string[];
    pebble: string;
    /** Rendered pictures that repeat over the ground and the path, by file name. */
    tiles?: { floor: string; path: string };
  };
  /** Set for a stage of islands: what lies between and under them. */
  sky?: { top: string; bottom: string; clouds: number; islets: number; rock: [string, string] };
  motes: { count: number; color: string; size: [number, number]; speed: number; rise: number };
  mist: { count: number; color: string; alpha: number };
  props: SceneryKind[];
}

/** Something put up for a holiday in the picture of the village; numbers are percents of it. */
export interface SeasonOrnament {
  key: string;
  x: number;
  y: number;
  size: number;
}

export interface SeasonDefinition {
  id: string;
  color: string;
  feast: { month: number; day: number; lunar?: boolean };
  daysBefore: number;
  daysAfter: number;
  /** Given once all tasks are claimed. */
  outfitId: string;
  quests: Array<Pick<QuestDefinition, 'id' | 'metric' | 'target' | 'rewardGold'>>;
  motes: StageScenery['motes'];
  props: SceneryKind[];
  village: SeasonOrnament[];
}

export interface SeasonConfig {
  seasons: SeasonDefinition[];
}

/** Camera work around a boss. */
export interface CinematicConfig {
  introSec: number;
  roarAtSec: number;
  zoom: number;
  killSlowmoSec: number;
  killSlowmoScale: number;
  fight: FightFraming;
  /** The same for a camp, which has no panel at the top; `headroom` is the share of its ring that the foes fill. */
  camp: FightFraming & { headroom: number };
}

/** Screen margins that panels cover during a boss fight, on the 540x960 game area. */
export interface FightFraming {
  top: number;
  bottom: number;
  side: number;
  /** Smallest zoom used to keep the foe and the Commander in view together. */
  minZoom: number;
}

export interface VfxConfig {
  /** Rendered effect pictures, by file name. */
  pictures: string[];
  /** Rendered animations: square frames, left to right and top to bottom. */
  sheets: Record<string, { cell: number; frames: number }>;
  cinematic: CinematicConfig;
  sprites: {
    commander: number;
    unitByStar: Record<'1' | '2' | '3', number>;
    /** Drawn size as a multiple of the enemy's radius. Does not change hits. */
    enemyScale: number;
    bossScale: number;
    turnDeadZone: number;
  };
  /** Reach of the rally wave; the haste itself has no range. */
  warCryRadius: number;
  /** Shot shape by unit id; every other shot is an orb. */
  projectiles: Record<string, ProjectileStyle>;
  ultimates: Record<string, UltimateLook>;
  /** With a style, the skill is drawn like a unit's ultimate. */
  skills: Record<string, SkillLook & { style?: UltimateStyle }>;
}

export interface SaveState {
  regions: RegionsSave;
  /** Whether one of the four lands was ever entered. */
  regionsSeen: boolean;
  companions: CompanionsSave;
  schemaVersion: number;
  lastActiveTimestamp: number;
  highestStageCleared: number;
  highestTierCleared: number;
  /** Highest floor ever cleared in the endless tower. */
  towerBest: number;
  /** Who leads the next run. */
  commanderId: string;
  challenge: ChallengeState;
  /** Stages whose hidden boss was beaten. */
  secretsBeaten: string[];
  /** Tasks of the holiday `key` names, e.g. `noel-2026`. */
  season: { key: string; progress: Record<string, number>; claimed: string[] };
  /** Outfits earned in seasons; they stay. */
  seasonOutfits: string[];
  /** The last runs, newest first. */
  history: RunRecord[];
  /** Counts over all runs; `runs` and `wins` are per Commander. */
  tally: { runs: Record<string, number>; wins: Record<string, number>; units: Record<string, number> };
  /** Newest first. */
  duels: DuelRecord[];
  workshop: WorkshopState;
  /** Points of friendship per kind of unit. */
  bonds: Record<string, number>;
  /** Lifetime counters behind the achievements. */
  stats: Record<string, number>;
  /** Achievements whose reward was taken. */
  achievements: string[];
  /** Outfit by Commander. */
  outfits: Record<string, string>;
  /** Losses in a row by stage and tier. */
  losses: Record<string, number>;
  commander: CommanderSaveState;
  inventory: ItemInstance[];
  totalRunsCompleted: number;
  settings: GameSettings;
  daily: DailyState;
  collection: CollectionState;
  /** Pairs whose shared move the player has seen. */
  duosFound: string[];
  /** Wins with a friend on the last day there were any. */
  coop: { dayKey: string; wins: number };
  /** The tries at the puzzle of a day, and how many days in a row were solved. */
  puzzle: { dayKey: string; marks: boolean[]; streak: number; solvedOn: string };
  /** The boss being built, the best times against built ones, and the day that was paid. */
  forge: { draft: BossDesign | null; beaten: Record<string, number>; paidDay: string };
  /** The cup being played, and how the ones before went. */
  cup: CupState | null;
  cups: { dayKey: string; paid: number; best: number; wins: number };
  /** The foe that beat the player and has not paid for it yet. */
  nemesis: Nemesis | null;
  /** How many of them did. */
  avenged: number;
  /** Runs played when a question was last put, and how many were put so far. */
  asked: { at: number; count: number };
  /** Steps done and what counts towards the next, by hero. */
  tales: Record<string, { step: number; count: number }>;
  /** Reactions of two elements the player has seen. */
  reactionsFound: string[];
  /** Where the player last put each kind of unit. */
  formation: Record<string, GridCell>;
  tutorialDone: boolean;
  /** What the guide has seen the player do. */
  tutorialSeen: TutorialSignal[];
  /** Decides which features are open. */
  fightsWon: number;
  /** Features already explained. */
  featuresSeen: string[];
  /** The way each Commander walks, and what they learned by winning. */
  paths: Record<string, string>;
  pathPoints: Record<string, number>;
  /** How often each kind of foe was beaten. */
  foes: Record<string, number>;
  /** Size of each house of the village. */
  village: Record<string, number>;
  pet: PetState;
  hunt: HuntProgress;
  /** The group of friends hunting together, and the last week it was paid for. */
  pack: { code: string | null; paidWeek: string };
  /** Fights won as each boss. */
  villain: { wins: Record<string, number> };
  /** The week whose start already paid for the one before. */
  ladder: { paidWeek: string };
  luck: LuckState;
  market: MarketState;
  /** Scenes of the story already told. */
  storySeen: string[];
  /** Codes of the squads of past runs, the newest first. */
  armies: string[];
  /** Codes of squads to build again. */
  plans: string[];
  /** The one being built now, which may also be an example of the game. */
  planCode: string | null;
  matches: MatchRecord[];
  journey: JourneyProgress;
}

export interface IdleRewardPreview {
  eligible: boolean;
  elapsedMinutes: number;
  clampedMinutes: number;
  effectiveStage: number;
  gold: number;
  commanderExp: number;
  lootChests: number;
  bonusItems: ItemInstance[];
  /** What is left once these are taken. */
  luck: LuckState;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface CloudSave {
  /** A save code. */
  save: string;
  /** Goes up by one with every save. */
  rev: number;
}

export interface CloudRow {
  rank: number;
  name: string;
  score: number;
  isMe: boolean;
}

export interface CloudBoard {
  rows: CloudRow[];
  mine: CloudRow | null;
  total: number;
}

/** A map put together from ready pieces. `place`, `strength` and `boss` count from the start of their lists. */
export interface WorkshopMap {
  place: number;
  strength: number;
  boss: number;
  bossCell: number;
  /** Chests, shrines and groups of foes. */
  items: Array<{ piece: string; cell: number }>;
}

export interface WorkshopRecord {
  code: string;
  tries: number;
  wins: number;
}

export interface WorkshopState {
  /** The map being made, as its code. */
  draft: string | null;
  maps: WorkshopRecord[];
}

export interface WorkshopConfig {
  cols: number;
  rows: number;
  cellPx: number;
  originX: number;
  originY: number;
  mapWidth: number;
  mapHeight: number;
  spawnY: number;
  /** Stages whose look a map can have. New ones go last: codes count from the start. */
  places: Array<{ id: string; statScale: number }>;
  strengths: number[];
  bossStatMult: number;
  campAggro: number;
  bossAggro: number;
  startingGold: number;
  runExpPct: number;
  /** Maps remembered. */
  kept: number;
  maxCamps: number;
  maxChests: number;
  maxShrines: number;
  chest: { gold: number; exp: number };
  shrine: { healPct: number; cooldownSec: number };
  bosses: string[];
  packs: Array<{ id: string; enemies: CampEnemySpawn[] }>;
}

export type BoardId = 'daily' | 'tower' | 'hunt';

export interface BoardEntry {
  board: BoardId;
  /** First day of the time this board covers. */
  period: string;
  score: number;
}

/** The server. Every call may fail when there is no network. */
export interface CloudApi {
  /** Refuses when the stored revision is not `baseRev`; null writes over anything. */
  putSave(code: string, save: string, baseRev: number | null): Promise<{ ok: boolean; rev: number }>;
  getSave(code: string): Promise<CloudSave | null>;
  forget(code: string): Promise<void>;
  putScore(code: string, name: string, entry: BoardEntry): Promise<void>;
  board(code: string, place: Omit<BoardEntry, 'score'>): Promise<CloudBoard>;
}

/** Adds to the public totals; no code goes along, so nobody can tell whose numbers they are. */
export interface CountApi {
  count(counts: Record<string, number>): Promise<void>;
}

export interface SaveAdapter {
  load(): SaveState;
  save(state: SaveState): void;
  clear(): void;
}

/** A move or habit of an enemy that a squad should be ready for. */
export type DangerId = 'ranged' | EnemyBehavior['kind'] | 'slam' | BossAbility['kind'];

/** Three places of one week, played with the same squad. */
export interface Journey {
  weekKey: string;
  ruleId: string;
  legs: Array<{ stageId: string; seed: number }>;
}

export interface JourneyPlace {
  weekKey: string;
  leg: number;
}

export interface JourneyCarry
  extends Pick<
    RunState,
    | 'commanderId'
    | 'gold'
    | 'runLevel'
    | 'runExp'
    | 'maxSquadSlots'
    | 'roster'
    | 'gearBag'
    | 'relics'
    | 'shop'
    | 'skillLevels'
    | 'squadBuffs'
    | 'draftPickCounts'
  > {
  /** Health of the Commander on arrival. */
  hpPct: number;
}

export interface JourneyProgress extends JourneyPlace {
  /** Places that have paid this week. */
  paid: number;
  won: number;
  carry: JourneyCarry | null;
}

export interface JourneyConfig {
  unlockStage: number;
  /** Health the Commander gets back between two places. */
  restPct: number;
  /** `strength` multiplies the enemies, as the squad keeps growing. */
  legs: Array<{ strength: number; gold: number }>;
  rules: ChallengeRule[];
}

export interface ArmyUnit {
  id: string;
  star: StarLevel;
  col: number;
  row: number;
  gear: string[];
  evolution?: string;
}

export interface SquadMatch {
  mine: string;
  foe: string;
  /** Set for a ranked fight: the week it counts for and the points of the other squad. */
  ladder?: { week: string; points: number };
  /** A round of a cup, and once it is over how many foes still stood. */
  cup?: boolean;
  /** The puzzle of this day: no skills, no luck, only places. */
  puzzle?: string;
  foesLeft?: number;
}

/** A squad of the ranked table to fight. */
export interface LadderFoe {
  id: string;
  name: string;
  army: string;
  points: number;
}

export interface League {
  id: string;
  /** Points it begins with. */
  from: number;
  /** Paid once the week is over. */
  gold: number;
  color: string;
}

export interface LadderConfig {
  triesPerDay: number;
  /** How many squads there are to choose from. */
  offered: number;
  startPoints: number;
  /** Squads fight without their Commander, so they are stronger the more points they hold. */
  guard: { from: number; pctPer100: number };
  leagues: League[];
  /** Squads of the game, for as long as there are few players. */
  house: Array<{ id: string; points: number; army: ArmyUnit[] }>;
}

/** The ranked table of a week, as one player sees it. */
export interface LadderView extends CloudBoard {
  /** The player's own place, once they joined. */
  me: { army: string; wins: number; losses: number; held: number; fallen: number; triesToday: number } | null;
  foes: LadderFoe[];
  lastPoints: number | null;
}

export interface LadderApi {
  joinLadder(code: string, week: string, name: string, army: string): Promise<void>;
  ladder(code: string, week: string): Promise<LadderView>;
  /** Counts as lost until it is won. */
  startLadder(code: string, week: string, foeId: string): Promise<{ points: number }>;
  winLadder(code: string, week: string): Promise<{ points: number; gained: number }>;
}

/** One of a group that wears down the boss of the week together. */
export interface PackMember {
  name: string;
  /** Thousandths of their own boss. */
  done: number;
  isMe: boolean;
}

export interface PackConfig {
  maxMembers: number;
  /** The boss has health for this many even when fewer are there. */
  minMembers: number;
  hpPerMember: number;
  gems: number;
}

export interface PackApi {
  /** Joins or updates. `members` is null when the group is full; `last` is the group a week ago, if the player was in one. */
  putPack(code: string, week: string, pack: string, name: string, done: number): Promise<{ members: PackMember[] | null; last?: PackMember[] | null }>;
  leavePack(code: string, week: string, pack: string): Promise<void>;
}

export type MapSort = 'new' | 'top' | 'mine';

/** A map on the list of all players. */
export interface SharedMap {
  map: string;
  /** Who made it. */
  name: string;
  plays: number;
  wins: number;
  likes: number;
  isMine: boolean;
  isLiked: boolean;
}

export interface MapApi {
  /** False when the map is there already. */
  shareMap(code: string, map: string, name: string): Promise<boolean>;
  maps(code: string, sort: MapSort, page: number): Promise<{ rows: SharedMap[]; total: number }>;
  noteMap(code: string, map: string, kind: 'play' | 'win' | 'like' | 'report'): Promise<void>;
  removeMap(code: string, map: string): Promise<void>;
}

export interface MatchRecord {
  /** The other squad. */
  code: string;
  wins: number;
  tries: number;
}

export type TacticKind = 'keg' | 'thicket' | 'tower';

/** Something on the field that helps whoever uses it. */
export interface TacticSpot {
  id: string;
  kind: TacticKind;
  /** The fight it belongs to. */
  campId: string;
  x: number;
  y: number;
}

export type VillageEffect = 'enhanceDiscountPct' | 'commanderHpPct' | 'expPct' | 'idleHours';

export interface VillageHouse {
  id: string;
  /** Where its foot stands, in percent of the picture. */
  x: number;
  y: number;
  /** Price, freed bosses needed and value of the effect, for each size. */
  costs: number[];
  needs: number[];
  effect: VillageEffect;
  values: number[];
}

/** A freed boss: the one of a stage, or the hidden one of a stage. */
export interface VillageResident {
  id: string;
  stage?: number;
  secret?: number;
  x: number;
  y: number;
  size: number;
}

export interface VillageConfig {
  houses: VillageHouse[];
  residents: VillageResident[];
}

/** `fetch` brings loot, `scout` points at chests, `guard` takes a blow for the Commander. */
export type PetTalent = 'fetch' | 'scout' | 'guard';

export interface PetDefinition {
  id: string;
  /** Moves in once this stage is cleared. */
  stage: number;
  color: string;
  talent: PetTalent;
  /** Per level: reach in pixels, or percent of the blow taken away. */
  values: number[];
  /** Where it plays in the village, in percent of the picture. */
  x: number;
  y: number;
}

export interface PetConfig {
  /** Love needed for each level. */
  levels: number[];
  love: { pat: number; run: number; win: number };
  /** Blows below this share of the Commander's health are left alone. */
  minHitPct: number;
  size: number;
  speed: number;
  /** From how near a pointed-out chest is shown through the fog. */
  digRadius: number;
  pets: PetDefinition[];
}

export interface PetState {
  chosen: string | null;
  love: Record<string, number>;
  /** The last day a pet was patted. */
  pattedOn: string;
}

export type HuntMove = 'sweep' | 'chase' | 'refuge';

export interface HuntBoss {
  id: string;
  moves: HuntMove[];
}

export interface HuntPlace {
  weekKey: string;
  /** The day the fight counts for. */
  dayKey: string;
}

export interface HuntProgress extends HuntPlace {
  maxHp: number;
  dealt: number;
  /** The most damage in one fight. */
  best: number;
  /** Marks already paid. */
  paid: number;
  /** Fights on that day. */
  tries: number;
}

export interface HuntConfig {
  /** Share of its health that its parts are measured by. */
  partsHpPct: number;
  unlockStage: number;
  triesPerDay: number;
  fightSec: number;
  baseHp: number;
  hpPctPerStage: number;
  hpPctPerTier: number;
  baseAtk: number;
  atkPctPerStage: number;
  atkPctPerTier: number;
  def: number;
  opening: { firstDelaySec: number; intervalSec: number };
  marks: Array<{ pct: number; gold: number; minRarity?: Rarity }>;
  /** Lent to a player who has no squad of their own yet. */
  beginners: ArmyUnit[];
  moves: Record<HuntMove, BossAbility>;
  bosses: HuntBoss[];
}

/** A fight against the boss of the week with a finished squad. */
export type MomentKind = 'boss' | 'villain' | 'parry' | 'part' | 'duo' | 'master' | 'reaction' | 'kill';

/** Something worth showing to friends. */
export interface Moment {
  kind: MomentKind;
  name?: string;
}

export interface MomentsConfig {
  /** Of the video, in pixels; the height follows the screen. */
  width: number;
  fps: number;
  bitsPerSecond: number;
  /** A device that draws fewer pictures a second than this stops filming. */
  minFps: number;
  /** Nothing seen for this long starts the clip anew. */
  quietSec: number;
  clipSec: number;
  maxSec: number;
  /** The longest clip of the end of a fight, which begins once the boss has so little health left. */
  holdSec: number;
  nearEndPct: number;
  /** Goes on this long after a moment. */
  tailSec: number;
  chainSec: number;
  chainBonus: number;
  points: Record<MomentKind, number>;
  /** Kinds of video, the most widely understood first. */
  types: string[];
}

export type VillainMoveKind = 'slam' | Exclude<BossAbility['kind'], 'sweep' | 'chase' | 'refuge'>;

/** A move of a boss the player has in hand. */
export interface VillainMove {
  kind: VillainMoveKind;
  cooldownSec: number;
  ability?: BossAbility;
}

export interface VillainConfig {
  unlockStage: number;
  /** The squad holds out if it still stands after this long. */
  fightSec: number;
  /** How long the squad's plain blows need for the boss, and how many of the boss's a fighter takes. */
  secToFall: number;
  blowsToFell: number;
  commanderHpMult: number;
  minMoveSpeed: number;
  telegraphMult: number;
  /** The boss stands still for this part of the time its slam is announced. */
  slamRootShare: number;
  easierPctPerWin: number;
  maxWinsCounted: number;
  /** Buttons beside the slam. */
  maxMoves: number;
  aiSkillGapSec: number;
  safeDistance: number;
  /** Gems for the first, second... win with a boss; the last one goes on. */
  prizes: number[];
  order: VillainMoveKind[];
  moves: Record<VillainMoveKind, { cooldownSec: number; icon: string; color: string }>;
}

/** The player is the boss and somebody's squad comes for it. */
export interface VillainRun {
  bossId: string;
  /** The squad's code and whose it is. */
  army: string;
  name: string;
}

export interface HuntRun extends HuntPlace {
  bossId: string;
  army: ArmyUnit[];
}

export interface AskQuestion {
  id: string;
  /** Words of 3 to 10 letters, each used by one question only. */
  answers: string[];
}

export interface AskConfig {
  firstAfterRuns: number;
  everyRuns: number;
  questions: AskQuestion[];
}

export type TaleStep =
  | { kind: 'win' | 'boss' | 'stand' | 'flawless' | 'best' | 'dealt' | 'taken' | 'healed'; count: number }
  /** Won with this other hero in the squad. */
  | { kind: 'beside'; with: string; count: number };

/** Three steps with a hero, then a second skill that comes by itself. */
export interface HeroTale {
  unitId: string;
  steps: TaleStep[];
  /** The hero whose effects are drawn. */
  look: string;
  everySec: number;
  firstSec: number;
  skill: Omit<UnitUltimateConfig, 'nameKey' | 'descriptionKey' | 'mastery'> & { extra?: Omit<UltimateMastery, 'nameKey' | 'descriptionKey'> };
}

export interface TaleConfig {
  /** Rank of friendship that starts the tale. */
  opensAtRank: number;
  gems: number;
  tales: HeroTale[];
}

/** Two phones against one boss. */
export interface CoopRun {
  /** The boss walks as it does on the phone of the host. */
  side: 'host' | 'guest';
  bossId: string;
  hp: number;
  /** Stages the host has cleared, which make the boss hit harder. */
  stages: number;
  army: ArmyUnit[];
  mate: { commander: string; army: ArmyUnit[] };
}

/** One of the eight teams of a cup. */
export interface CupTeam {
  id: string;
  hp: number;
  gold: number;
  level: number;
  /** Rounds since the last level, which make the next one cheaper. */
  waited: number;
  roster: UnitInstance[];
}

export interface CupState {
  round: number;
  me: CupTeam;
  rivals: CupTeam[];
  shop: ShopState;
  /** The rival to fight next. */
  foe: string;
  last: { foe: string; won: boolean; damage: number } | null;
  /** Where the player ended up; null while the cup goes on. */
  place: number | null;
  bought: number;
}

export interface CupConfig {
  unlockStage: number;
  hp: number;
  /** How strong the squads of the rivals are in a fight; 1 is as strong as the player's. */
  foeStat: number;
  startGold: number;
  income: { base: number; win: number; per: number; mostInterest: number };
  levels: Array<{ slots: number; shopLevel: number; price: number }>;
  levelDrop: number;
  damage: { base: number; perRound: number; perSurvivor: number };
  power: { perCost: number; star: number[]; traitPct: number; exponent: number };
  prizes: number[];
  paidPerDay: number;
  rivals: Array<{ id: string; face: string; likes: string[]; saves: number }>;
}

/** What a cup is played with. */
export interface CupContent {
  config: CupConfig;
  units: Readonly<Record<string, UnitDefinition>>;
  synergies: readonly SynergyDefinition[];
  shop: ShopConfig;
}

export type TameSkillId = 'shield' | 'healer' | 'jailer' | 'leaper' | 'plague' | 'melee' | 'ranged' | 'tank';

export interface TameConfig {
  chancePct: number;
  /** Somebody stays for sure after this many camps where nobody did. */
  sureAfter: number;
  holdSec: number;
  reach: number;
  size: number;
  statPct: number;
  perCampPct: number;
  mana: number;
  startingMana: number;
  skills: Record<TameSkillId, Pick<UnitUltimateConfig, 'effect' | 'powerMultiplier' | 'radius' | 'durationSec' | 'count'>>;
}

export interface Nemesis {
  archetypeId: string;
  nameId: number;
  level: number;
  /** How often it beat the player. */
  wins: number;
  /** The hero that hurt it most, who hurts it more from then on. */
  scar?: string;
}

/** Who struck the last blow of a lost fight. */
export interface FelledBy {
  archetypeId: string;
  scar?: string | undefined;
  isNemesis?: boolean;
}

export interface NemesisConfig {
  fromStage: number;
  maxLevel: number;
  statBase: number;
  statPerLevel: number;
  scarPct: number;
  names: number;
  lines: number;
  gems: number;
  gemsPerLevel: number;
  loot: Rarity;
}

export interface CoopConfig {
  unlockStage: number;
  unitsEach: number;
  fightSec: number;
  pulseMs: number;
  helloMs: number;
  goneAfterMs: number;
  /** How far each side starts from the middle. */
  apart: number;
  /** The boss goes from one player to the other this often; it hurts the one it is after more, the other less. */
  aimSec: number;
  aimedPct: number;
  sparedPct: number;
  /** A fallen Commander can be helped up from this close, this many seconds long, before `bleedSec` is over. */
  reach: number;
  helpSec: number;
  bleedSec: number;
  upPct: number;
  mostHelp: number;
  /** Gems for the first, second... win of a day. */
  prizes: number[];
  hpPerStar: Record<StarLevel, number>;
  hpBase: number;
  bosses: string[];
}

export interface TacticsConfig {
  gap: number;
  margin: number;
  tries: number;
  /** The player is told what a thing does from this far away. */
  tipReach: number;
  perCamp: { kegs: [number, number]; towerChance: number; thicketChance: number };
  atBoss: { kegs: number; tower: number };
  inSiege: { kegs: number; tower: number };
  /** Distance from the middle of the fight (its edge when left out) and angles in degrees, 90 being below. */
  places: Record<TacticKind, { from?: number; to?: number; angles: Array<[number, number]> }>;
  keg: { reach: number; fuseSec: number; chainFuseSec: number; radius: number; damagePct: number; bossDamagePct: number; commanderPct: number };
  thicket: { radius: number; waitSec: number; stunSec: number; manaPct: number };
  tower: { reach: number; captureSec: number; range: number; everySec: number; damagePct: number; bossDamagePct: number };
}

export interface FoeRank {
  kills: number;
  /** Extra damage against this foe. */
  damagePct: number;
}

export interface BestiaryConfig {
  ranks: Record<'crowd' | 'boss', FoeRank[]>;
}

export interface StoryPanel {
  picture: string;
  /** `narrator`, `commander`, or the id of a boss. */
  speaker: string;
}

/** Told once, before or after a stage. The words are in the texts, by scene and panel. */
export interface StoryScene {
  id: string;
  stageId: string;
  when: 'start' | 'end';
  panels: StoryPanel[];
}

export interface ArmyLists {
  units: readonly string[];
  gear: readonly string[];
  evolutions: Evolutions;
}

export interface ArmyConfig {
  kept: number;
  matchesKept: number;
  /** Smaller squads are not worth keeping. */
  minUnits: number;
  /** Makes up for the Commander, whom the other side does not have. */
  foeHpMult: number;
  foeAtkMult: number;
  manaPerHit: number;
  manaPerSecTaken: number;
  castPowerPct: number;
  healPct: number;
  maxRadius: number;
  volleyTargets: number;
}

export type FeatureId = 'synergy' | 'gear' | 'savings' | 'route' | 'relics' | 'hub' | 'goals' | 'village' | 'draw' | 'temper' | 'quick' | 'challenge' | 'puzzle' | 'tower' | 'friends' | 'hunt' | 'journey';

export type ModeGroupId = 'adventure' | 'daily' | 'friends';

/** Ways to play that are listed together. */
export interface ModeGroup {
  id: ModeGroupId;
  modes: FeatureId[];
}

/** A part of the game new players meet a little later. */
export interface FeatureDefinition {
  id: FeatureId;
  /** Fights won, over all runs. */
  fights: number;
  stage: number;
}

export type AdviceId =
  | 'gate'
  | 'bench'
  | 'gear'
  | 'casts'
  | 'front'
  | 'frontPlace'
  | 'gold'
  | 'danger'
  | 'slots'
  | 'merge'
  | 'talents'
  | 'stronger';

export interface AdviceConfig {
  /** How many pieces of advice are given at once. */
  shown: number;
  idleGold: number;
  bagGear: number;
  /** A unit that falls before this share of the fight fell early. */
  earlyFallShare: number;
  tanksWanted: number;
  starsWanted: number;
  /** Shorter fights leave no time for skills. */
  quickFightSec: number;
  /** Enemy health left up to which it was a close call. */
  closeCallPct: number;
}

export type FightRating = 'easy' | 'fair' | 'hard';

export interface DangerDefinition {
  nameKey: string;
  tipKey: string;
  /** Classes that deal with it well. */
  counters: ClassId[];
}

export interface ScoutingConfig {
  /** Power of the enemies over that of the squad, up to which a fight counts as easy or fair. */
  rating: { easy: number; fair: number };
  dangers: Record<DangerId, DangerDefinition>;
}

/** What the player learns about a fight before starting it. */
/** Something about the way a player fights that foes can make use of. */
export type HabitId = 'carry' | 'ranged' | 'healing' | 'close';

/** Won fights in a row in which nobody fell, or in which somebody did. */
export interface Streak {
  kind: 'clean' | 'rough';
  count: number;
}

export interface PickOffer {
  unitId: string;
  gearId: string;
}

export interface EconomyConfig {
  interest: { per: number; gold: number; max: number };
  /** Gold after a win, by how long the streak is. */
  streak: Record<Streak['kind'], number[]>;
  /** A hero for free after so many won camps; `levelBonus` makes them better than those in the shop. */
  pick: { afterCamps: number[]; offers: number; levelBonus: number; goldInstead: number };
  /** How often a hero can be traded in, renewed with every won camp. */
  tradesPerCamp: number;
}

export type RouteKind = 'hard' | 'shop' | 'event' | 'rest';
export type RouteMap = ReadonlyArray<readonly RouteKind[]>;

export interface RouteStop {
  kind: RouteKind;
  /** Comes once so many camps are won; a hard camp is the one that follows on the list. */
  after: number;
}

export interface RouteConfig {
  rungs: number;
  lanes: number;
  weights: Record<RouteKind, number>;
  hard: { statPct: number; goldPct: number; relics: number; fragments: number };
  shop: { freeRerolls: number; gold: number };
  rest: { healPct: number; squad: StatModifier };
}

export interface AnswerConfig {
  fromStage: number;
  /** How many camps prepare after each won one. */
  campsAhead: number;
  leastUnits: number;
  /**
   * What wins without a scratch lead to: `easyPct` and `hardPct` are the damage taken, as a share of the squad's health.
   * Each step makes the foes ahead stronger, and what they drop too.
   */
  heat: { easyPct: number; hardPct: number; most: number; statPct: number; bossShare: number };
  /**
   * How foes get used to heroes of three stars. `fromShare` is the share of the damage that makes a name, the
   * Pct values are what one fight adds or takes away; `base`, `perTier` and `most` limit it.
   */
  wary: { fromShare: number; starPct: number; awakePct: number; restPct: number; base: number; perTier: number; most: number; tellFrom: number };
  /** `from` is the share from which on it is a habit. */
  habits: Record<HabitId, { from: number; foe: string }>;
}

/** Something worth telling about a run. */
export type RunBeat =
  | { kind: 'start'; unitIds: string[] }
  | { kind: 'fight'; camp: number; lowPct: number; fallen: number; heroId: string; foeId: string }
  | { kind: 'star'; unitId: string; star: StarLevel }
  | { kind: 'awake'; unitId: string }
  | { kind: 'fused'; unitId: string; otherId: string }
  | { kind: 'tamed' | 'avenged'; foeId: string }
  | { kind: 'wager'; gold: number }
  | { kind: 'relic'; relicId: string };

export type TurnKind = 'star2' | 'star3' | 'awake' | 'fused' | 'tamed' | 'avenged' | 'wager' | 'relic';

export interface ComicConfig {
  /** Somebody who never had less health than this had an easy run. */
  calmFromPct: number;
  /** How much closer every fallen hero makes a fight. */
  fallenPct: number;
  /** Which event makes the better turning point. */
  weights: Record<TurnKind, number>;
}

export interface ComicPanel {
  scene: 'start' | 'danger' | 'turn' | 'end';
  textKey: string;
  vars: Record<string, number>;
  heroes: string[];
  foe?: string;
  relicId?: string;
}

/** Everything that has to be true for a temper to show. */
export interface TemperWhen {
  hpBelowPct?: number;
  foesNear?: number;
  /** Whether it did the most damage of the squad so far. */
  isBest?: boolean;
  untilSec?: number;
  hasCompany?: boolean;
}

export interface Mood {
  dealtPct?: number;
  takenPct?: number;
  hastePct?: number;
  killHealPct?: number;
  stepsBack?: boolean;
}

/** What a hero sees around itself in a fight. */
export interface Situation {
  hpPct: number;
  foesNear: number;
  alliesNear: number;
  isBest: boolean;
  sec: number;
}

export interface TemperConfig {
  /** How far it looks around. */
  near: number;
  lookEverySec: number;
  stepBackSec: number;
  stepBackGapSec: number;
  tempers: Array<{ id: string; when: TemperWhen; mood: Mood }>;
}

export interface Point {
  x: number;
  y: number;
}

export type GestureShape = 'circle' | 'bolt' | 'vee' | 'line';

export interface DrawnGrade {
  id: 'great' | 'good' | 'rough';
  fromScore: number;
  /** Added to the power of the skill. */
  powerPct: number;
}

/** Skills that are drawn on the screen. */
export interface GestureConfig {
  /** Anything shorter is a tap, in pixels. */
  minLength: number;
  minScore: number;
  /** The shape of the first skill, the second and so on. */
  order: GestureShape[];
  /** Corners of the shapes made of straight strokes. */
  shapes: Record<string, Array<[number, number]>>;
  /** The best first. */
  grades: DrawnGrade[];
}

/** The evening in the middle of a run. */
export interface CampfireConfig {
  eventId: string;
  healPct: number;
  train: StatModifier;
  /** For each of two friends while both are on the field. */
  pals: StatModifier;
}

export type CampfireChoice = { kind: 'rest' | 'pals' } | { kind: 'train'; unitId: string };

/** What was done there, and who it is about. */
export interface CampfireSeat {
  kind: CampfireChoice['kind'];
  unitIds: string[];
}

/** Two squads that meet once a day: the player only decides who stands where. */
export interface PuzzleConfig {
  unlockStage: number;
  tries: number;
  fightSec: number;
  /** Strength of the foes, who have no Commander to share the blows with. */
  foeStat: number;
  /** Paid for solving it at the first, second or third try. */
  gems: number[];
  /** Weeks of seven, from Monday to Sunday. `winPct` is how often a random setup wins. */
  puzzles: Array<{ foe: string; answer: string; winPct: number }>;
}

/** A boss put together by a player. */
export interface BossDesign {
  /** The boss whose looks and way of walking it has. */
  body: string;
  moves: string[];
  weak: string;
  /** From 1 up. */
  power: number;
}

export interface ForgeConfig {
  unlockStage: number;
  fightSec: number;
  moveCount: number;
  /** How many beaten bosses are remembered. */
  kept: number;
  gemsPerPower: number;
  def: number;
  opening: { firstDelaySec: number; intervalSec: number };
  powers: Array<{ hp: number; atk: number }>;
  bodies: string[];
  weaks: Record<string, { hpPct: number; weakPct?: number; stopsFirst?: boolean }>;
  moves: Record<string, BossAbility>;
  /** Where the weak point sits on each body. */
  places: Record<string, Pick<BossPart, 'id' | 'x' | 'y'>>;
}

/** A fight against a built boss. */
export interface ForgeRun {
  design: BossDesign;
  /** The time its maker needed; 0 when nobody has beaten it yet. */
  target: number;
  army: ArmyUnit[];
}

export type WagerKind = 'fast' | 'nobody' | 'unhurt' | 'handsOff';

export interface WagerOffer {
  kind: WagerKind;
  /** The time to win in, for a bet on speed. */
  seconds?: number;
}

/** Gold put on how a fight will go. */
export interface Wager extends WagerOffer {
  campId: string;
  stake: number;
}

export interface WagerConfig {
  offered: number;
  seconds: Record<FightRating, number>;
  unhurtPct: number;
  stake: { base: number; perCamp: number };
  /** What each kind pays on top of the stake, as a share of it. */
  kinds: Record<WagerKind, number>;
}

export interface ScoutReport {
  /** What can be bet on this camp. */
  wagers?: { campId: string; offers: WagerOffer[] };
  title: string;
  enemies: CampEnemySpawn[];
  rating: FightRating;
  /** How many of the player's own squad will step out of the mirrors. */
  mirror?: number;
  mutationId?: string;
  /** How much stronger it became because the player had it easy. */
  heatPct?: number;
  /** Heroes the foes are used to, the best known first. */
  wary?: Array<{ unitId: string; pct: number }>;
  /** What this camp has learned about the player. */
  habit?: HabitId;
}

/** What the player told one hero to do. */
export type UnitOrder<Foe> = { kind: 'attack'; foe: Foe; partId?: string } | { kind: 'back'; leftSec: number };

/** Something on a boss that heroes can be sent to break. */
export interface BossPart {
  id: string;
  /** Its health, as a share of the boss's. */
  hpPct: number;
  /** Where it sits, in shares of the boss's size from its middle, while the boss faces right. */
  x: number;
  y: number;
  /** Moves that are gone once it is broken. */
  stops?: BossAbility['kind'][];
  /** How much more every blow hurts from then on. */
  weakPct?: number;
}

export interface BossPartState {
  part: BossPart;
  hp: number;
  maxHp: number;
}

export interface BossPartsConfig {
  /** What the body still takes of a blow that is aimed at a part. */
  orderedBodyPct: number;
  /** What a part takes of all other blows. */
  strayPct: number;
  /** A broken part stuns the boss for so long. */
  stunSec: number;
  /** More gold from the boss for each broken part. */
  goldPct: number;
  parts: Record<string, BossPart[]>;
}

export interface OrdersConfig {
  /** How close to a hero a finger must land, and how close to a foe it must let go. */
  grabRadius: number;
  aimRadius: number;
  /** The same for a part of a boss. */
  partRadius: number;
  /** Less movement than this is a hold. */
  dragPx: number;
  holdSec: number;
  slowScale: number;
  slowMaxSec: number;
  /** How long a hero stays back, and how far behind the Commander. */
  backSec: number;
  backGap: number;
  /** Fights won at which the player is told about orders. */
  hintAtWins: number[];
}

export interface ParryConfig {
  /** How long before a blow lands a tap still answers it. */
  windowSec: number;
  /** How long taps count for nothing after one that came too early. */
  lockSec: number;
  /** How long after a parry the next one can be. */
  restSec: number;
  /** Stun for the first, second and later parries of a fight. */
  stunSec: number[];
  /** Players with fewer won fights are told about parrying before a boss. */
  hintBelowWins: number;
}

export type MarkElement = ElementId | 'water' | 'thorn';

export interface Reaction {
  id: string;
  of: [MarkElement, MarkElement];
  color: string;
  sfx: string;
  radius: number;
  /** Damage as a share of the attack of whoever set it off. */
  powerPct: number;
  /** Foes in range often miss for this long. */
  blindSec?: number;
  stunSec?: number;
  freezeSec?: number;
  ignitePct?: number;
  /** Every blow hurts foes in range more for a while. */
  weakenPct?: number;
  weakenSec?: number;
  /** Drawn as lightning from foe to foe instead of a blast. */
  isChain?: boolean;
}

export interface ReactionConfig {
  markSec: number;
  /** How long before a foe can suffer the same reaction again. */
  againSec: number;
  foundGold: number;
  blindMissPct: number;
  /** Weather that soaks everybody. */
  wetWeather: string[];
  /** Units whose ultimates leave thorns. */
  thornUnits: string[];
  elements: Record<MarkElement, string>;
  reactions: Reaction[];
}

/** What a foe has on it: when each mark fades, and when each reaction last happened. */
export interface ElementMarks {
  until: Partial<Record<MarkElement, number>>;
  last: Partial<Record<string, number>>;
}
