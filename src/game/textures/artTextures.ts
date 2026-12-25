import type Phaser from 'phaser';
import type { StarLevel } from '../../core/types';
import { artDataUrl, rigSheetSvg, rigSheetUrl } from '../art';
import { ASSET_MANIFEST, type AssetManifestEntry } from './assetManifest';

/** Characters are drawn larger than shown, so they stay sharp on dense screens. */
const CHARACTER_PX = 128;
const BOSS_PX = 256;
const STARS: readonly StarLevel[] = [1, 2, 3];

const RIGGED = new Set<AssetManifestEntry['category']>(['commander', 'unit', 'enemy']);

/** Texture that holds a character's parts, one frame per part, named by index. */
export function rigTextureKey(key: string, star: StarLevel): string {
  return `rig_${key}_${star}`;
}

async function draw(
  scene: Phaser.Scene,
  textureKey: string,
  url: string,
  width: number,
  height: number,
): Promise<Phaser.Textures.CanvasTexture | null> {
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (scene.textures.exists(textureKey)) return null;
    const texture = scene.textures.createCanvas(textureKey, width, height);
    if (!texture) return null;
    texture.getContext().drawImage(image, 0, 0, width, height);
    texture.refresh();
    return texture;
  } catch (error) {
    console.warn(`Art for ${textureKey} could not be drawn`, error);
    return null;
  }
}

async function drawRig(scene: Phaser.Scene, entry: AssetManifestEntry, star: StarLevel): Promise<void> {
  const cell = entry.key.startsWith('enemy_boss_') ? BOSS_PX : CHARACTER_PX;
  const sheet = rigSheetSvg(entry.key, star, cell);
  if (!sheet) return;
  const texture = await draw(scene, rigTextureKey(entry.key, star), rigSheetUrl(sheet), sheet.width, sheet.height);
  sheet.frames.forEach(({ x, y }, i) => texture?.add(i, 0, x, y, cell, cell));
}

/** Turns the SVG drawings into textures. Any that fail are left to the procedural generator. */
export async function createArtTextures(scene: Phaser.Scene): Promise<void> {
  const jobs: Array<Promise<unknown>> = [];
  for (const entry of ASSET_MANIFEST) {
    if (scene.textures.exists(entry.key)) continue;
    if (RIGGED.has(entry.category)) {
      for (const star of entry.category === 'unit' ? STARS : STARS.slice(0, 1)) jobs.push(drawRig(scene, entry, star));
      continue;
    }
    const url = artDataUrl(entry.key, entry.width, entry.height);
    if (url) jobs.push(draw(scene, entry.key, url, entry.width, entry.height));
  }
  await Promise.all(jobs);
}
