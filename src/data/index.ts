import { t } from './i18n';
import { RARITY_ORDER } from '../core/equipment';
import type { LootRules } from '../core/loot';
import { voiceRecipe } from '../core/voices';
import achievementsJson from './achievements.json';
import challengeJson from './challenge.json';
import pathsJson from './paths.json';
import tacticsJson from './tactics.json';
import cloudJson from './cloud.json';
import talesJson from './tales.json';
import askJson from './ask.json';
import coopJson from './coop.json';
import gesturesJson from './gestures.json';
import tempersJson from './tempers.json';
import campfireJson from './campfire.json';
import puzzleJson from './puzzles.json';
import forgeJson from './forge.json';
import comicJson from './comic.json';
import wagerJson from './wager.json';
import unionJson from './union.json';
import cupJson from './cup.json';
import tameJson from './tame.json';
import nemesisJson from './nemesis.json';
import routeJson from './route.json';
import economyJson from './economy.json';
import updateJson from './update.json';
import petsJson from './pets.json';
import parryJson from './parry.json';
import reactionsJson from './reactions.json';
import ladderJson from './ladder.json';
import landmarksJson from './landmarks.json';
import marketJson from './market.json';
import groundJson from './ground.json';
import diegeticJson from './diegetic.json';
import surprisesJson from './surprises.json';
import lootJson from './loot.json';
import ordersJson from './orders.json';
import bossPartsJson from './bossParts.json';
import voicesJson from './voices.json';
import villageJson from './village.json';
import huntJson from './hunt.json';
import momentsJson from './moments.json';
import packJson from './pack.json';
import natureJson from './nature.json';
import reminderJson from './reminder.json';
import companionsJson from './companions.json';
import region1Json from './regions/region_1.json';
import region2Json from './regions/region_2.json';
import region3Json from './regions/region_3.json';
import region4Json from './regions/region_4.json';
import wavesJson from './waves.json';
import answersJson from './answers.json';
import villainJson from './villain.json';
import bestiaryJson from './bestiary.json';
import comfortJson from './comfort.json';
import commandersJson from './commanders.json';
import unitsJson from './units.json';
import synergiesJson from './synergies.json';
import skillsJson from './skills.json';
import itemsJson from './items.json';
import stagesJson from './stages.json';
import eventsJson from './events.json';
import evolutionsJson from './evolutions.json';
import impactJson from './impact.json';
import feelJson from './feel.json';
import gearJson from './gear.json';
import goalsJson from './goals.json';
import journeyJson from './journey.json';
import armyJson from './army.json';
import adviceJson from './advice.json';
import replayJson from './replay.json';
import plansJson from './plans.json';
import soundsJson from './sounds.json';
import seasonsJson from './seasons.json';
import rhythmJson from './rhythm.json';
import mirrorJson from './mirror.json';
import duosJson from './duos.json';
import quickJson from './quick.json';
import firstRunJson from './firstRun.json';
import newcomerJson from './newcomer.json';
import workshopJson from './workshop.json';
import featuresJson from './features.json';
import modesJson from './modes.json';
import bondsJson from './bonds.json';
import relicsJson from './relics.json';
import rigsJson from './rigs.json';
import scoutingJson from './scouting.json';
import sceneryJson from './scenery.json';
import mutationsJson from './mutations.json';
import weatherJson from './weather.json';
import musicJson from './music.json';
import ambienceJson from './ambience.json';
import terrainJson from './terrain.json';
import storyJson from './story.json';
import towerJson from './tower.json';
import vfxJson from './vfx.json';
import { encodeArmy } from '../core/army';
import type { TemperConfig, CampfireConfig, GestureConfig, PuzzleConfig, ForgeConfig, ComicConfig, UnionConfig, WagerConfig, CupConfig, CupContent, TameConfig, NemesisConfig, AskConfig, CoopConfig, TaleConfig, EconomyConfig, RouteConfig,
  AdviceConfig,
  ArmyConfig,
  JourneyConfig,
  FirstRunConfig,
  NewcomerConfig,
  QuickConfig,
  DuoConfig,
  PlanConfig,
  MirrorConfig,
  RhythmConfig,
  SeasonConfig,
  ReplayConfig,
  ArmyLists,
  AdviceId,
  FeatureDefinition,
  ModeGroup,
  BondConfig,
  RunContent,
  ActiveSkillDefinition,
  AchievementDefinition,
  ChallengeConfig,
  FeatLimits,
  OutfitDefinition,
  CommanderDefinition,
  EnemyArchetype,
  EventsConfigFile,
  Evolutions,
  FeelConfig,
  ImpactConfig,
  GearConfig,
  GearDefinition,
  CraftedGear,
  GoalsConfigFile,
  ItemTemplate,
  ItemsConfigFile,
  MusicConfig,
  PassiveTalentDefinition,
  Rarity,
  RelicConfig,
  RunVariationConfig,
  ScoutingConfig,
  RelicDefinition,
  RigConfig,
  SkillsConfigFile,
  BestiaryConfig,
  TacticsConfig,
  PetConfig,
  VillageConfig,
  VoiceConfig,
  BossPartsConfig,
  LadderConfig,
  LandmarkConfig,
  LootConfig,
  SurpriseConfig,
  DiegeticConfig,
  GroundConfig,
  MarketConfig,
  OrdersConfig,
  BoardId,
  WorkshopConfig,
  ReactionConfig,
  ParryConfig,
  VoiceMood,
  AmbienceConfig,
  MutationConfig,
  BurnConfig,
  WeatherConfig,
  HuntConfig,
  MomentsConfig,
  PackConfig,
  NatureConfig,
  ReminderConfig,
  AnswerConfig,
  WavesConfig,
  RegionConfig,
  CompanionConfig,
  VillainConfig,
  PathConfig,
  ComfortConfig,
  StoryScene,
  SoundMap,
  SoundRecipe,
  StageDefinition,
  StageScenery,
  StagesConfigFile,
  SummonDefinition,
  SynergiesConfigFile,
  SynergyDefinition,
  SynergyId,
  UnitDefinition,
  UnitsConfigFile,
  TerrainConfig,
  TowerConfig,
  VfxConfig,
  WorldEventDefinition,
} from '../core/types';

