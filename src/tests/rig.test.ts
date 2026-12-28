import { describe, expect, it } from 'vitest';
import { poseRig, sampleClip, type RigInput } from '../core/rigPose';
import { ENEMY_ARCHETYPES, RIG_CONFIG, SUMMONS, UNITS } from '../data';
import { SPRITE_ART, artDataUrl, rigLayers, rigSheetSvg } from '../game/art';

const still: RigInput = { timeSec: 0, walk: 0, stepPhase: 0, clips: [] };
const characters = ['commander', ...UNITS.map((u) => u.visual.textureKey), ...ENEMY_ARCHETYPES.map((e) => `enemy_${e.id}`), ...SUMMONS.map((s) => s.visual.textureKey)];

describe('sampleClip', () => {
  const clip = [
    { at: 0.5, bones: { armF: { rot: -40 } }, root: { x: 4 } },
    { at: 1, bones: { armF: { rot: 20 } } },
  ];

  it('eases in from rest to the first key', () => {
    expect(sampleClip(clip, 0).bones.armF?.rot).toBeCloseTo(0);
    expect(sampleClip(clip, 0.25).bones.armF?.rot).toBeCloseTo(-20);
    expect(sampleClip(clip, 0.25).root.x).toBeCloseTo(2);
  });

  it('moves between keys, treating a missing value as rest', () => {
    expect(sampleClip(clip, 0.5).bones.armF?.rot).toBeCloseTo(-40);
    expect(sampleClip(clip, 0.75).bones.armF?.rot).toBeCloseTo(-10);
    expect(sampleClip(clip, 1).root.x).toBeCloseTo(0);
  });

  it('holds the last key past the end', () => {
    expect(sampleClip(clip, 3).bones.armF?.rot).toBeCloseTo(20);
  });
});

describe('poseRig', () => {
  const walkProfile = { gait: 'walk', attack: 'swing' } as const;

  it('swings the legs in opposite directions while walking and rests them when still', () => {
    const moving = poseRig(walkProfile, { ...still, walk: 1, stepPhase: Math.PI / 2 });
    expect(moving.bones.legF.rot).toBeGreaterThan(10);
    expect(moving.bones.legB.rot).toBeCloseTo(-moving.bones.legF.rot);
    expect(poseRig(walkProfile, still).bones.legF.rot).toBeCloseTo(0);
  });

  it('never sinks a walker below the ground', () => {
    for (let phase = 0; phase < 7; phase += 0.2) {
      expect(poseRig(walkProfile, { ...still, walk: 1, stepPhase: phase }).root.y).toBeLessThanOrEqual(0);
    }
  });

  it('adds clips on top of each other, so being hit does not cancel a swing', () => {
    const swing = { keys: RIG_CONFIG.attacks.swing!.strike, progress: 0.3 };
    const hurt = { keys: RIG_CONFIG.clips.hurt.keys, progress: 0.3 };
    const only = poseRig(walkProfile, { ...still, clips: [swing] });
    const both = poseRig(walkProfile, { ...still, clips: [swing, hurt] });
    const hit = poseRig(walkProfile, { ...still, clips: [hurt] });
    const rest = poseRig(walkProfile, still);
    expect(both.root.x).toBeCloseTo(only.root.x + hit.root.x - rest.root.x);
  });
});

describe('rig data', () => {
  it.each(characters)('%s has a profile whose attack exists', (key) => {
    const profile = RIG_CONFIG.profiles[key];
    expect(profile).toBeDefined();
    expect(RIG_CONFIG.attacks[profile!.attack]).toBeDefined();
  });

  it('starts every strike where its wind-up ends, so nothing jumps', () => {
    for (const [name, attack] of Object.entries(RIG_CONFIG.attacks)) {
      const first = attack.strike[0]!;
      const last = attack.windup.at(-1)!;
      expect(first.at, name).toBe(0);
      expect({ ...first, at: 1 }, name).toEqual({ ...last, at: 1 });
    }
  });

  it('ends every strike and one-shot clip at rest, except falling down', () => {
    const oneShots = [
      ...Object.values(RIG_CONFIG.attacks).map((a) => a.strike),
      ...Object.entries(RIG_CONFIG.clips).filter(([id]) => id !== 'fall').map(([, clip]) => clip.keys),
    ];
    for (const keys of oneShots) expect(keys.at(-1)).toEqual({ at: 1 });
  });
});

/** Later characters only have rendered pictures. */
const drawn = characters.filter((key) => SPRITE_ART[key]);

describe('rig art', () => {
  it.each(drawn)('%s is split into parts with a pivot inside the drawing', (key) => {
    const { layers, viewBox } = rigLayers(key);
    expect(layers.length).toBeGreaterThan(1);
    expect(layers.some((layer) => layer.bone === 'body')).toBe(true);
    for (const { pivotX, pivotY } of layers) {
      expect(pivotX).toBeGreaterThanOrEqual(0);
      expect(pivotX).toBeLessThanOrEqual(viewBox);
      expect(pivotY).toBeGreaterThanOrEqual(0);
      expect(pivotY).toBeLessThanOrEqual(viewBox);
    }
  });

  it('gives every unit extra ornaments at 2 and 3 stars', () => {
    for (const unit of UNITS.filter((u) => SPRITE_ART[u.visual.textureKey])) {
      const count = (star: 1 | 2 | 3) => (rigSheetSvg(unit.visual.textureKey, star, 128)?.svg.match(/data-star=/g) ?? []).length;
      expect([count(1), count(2), count(3)], unit.id).toEqual([0, 2, 4]);
    }
  });

  it('keeps one-star portraits plain', () => {
    const svg = decodeURIComponent(artDataUrl('unit_iron_vanguard', 64, 64) ?? '');
    expect(svg).not.toContain('data-star');
    expect(decodeURIComponent(artDataUrl('unit_iron_vanguard', 64, 64, 3) ?? '')).toContain('data-star="3"');
  });

  it('draws every part once, on a sheet with power-of-two sides', () => {
    for (const key of drawn) {
      const sheet = rigSheetSvg(key, 1, 128)!;
      expect(Math.log2(sheet.width) % 1).toBe(0);
      expect(Math.log2(sheet.height) % 1).toBe(0);
      expect(sheet.frames).toHaveLength(rigLayers(key).layers.length);
      expect(sheet.svg.match(/data-bone=/g)).toHaveLength(sheet.frames.length);
      const defs = SPRITE_ART[key]!.match(/<defs>/g)?.length ?? 0;
      expect(sheet.svg.match(/<defs>/g)?.length ?? 0).toBe(defs);
    }
  });

  it('treats a drawing without parts as one body', () => {
    expect(rigLayers('no_such_art').layers).toEqual([]);
    expect(rigLayers('fx_glow').layers).toEqual([]);
  });
});
