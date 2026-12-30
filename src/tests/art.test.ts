import { describe, expect, it } from 'vitest';
import { turnToward } from '../core/facing';
import { ACTIVE_SKILLS, COMMANDERS, ENEMY_ARCHETYPES, UNITS, VFX_CONFIG } from '../data';
import { SPRITE_ART, artDataUrl } from '../game/art';
import { BAKED_RIGS, bakedUrl } from '../game/art/baked';
import { ASSET_MANIFEST_MAP } from '../game/textures/assetManifest';

const FORBIDDEN =
  /<(script|image|use|style|text|filter|mask|clipPath|foreignObject|a|animate)\b|\son\w+=|href=|url\((?!#)/i;

describe('sprite art', () => {
  const required = [
    ...COMMANDERS.map((commander) => commander.textureKey),
    ...UNITS.map((unit) => unit.visual.textureKey),
    ...ENEMY_ARCHETYPES.map((enemy) => `enemy_${enemy.id}`),
    ...ACTIVE_SKILLS.map((skill) => skill.iconKey),
  ];

  it.each(required)('has a drawing or a rendered picture for %s', (key) => {
    if (SPRITE_ART[key]) expect(SPRITE_ART[key]).toMatch(/^<svg/);
    else expect(BAKED_RIGS[key] ?? bakedUrl(key), key).toBeTruthy();
  });

  it.each(Object.keys(SPRITE_ART))('%s is self-contained and listed in the manifest', (key) => {
    const svg = SPRITE_ART[key] ?? '';
    expect(svg).not.toMatch(FORBIDDEN);
    expect(svg).toContain('viewBox=');
    expect(ASSET_MANIFEST_MAP[key], key).toBeDefined();
    const ids = [...svg.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(ref);
  });

  it('gives the image a pixel size, which some browsers need to rasterise it', () => {
    const svg = decodeURIComponent(artDataUrl('commander', 128, 64) ?? '');
    expect(svg).toMatch(/^data:image\/svg\+xml,<svg width="128" height="64" /);
    expect(artDataUrl('no_such_art', 8, 8)).toBeNull();
  });
});

describe('skill effects data', () => {
  const stylesByEffect: Record<string, string[]> = {
    shield_bash: ['shield', 'inferno', 'tidal_wave'],
    aoe_heal: ['bloom', 'quake_bloom'],
    pierce_volley: ['arrows', 'laser'],
    void_burst: ['inferno', 'implosion', 'thorns', 'black_hole', 'gold_rain'],
    assassinate: ['ice_blades', 'shadow_blades', 'mirror_blades'],
    summon: ['spores', 'blueprint', 'eclipse'],
    freeze_nova: ['blizzard', 'glacier', 'time_stop'],
    storm: ['storm'],
  };

  it('gives every unit its own ultimate look that fits what the ultimate does', () => {
    const looks = UNITS.map((unit) => {
      const look = VFX_CONFIG.ultimates[unit.id];
      expect(stylesByEffect[unit.ultimate.effect], unit.id).toContain(look?.style);
      return `${look?.style} ${look?.color}`;
    });
    expect(new Set(looks).size).toBe(UNITS.length);
  });

  it('defines a look for every Commander skill', () => {
    for (const skill of ACTIVE_SKILLS) expect(VFX_CONFIG.skills[skill.id], skill.id).toBeDefined();
  });

  it('uses valid colours and bounded particle counts', () => {
    const looks = [...Object.values(VFX_CONFIG.ultimates), ...Object.values(VFX_CONFIG.skills)];
    for (const look of looks) {
      expect(look.color).toMatch(/^#[0-9a-f]{6}$/);
      expect(look.glow).toMatch(/^#[0-9a-f]{6}$/);
      expect(look.particles).toBeGreaterThan(0);
      expect(look.particles).toBeLessThanOrEqual(40);
    }
  });
});

describe('facing', () => {
  it('turns toward the side it moves to', () => {
    expect(turnToward(1, -10, 2)).toBe(-1);
    expect(turnToward(-1, 10, 2)).toBe(1);
  });

  it('keeps its side for tiny or vertical moves, so it does not flicker', () => {
    expect(turnToward(-1, 1.5, 2)).toBe(-1);
    expect(turnToward(1, 0, 2)).toBe(1);
  });
});
