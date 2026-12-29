import { describe, expect, it } from 'vitest';
import { BONES } from '../core/rigPose';
import { ACTIVE_SKILLS, COMMANDERS, PET_CONFIG, ENEMY_ARCHETYPES, SCENERY_CONFIG, SUMMONS, UNITS, VFX_CONFIG } from '../data';
import { BAKED_RIGS, bakedPortraitUrl, bakedSheetUrl, bakedUrl } from '../game/art/baked';
import { ASSET_MANIFEST_MAP } from '../game/textures/assetManifest';

describe('pictures rendered in Blender', () => {
  const rigs = Object.entries(BAKED_RIGS);

  it('cover every character in the game', () => {
    const everyone = [...COMMANDERS.map((c) => c.textureKey), ...UNITS.map((u) => u.visual.textureKey), ...ENEMY_ARCHETYPES.map((e) => `enemy_${e.id}`), ...SUMMONS.filter((s) => !s.ghost).map((s) => s.visual.textureKey), ...PET_CONFIG.pets.map(({ id }) => `ally_${id}`)];
    expect(Object.keys(BAKED_RIGS).sort()).toEqual(everyone.sort());
  });

  it('cover every skill icon and effect picture', () => {
    const keys = [...ACTIVE_SKILLS.map((skill) => skill.iconKey), ...VFX_CONFIG.pictures, ...Object.keys(VFX_CONFIG.sheets)];
    for (const key of keys) expect(bakedUrl(key), key).toBeTruthy();
  });

  it('cover every prop', () => {
    for (const { props } of Object.values(SCENERY_CONFIG)) for (const { key } of props) expect(bakedUrl(key), key).toBeTruthy();
  });

  it.each(rigs)('%s is a known character with a sheet and portrait for each star level', (key, rig) => {
    expect(ASSET_MANIFEST_MAP[key]).toBeDefined();
    expect(rig.stars).toEqual(key.startsWith('unit_') ? [1, 2, 3] : [1]);
    for (const star of rig.stars) {
      expect(bakedSheetUrl(key, star), `${key} ${star}`).toBeTruthy();
      expect(bakedPortraitUrl(key, star), `${key} ${star}`).toBeTruthy();
    }
  });

  it.each(rigs)('%s has known parts that turn on a joint inside the picture', (_key, { layers, viewBox }) => {
    expect(layers.some((layer) => layer.bone === 'body')).toBe(true);
    for (const { bone, pivotX, pivotY } of layers) {
      expect(BONES).toContain(bone);
      for (const value of [pivotX, pivotY]) {
        expect(value).toBeGreaterThan(0);
        expect(value).toBeLessThan(viewBox);
      }
    }
  });

  it('are loaded for every thing the game puts in the world by name', () => {
    const files = import.meta.glob('../game/**/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const named = Object.values(files).flatMap((code) => [...code.matchAll(/'((?:prop|tactic|world)_[a-z_]+)'/g)].map((match) => match[1]!));
    expect(named).toContain('prop_sky_islet');
    for (const key of named) expect(ASSET_MANIFEST_MAP[key], key).toBeDefined();
  });

  it('say so when there is no picture', () => {
    expect(bakedSheetUrl('unit_nobody', 1)).toBeNull();
    expect(bakedPortraitUrl('nobody', 1)).toBeNull();
    expect(bakedUrl('nothing')).toBeNull();
  });

  it('include the ground tiles that the stages ask for', () => {
    for (const { ground } of Object.values(SCENERY_CONFIG)) {
      expect(ground.tiles).toBeDefined();
      for (const key of Object.values(ground.tiles ?? {})) expect(bakedUrl(key), key).toBeTruthy();
    }
  });
});