export const UNITS_CONFIG = unitsJson as unknown as UnitsConfigFile;
export const SYNERGIES_CONFIG = synergiesJson as unknown as SynergiesConfigFile;
export const SKILLS_CONFIG = skillsJson as unknown as SkillsConfigFile;
export const ITEMS_CONFIG = itemsJson as unknown as ItemsConfigFile;
export const STAGES_CONFIG = stagesJson as unknown as StagesConfigFile;
export const EVENTS_CONFIG = eventsJson as unknown as EventsConfigFile;

const GOALS_CONFIG = goalsJson as unknown as GoalsConfigFile;
export const QUEST_CONFIG = GOALS_CONFIG.quests;
export const TUTORIAL_STEPS = GOALS_CONFIG.tutorial;

export type SoundId = keyof typeof soundsJson.sounds | `voice_${keyof typeof voicesJson.who}_${VoiceMood}`;
export const IMPACT_CONFIG = impactJson as unknown as ImpactConfig;
export const FEEL_CONFIG = feelJson as unknown as FeelConfig;
export const TERRAIN_CONFIG = terrainJson as TerrainConfig;
export const VFX_CONFIG = vfxJson as unknown as VfxConfig;
export const RIG_CONFIG = rigsJson as unknown as RigConfig;
export const GEAR_CONFIG = gearJson as unknown as GearConfig;
export const PATH_CONFIG = pathsJson as PathConfig;
export const HUNT_CONFIG = huntJson as HuntConfig;
export const MOMENTS_CONFIG = momentsJson as MomentsConfig;
export const PACK_CONFIG = packJson as PackConfig;
export const NATURE_CONFIG = natureJson as unknown as NatureConfig;
export const REMINDER_CONFIG = reminderJson as ReminderConfig;
export const WAVES_CONFIG = wavesJson as WavesConfig;
export const ANSWER_CONFIG = answersJson as AnswerConfig;
export const VILLAIN_CONFIG = villainJson as VillainConfig;
/** Address and public key of the server; empty while there is none. */
/** `boards` names those the server knows; `counts` says whether it takes the nameless totals. */
export const CLOUD_CONFIG = cloudJson as { url: string; key: string; boards: BoardId[]; counts: boolean; ladder: boolean; maps: boolean; packs: boolean; coop: boolean; ask: boolean };
/** Where the Android app looks for new builds, and the oldest app build this code can run in. */
export const TALE_CONFIG = talesJson as TaleConfig;
export const ASK_CONFIG: AskConfig = askJson;
export const TAME_CONFIG = tameJson as TameConfig;
export const NEMESIS_CONFIG = nemesisJson as NemesisConfig;
export const nemesisName = ({ archetypeId, nameId }: { archetypeId: string; nameId: number }): string =>
  t('nemesis.full', { foe: t(ENEMY_MAP[archetypeId]?.nameKey ?? ''), name: t(`nemesis.name.${nameId}`) });
