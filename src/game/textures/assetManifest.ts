import {
  ACTIVE_SKILLS,
  COMMANDERS,
  ENEMY_ARCHETYPES,
  GEAR_CONFIG,
  ITEM_TEMPLATES,
  ITEM_RARITIES,
  RARITY_LIST,
  REGIONS,
  regionArt,
  SCENERY_CONFIG, SEASON_CONFIG,
  PET_CONFIG,
  SUMMONS,
  UNITS,
  WORLD_EVENTS,
} from '../../data';

export type AssetCategory =
  | 'commander'
  | 'unit'
  | 'enemy'
  | 'world'
  | 'particle'
  | 'beam'
  | 'effect'
  | 'prop'
  | 'skill_icon'
  | 'item_icon';

export interface AssetManifestEntry {
  key: string;
  category: AssetCategory;
  width: number;
  height: number;
  /**
   * Optional external PNG/spritesheet path.
   * When omitted, BootScene uses the drawing in `src/game/art/<key>.svg`,
   * and failing that a procedural Canvas/Graphics texture.
   */
  externalPath?: string;
  frameWidth?: number;
  frameHeight?: number;
  fallbackColor: string;
}

const staticEntries: AssetManifestEntry[] = [
  {
    key: 'world_chest_closed',
    category: 'world',
    width: 36,
    height: 36,
    fallbackColor: '#d97706',
  },
  {
    key: 'world_chest_locked',
    category: 'world',
    width: 36,
    height: 36,
    fallbackColor: '#b45309',
  },
  {
    key: 'world_chest_open',
    category: 'world',
    width: 36,
    height: 36,
    fallbackColor: '#78716c',
  },
  {
    key: 'world_shrine',
    category: 'world',
    width: 44,
    height: 44,
    fallbackColor: '#10b981',
  },
  ...(['tactic_keg', 'tactic_thicket', 'tactic_tower', 'tactic_tower_lit'] as const).map((key) => ({
    key,
    category: 'world' as const,
    width: 96,
    height: 96,
    fallbackColor: { tactic_keg: '#c0392b', tactic_thicket: '#2f9150', tactic_tower: '#75809a', tactic_tower_lit: '#4fe3ff' }[key],
  })),
  {
    key: 'world_gate',
    category: 'world',
    width: 128,
    height: 128,
    fallbackColor: '#75829c',
  },
  {
    key: 'world_gate_broken',
    category: 'world',
    width: 128,
    height: 128,
    fallbackColor: '#4a5570',
  },
  {
    key: 'loot_gold',
    category: 'world',
    width: 20,
    height: 20,
    fallbackColor: '#fbbf24',
  },
  {
    key: 'loot_exp',
    category: 'world',
    width: 20,
    height: 20,
    fallbackColor: '#38bdf8',
  },
  {
    key: 'particle_dot',
    category: 'particle',
    width: 12,
    height: 12,
    fallbackColor: '#ffffff',
  },
  {
    key: 'particle_ring',
    category: 'particle',
    width: 64,
    height: 64,
    fallbackColor: '#38bdf8',
  },
];

const commanderEntries: AssetManifestEntry[] = COMMANDERS.map(({ textureKey, color }) => ({
  key: textureKey,
  category: 'commander',
  width: 48,
  height: 48,
  fallbackColor: color,
}));

// A ghost wears the picture of whoever fell.
const unitEntries: AssetManifestEntry[] = [...UNITS, ...SUMMONS.filter(({ ghost }) => !ghost)].map((unit) => ({
  key: unit.visual.textureKey,
  category: 'unit',
  width: 44,
  height: 44,
  fallbackColor: unit.visual.primaryColor,
}));

const petEntries: AssetManifestEntry[] = PET_CONFIG.pets.map(({ id, color }) => ({
  key: `ally_${id}`,
  category: 'unit',
  width: 44,
  height: 44,
  fallbackColor: color,
}));

const eventEntries: AssetManifestEntry[] = WORLD_EVENTS.map(({ id, color }) => ({
  key: `event_${id}`,
  category: 'world',
  width: 64,
  height: 64,
  fallbackColor: color,
}));

const regionEntries: AssetManifestEntry[] = [...new Set(REGIONS.flatMap(regionArt))].map((key) => ({ key, category: 'world', width: 64, height: 64, fallbackColor: '#8b7355' }));

const enemyEntries: AssetManifestEntry[] = ENEMY_ARCHETYPES.map((enemy) => ({
  key: `enemy_${enemy.id}`,
  category: 'enemy',
  width: enemy.radius * 2,
  height: enemy.radius * 2,
  fallbackColor: enemy.color,
}));

const beamEntries: AssetManifestEntry[] = RARITY_LIST.map((rarity) => ({
  key: `beam_${rarity}`,
  category: 'beam',
  width: 32,
  height: 96,
  fallbackColor: ITEM_RARITIES[rarity].color,
}));

const skillIconEntries: AssetManifestEntry[] = ACTIVE_SKILLS.map((skill) => ({
  key: skill.iconKey,
  category: 'skill_icon',
  width: 40,
  height: 40,
  fallbackColor: skill.color,
}));

const itemIconEntries: AssetManifestEntry[] = ITEM_TEMPLATES.map((tpl) => ({
  key: tpl.iconKey,
  category: 'item_icon',
  width: 36,
  height: 36,
  fallbackColor:
    tpl.slot === 'weapon' ? '#f87171' : tpl.slot === 'armor' ? '#60a5fa' : '#fbbf24',
}));

/** What lies on the ground after a fight; finished gear only shows in menus. */
const fragmentEntries: AssetManifestEntry[] = GEAR_CONFIG.fragments.map(({ iconKey, color }) => ({
  key: iconKey,
  category: 'item_icon',
  width: 36,
  height: 36,
  fallbackColor: color,
}));

/** Powers of two, so that WebGL can shrink them smoothly. */
const effectEntries: AssetManifestEntry[] = (
  [
    ['fx_glow', 128, 128],
    ['fx_circle', 256, 256],
    ['fx_vortex', 256, 256],
    ['fx_slash', 128, 128],
    ['fx_meteor', 128, 128],
    ['fx_thorn', 128, 128],
    ['fx_shield', 128, 128],
    ['fx_arrow', 128, 48],
    ['fx_leaf', 32, 32],
  ] as const
).map(([key, width, height]) => ({ key, category: 'effect', width, height, fallbackColor: '#ffffff' }));

const propEntries: AssetManifestEntry[] = [
  // The small islands that drift by under the city in the sky are not scattered like the rest.
  ...new Set([...SEASON_CONFIG.seasons.flatMap(({ props }) => props.map(({ key }) => key)), ...Object.values(SCENERY_CONFIG).flatMap((scenery) => scenery.props.map((kind) => kind.key)), 'prop_sky_islet']),
].map((key) => ({ key, category: 'prop', width: 128, height: 128, fallbackColor: '#334155' }));

export const ASSET_MANIFEST: readonly AssetManifestEntry[] = [
  ...staticEntries,
  ...commanderEntries,
  ...unitEntries,
  ...petEntries,
  ...enemyEntries,
  ...eventEntries,
  ...regionEntries,
  ...fragmentEntries,
  ...beamEntries,
  ...effectEntries,
  ...propEntries,
  ...skillIconEntries,
  ...itemIconEntries,
];

export const ASSET_MANIFEST_MAP: Readonly<Record<string, AssetManifestEntry>> = Object.fromEntries(
  ASSET_MANIFEST.map((entry) => [entry.key, entry]),
);
