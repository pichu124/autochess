import type Phaser from 'phaser';
import { artDataUrl } from '../art';
import { ASSET_MANIFEST, type AssetManifestEntry } from './assetManifest';

/** Characters are drawn larger than shown, so bosses and 3-star units stay sharp. */
const CHARACTER_PX = 128;
const BOSS_PX = 256;

function texturePx(entry: AssetManifestEntry): [number, number] {
  if (entry.category === 'effect') return [entry.width, entry.height];
  const px = entry.key.startsWith('enemy_boss_') ? BOSS_PX : CHARACTER_PX;
  return [px, px];
}

/** Turns the SVG drawings into textures. Any that fail are left to the procedural generator. */
export async function createArtTextures(scene: Phaser.Scene): Promise<void> {
  await Promise.all(
    ASSET_MANIFEST.map(async (entry) => {
      if (scene.textures.exists(entry.key)) return;
      const [width, height] = texturePx(entry);
      const url = artDataUrl(entry.key, width, height);
      if (!url) return;
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        const texture = scene.textures.createCanvas(entry.key, width, height);
        if (!texture) return;
        texture.getContext().drawImage(image, 0, 0, width, height);
        texture.refresh();
      } catch (error) {
        console.warn(`Art for ${entry.key} could not be drawn`, error);
      }
    }),
  );
}