export const COOP_CONFIG: CoopConfig = coopJson;
export const ROUTE_CONFIG: RouteConfig = routeJson;
export const ECONOMY_CONFIG: EconomyConfig = economyJson;
export const UPDATE_CONFIG: { url: string; needs: number } = updateJson;
export const PET_CONFIG = petsJson as PetConfig;
export const VILLAGE_CONFIG = villageJson as VillageConfig;
export const TACTICS_CONFIG = tacticsJson as TacticsConfig;
export const BESTIARY_CONFIG: BestiaryConfig = bestiaryJson;
export const COMFORT_CONFIG: ComfortConfig = comfortJson;
export const STORY = storyJson.scenes as StoryScene[];
export const EVOLUTIONS = evolutionsJson as Evolutions;
export const GEAR_MAP: Record<string, GearDefinition | CraftedGear | undefined> = Object.fromEntries(
  [...GEAR_CONFIG.fragments, ...GEAR_CONFIG.crafted].map((piece) => [piece.id, piece]),
);
export const FEATURES = featuresJson as FeatureDefinition[];
export const MODE_GROUPS = modesJson as ModeGroup[];
export const ADVICE_CONFIG: AdviceConfig = adviceJson;
export const ADVICE_ORDER: readonly AdviceId[] = ['gate', 'bench', 'gear', 'casts', 'front', 'frontPlace', 'gold', 'danger', 'slots', 'merge', 'talents', 'stronger'];
export const BOND_CONFIG: BondConfig = bondsJson as BondConfig;
export const RELIC_CONFIG: RelicConfig = relicsJson;
export const RELICS: RelicDefinition[] = relicsJson.relics.map((relic) => ({
  ...relic,
  nameKey: `relic.${relic.id}.name`,
  descriptionKey: `relic.${relic.id}.desc`,
  iconKey: `relic_${relic.id}`,
}));
export const RELIC_MAP: Record<string, RelicDefinition | undefined> = Object.fromEntries(
  RELICS.map((relic) => [relic.id, relic]),
);
/** The southern half and the lair of the boss of each region. */
const REGION_LOOKS = {
  region_1: { ...sceneryJson.stage_1, lair: sceneryJson.stage_2.lair },
  region_2: { ...sceneryJson.stage_3, lair: sceneryJson.stage_4.lair },
  region_3: { ...sceneryJson.stage_6, lair: sceneryJson.stage_5.lair },
  region_4: { ...sceneryJson.stage_7, lair: sceneryJson.stage_8.lair },
};
export const SCENERY_CONFIG = { ...sceneryJson, arena: sceneryJson.tower, ...REGION_LOOKS } as unknown as Record<string, StageScenery>;
const { sounds: recipes, ...soundMap } = soundsJson;
export const PARRY_CONFIG: ParryConfig = parryJson;
export const REACTION_CONFIG = reactionsJson as ReactionConfig;
export const LADDER_CONFIG = ladderJson as LadderConfig;
export const ORDERS_CONFIG: OrdersConfig = ordersJson;
/** What can be broken off a boss, by the id of its archetype. */
export const BOSS_PARTS_CONFIG = bossPartsJson as BossPartsConfig;
export const VOICE_CONFIG: VoiceConfig = voicesJson;
const voices = Object.entries(VOICE_CONFIG.who).flatMap(([id, who]) =>
  (Object.keys(who.say) as VoiceMood[]).map((mood) => [`voice_${id}_${mood}`, voiceRecipe(who, mood, VOICE_CONFIG, id.startsWith('boss_'))] as const),
);
export const SOUNDS = { ...recipes, ...Object.fromEntries(voices) } as Record<SoundId, SoundRecipe>;
/** Which sound belongs to whom, and what each place answers. */
export const SOUND_MAP: SoundMap = soundMap;

export const UNITS: UnitDefinition[] = UNITS_CONFIG.units;
export const STAR_SCALING = UNITS_CONFIG.starScaling;
export const SHOP_CONFIG = UNITS_CONFIG.shopConfig;
export const FORMATION_CONFIG = UNITS_CONFIG.formation;
export const CONTROL_CONFIG = UNITS_CONFIG.control;
export const ASSASSIN_CONFIG = UNITS_CONFIG.assassin;
export const BURN_CONFIG: BurnConfig = UNITS_CONFIG.burn;
export const SUMMONS: SummonDefinition[] = UNITS_CONFIG.summons;

export const SYNERGIES: SynergyDefinition[] = SYNERGIES_CONFIG.synergies;

export const COMMANDER_BASE_STATS = SKILLS_CONFIG.commanderBaseStats;
export const ACTIVE_SKILLS: ActiveSkillDefinition[] = SKILLS_CONFIG.activeSkills;
/** Who can lead a run; the first one from the start. */
export const COMMANDERS: CommanderDefinition[] = commandersJson.map((commander) => ({
  ...commander,
  nameKey: `commander.${commander.id}.name`,
  descriptionKey: `commander.${commander.id}.desc`,
}));
export const PASSIVE_TALENTS: PassiveTalentDefinition[] = SKILLS_CONFIG.passiveTalents;

export const ITEM_TEMPLATES: ItemTemplate[] = ITEMS_CONFIG.templates;
export const ITEM_RARITIES = ITEMS_CONFIG.rarities;
export const LANDMARK_CONFIG: LandmarkConfig = landmarksJson;
export const MARKET_CONFIG = marketJson as MarketConfig;
export const GROUND_CONFIG = groundJson as unknown as GroundConfig;
export const DIEGETIC_CONFIG = diegeticJson as unknown as DiegeticConfig;
export const SURPRISE_CONFIG = surprisesJson as SurpriseConfig;
export const LOOT_CONFIG = lootJson as unknown as LootConfig;
export const LOOT_RULES: LootRules = { templates: ITEM_TEMPLATES, rarities: ITEM_RARITIES, pity: LOOT_CONFIG.pity };
export const ENHANCE_CONFIG = ITEMS_CONFIG.enhanceConfig;
export const FUSION_CONFIG = ITEMS_CONFIG.fusionConfig;

export const ENEMY_ARCHETYPES: EnemyArchetype[] = STAGES_CONFIG.enemyArchetypes;
export const STAGES: StageDefinition[] = STAGES_CONFIG.stages;
export const PROGRESSION_CONFIG = STAGES_CONFIG.progressionConfig;
export const IDLE_CONFIG = STAGES_CONFIG.idleConfig;
export const TIER_CONFIG = STAGES_CONFIG.tierConfig;
export const RUN_VARIATION_CONFIG: RunVariationConfig = { ...EVENTS_CONFIG.variation, terrain: TERRAIN_CONFIG };
export const WORLD_EVENTS: WorldEventDefinition[] = EVENTS_CONFIG.events;

export const UNIT_MAP: Record<string, UnitDefinition> = Object.fromEntries(
  UNITS.map((unit) => [unit.id, unit]),
);

export const SUMMON_MAP: Record<string, SummonDefinition> = Object.fromEntries(
  SUMMONS.map((summon) => [summon.id, summon]),
);

export const SYNERGY_MAP: Record<SynergyId, SynergyDefinition> = Object.fromEntries(
  SYNERGIES.map((syn) => [syn.id, syn]),
) as Record<SynergyId, SynergyDefinition>;

export const SKILL_MAP: Record<string, ActiveSkillDefinition> = Object.fromEntries(
  ACTIVE_SKILLS.map((skill) => [skill.id, skill]),
);

export const TALENT_MAP: Record<string, PassiveTalentDefinition> = Object.fromEntries(
  PASSIVE_TALENTS.map((talent) => [talent.id, talent]),
);

export const ITEM_TEMPLATE_MAP: Record<string, ItemTemplate> = Object.fromEntries(
  ITEM_TEMPLATES.map((tpl) => [tpl.id, tpl]),
);
/** Where the Commander's strength comes from outside a run. */
export const COMMANDER_SOURCES = { templates: ITEM_TEMPLATE_MAP, rarities: ITEM_RARITIES, enhance: ENHANCE_CONFIG, talents: PASSIVE_TALENTS, village: VILLAGE_CONFIG, path: PATH_CONFIG };

export const ENEMY_MAP: Record<string, EnemyArchetype> = Object.fromEntries(
  ENEMY_ARCHETYPES.map((enemy) => [enemy.id, enemy]),
);

export const SCOUTING_CONFIG: ScoutingConfig = {
  rating: scoutingJson.rating,
  dangers: Object.fromEntries(
    Object.entries(scoutingJson.dangers).map(([id, counters]) => [id, { nameKey: `danger.${id}.name`, tipKey: `danger.${id}.tip`, counters }]),
  ) as unknown as ScoutingConfig['dangers'],
};

export const AMBIENCE_CONFIG = ambienceJson as unknown as AmbienceConfig;
export const MUTATION_CONFIG = mutationsJson as unknown as MutationConfig;
export const MUTATION_MAP = Object.fromEntries(MUTATION_CONFIG.kinds.map((kind) => [kind.id, kind]));
export const WEATHER_CONFIG = weatherJson as unknown as WeatherConfig;
export const WEATHER_MAP = Object.fromEntries(WEATHER_CONFIG.kinds.map((kind) => [kind.id, kind]));
export const MUSIC_CONFIG = musicJson as unknown as MusicConfig;
export const FEAT_LIMITS: FeatLimits = achievementsJson.limits;
export const ACHIEVEMENTS: AchievementDefinition[] = achievementsJson.achievements.map((entry) => ({
  ...(entry as AchievementDefinition),
  nameKey: `achievement.${entry.id}.name`,
  descriptionKey: `achievement.${entry.id}.desc`,
}));
export const OUTFITS: OutfitDefinition[] = achievementsJson.outfits.map((outfit) => ({
  ...outfit,
  nameKey: `outfit.${outfit.id}`,
}));
export const CHALLENGE_CONFIG = challengeJson as unknown as ChallengeConfig;
export const TOWER_CONFIG = towerJson.config as unknown as TowerConfig;
/** The arena of the endless tower; not one of the campaign's STAGES. */
export const TOWER_STAGE = towerJson.stage as unknown as StageDefinition;

/** Where two squads meet; it looks like the tower. */
export const ARENA_STAGE: StageDefinition = { ...TOWER_STAGE, id: 'arena', nameKey: 'stage.arena.name', descriptionKey: 'army.hint' };

/** Where the boss of the week waits. */
export const HUNT_STAGE: StageDefinition = { ...TOWER_STAGE, id: 'hunt', nameKey: 'stage.hunt.name', descriptionKey: 'hunt.hint' };

/** Where a boss the player controls waits for a squad. */
export const FORGE_STAGE: StageDefinition = { ...TOWER_STAGE, id: 'forge', nameKey: 'forge.title', descriptionKey: 'forge.hint' };
export const VILLAIN_STAGE: StageDefinition = { ...TOWER_STAGE, id: 'villain', nameKey: 'villain.title', descriptionKey: 'villain.hint' };

/** Open lands with a village, one after the other; reached by their own card, not STAGES. */
export const REGIONS: RegionConfig[] = [region1Json, region2Json, region3Json, region4Json] as unknown as RegionConfig[];
/** By the id of the stage. */
export const REGION_MAP: Record<string, RegionConfig> = Object.fromEntries(REGIONS.map((region) => [region.stage.id, region]));
/** Pictures only this region shows. */
export const regionArt = ({ art, villagers, walls, finds }: RegionConfig): string[] => [
  ...new Set(['region_cave', art.house, art.cliff, ...villagers.map(({ id }) => `region_${id}`), ...walls.flatMap((wall) => wall.art ?? []), ...finds.map((find) => find.art).filter((key) => key.startsWith('region_'))]),
];
export const COMPANION_CONFIG = companionsJson as unknown as CompanionConfig;

export const STAGE_MAP: Record<string, StageDefinition> = Object.fromEntries(
  [...STAGES, ...REGIONS.map(({ stage }) => stage), TOWER_STAGE, ARENA_STAGE, HUNT_STAGE, VILLAIN_STAGE, FORGE_STAGE].map((stage) => [stage.id, stage]),
);

export const WORLD_EVENT_MAP: Record<string, WorldEventDefinition> = Object.fromEntries(
  WORLD_EVENTS.map((event) => [event.id, event]),
);

export const RARITY_LIST: Rarity[] = [...RARITY_ORDER];

export const GESTURE_CONFIG = gesturesJson as unknown as GestureConfig;
export const TEMPER_CONFIG = tempersJson as TemperConfig;
export const CAMPFIRE_CONFIG: CampfireConfig = campfireJson;
export const PUZZLE_CONFIG: PuzzleConfig = puzzleJson;
export const FORGE_CONFIG: ForgeConfig = {
  ...(forgeJson as Omit<ForgeConfig, 'places'>),
  // The guard of each boss is where its body is open.
  places: Object.fromEntries(
    forgeJson.bodies.map((body) => {
      const { id, x, y } = BOSS_PARTS_CONFIG.parts[body]!.at(-1)!;
      return [body, { id, x, y }];
    }),
  ),
};
export const COMIC_CONFIG = comicJson as ComicConfig;
export const WAGER_CONFIG = wagerJson as WagerConfig;
export const UNION_CONFIG = unionJson as UnionConfig;
export const CUP_CONFIG = cupJson as CupConfig;
export const CUP_CONTENT: CupContent = { config: CUP_CONFIG, units: UNIT_MAP, synergies: SYNERGIES, shop: SHOP_CONFIG };

export { vi, t } from './i18n';
export type { I18nKey } from './i18n';

export const REPLAY_CONFIG = replayJson as ReplayConfig;
export const SEASON_CONFIG = seasonsJson as SeasonConfig;
export const RHYTHM_CONFIG: RhythmConfig = rhythmJson;
export const MIRROR_CONFIG = mirrorJson as unknown as MirrorConfig;
export const DUO_CONFIG = duosJson as DuoConfig;
export const QUICK_CONFIG: QuickConfig = quickJson;
export const FIRST_RUN_CONFIG = firstRunJson as FirstRunConfig;
export const NEWCOMER_CONFIG: NewcomerConfig = newcomerJson;
export const WORKSHOP_CONFIG: WorkshopConfig = workshopJson;
export const JOURNEY_CONFIG = journeyJson as JourneyConfig;
export const ARMY_CONFIG: ArmyConfig = armyJson;
/** The order is part of the codes. */
export const ARMY_LISTS: ArmyLists = { units: Object.keys(UNIT_MAP), gear: Object.keys(GEAR_MAP), evolutions: EVOLUTIONS };

export const PLAN_CONFIG: PlanConfig = { kept: plansJson.kept };
/** Examples for those who have no squad of their own yet. */
export const PRESET_PLANS = plansJson.presets.map(({ id, units }) => ({
  id,
  code: encodeArmy(units.map(([unitId, col, row]) => ({ id: unitId as string, star: 2 as const, col: col as number, row: row as number, gear: [] })), ARMY_LISTS),
}));

/** What a saved run may refer to. */
export const RUN_CONTENT: RunContent = {
  stages: Object.fromEntries(Object.values(STAGE_MAP).map(({ id, camps }) => [id, camps.map((camp) => camp.id)])),
  units: new Set(Object.keys(UNIT_MAP)),
  relics: new Set(Object.keys(RELIC_MAP)),
  gear: new Set(Object.keys(GEAR_MAP)),
};

/** Where friends find the game. */
export const SHARE_LINK = 'pichu124.github.io/autochess';
