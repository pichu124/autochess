import { homeOf } from '../../core/village';
import type Phaser from 'phaser';
import { foesOf } from '../../core/pictures';
import { dye } from '../../core/outfits';
import type { BoneName, ClothColor, OutfitDefinition, StageDefinition, StarLevel } from '../../core/types';
import { ANSWER_CONFIG, REGIONS, REGION_MAP, regionArt, SCENERY_CONFIG,
  VILLAGE_CONFIG, SEASON_CONFIG, TERRAIN_CONFIG, VFX_CONFIG } from '../../data';
import { artDataUrl, rigLayers, rigSheetSvg, rigSheetUrl } from '../art';
import { BAKED_RIGS, bakedSheetUrl, bakedUrl } from '../art/baked';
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

/** How the parts on a sheet fit together. */
interface RigShape {
  viewBox: number;
  layers: ReadonlyArray<{ bone: BoneName; pivotX: number; pivotY: number }>;
}

const SHAPE = 'rigShape';

/** The shape that belongs to a loaded sheet, or null when there is no such sheet. */
export function rigShape(scene: Phaser.Scene, sheet: string): RigShape | null {
  if (!scene.textures.exists(sheet)) return null;
  return (scene.textures.get(sheet).customData as Record<string, RigShape | undefined>)[SHAPE] ?? null;
}

async function draw(
  scene: Phaser.Scene,
  textureKey: string,
  url: string,
  width?: number,
  height?: number,
): Promise<Phaser.Textures.CanvasTexture | null> {
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (scene.textures.exists(textureKey)) return null;
    const texture = scene.textures.createCanvas(textureKey, width ?? image.naturalWidth, height ?? image.naturalHeight);
    if (!texture) return null;
    texture.getContext().drawImage(image, 0, 0, texture.width, texture.height);
    texture.refresh();
    return texture;
  } catch (error) {
    console.warn(`Art for ${textureKey} could not be drawn`, error);
    return null;
  }
}

function cutFrames(texture: Phaser.Textures.Texture, cell: number, count: number): void {
  const columns = Math.round(texture.source[0]!.width / cell);
  for (let i = 0; i < count; i += 1) {
    texture.add(i, 0, (i % columns) * cell, Math.floor(i / columns) * cell, cell, cell);
  }
}

function cutSheet(texture: Phaser.Textures.Texture, cell: number, shape: RigShape): void {
  cutFrames(texture, cell, shape.layers.length);
  (texture.customData as Record<string, RigShape>)[SHAPE] = shape;
}

/** The sheet rendered from the 3D model. False when there is none, or it does not load. */
async function drawBakedRig(scene: Phaser.Scene, key: string, star: StarLevel): Promise<boolean> {
  const rig = BAKED_RIGS[key];
  const url = bakedSheetUrl(key, star);
  if (!rig || !url) return false;
  const texture = await draw(scene, rigTextureKey(key, star), url);
  if (texture) cutSheet(texture, rig.cell, rig);
  return texture !== null;
}

async function drawPicture(scene: Phaser.Scene, { key, width, height }: AssetManifestEntry): Promise<void> {
  const baked = bakedUrl(key);
  if (baked && (await draw(scene, key, baked))) return;
  const url = artDataUrl(key, width, height);
  if (url) await draw(scene, key, url, width, height);
}

async function drawRig(scene: Phaser.Scene, entry: AssetManifestEntry, star: StarLevel): Promise<void> {
  if (await drawBakedRig(scene, entry.key, star)) return;
  const cell = entry.key.startsWith('enemy_boss_') ? BOSS_PX : CHARACTER_PX;
  const sheet = rigSheetSvg(entry.key, star, cell);
  if (!sheet) return;
  const texture = await draw(scene, rigTextureKey(entry.key, star), rigSheetUrl(sheet), sheet.width, sheet.height);
  if (texture) cutSheet(texture, cell, rigLayers(entry.key));
}

/** Pictures of one game that are not needed yet, by texture key. */
interface Queue {
  waiting: Map<string, () => Promise<unknown>>;
  running: Map<string, Promise<unknown>>;
}

const queues = new WeakMap<Phaser.Textures.TextureManager, Queue>();
/** How many are fetched at once in the background. */
const AT_ONCE = 4;

/** Asks for a picture before its turn. Null when it is there already, or never will be. */
export function wantArt(scene: Phaser.Scene, key: string): Promise<unknown> | null {
  const queue = queues.get(scene.textures);
  const job = queue?.waiting.get(key);
  if (!queue || !job) return queue?.running.get(key) ?? null;
  queue.waiting.delete(key);
  const running = job().finally(() => queue.running.delete(key));
  queue.running.set(key, running);
  return running;
}

/** Plants, tiles and other things that a stage is made of. */
function groundsOf(stageId: string): string[] {
  const look = SCENERY_CONFIG[stageId] ?? SCENERY_CONFIG['stage_1'];
  return JSON.stringify(look).match(/(?<=")(prop|ground)_\w+(?=")/g) ?? [];
}

function stageArt(stage: StageDefinition): string[] {
  return [...groundsOf(stage.id), ...(stage.north ? groundsOf(stage.north.lookOf) : []), ...(REGION_MAP[stage.id] ? regionArt(REGION_MAP[stage.id]!) : []), ...foesOf(stage, ANSWER_CONFIG).map((id) => rigTextureKey(`enemy_${id}`, 1))];
}

/** Null when a stage can be shown at once, otherwise when it can. A boss met alone brings the look of its home. */
export function stageArtReady(scene: Phaser.Scene, stage: StageDefinition, bossId?: string): Promise<unknown> | null {
  const guest = bossId ? [...groundsOf(homeOf(bossId, VILLAGE_CONFIG)), rigTextureKey(`enemy_${bossId}`, 1)] : [];
  const missing = [...stageArt(stage), ...guest].flatMap((key) => wantArt(scene, key) ?? []);
  return missing.length > 0 ? Promise.all(missing) : null;
}

export function isArtWaiting(scene: Phaser.Scene, key: string): boolean {
  const queue = queues.get(scene.textures);
  return queue !== undefined && (queue.waiting.has(key) || queue.running.has(key));
}

/** Fetches what `createArtTextures` left for later. */
export async function createRestOfArt(scene: Phaser.Scene): Promise<void> {
  const queue = queues.get(scene.textures);
  if (!queue) return;
  let isGone = false;
  scene.game.events.once('destroy', () => (isGone = true));
  const work = async () => {
    for (let [next] = queue.waiting.keys(); next && !isGone; [next] = queue.waiting.keys()) await wantArt(scene, next);
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
}

/**
 * Turns the pictures and SVG drawings into textures. Any that fail are left to the procedural generator.
 * Characters and grounds that `stage` does not show are left for later.
 */
export async function createArtTextures(scene: Phaser.Scene, stage: StageDefinition): Promise<void> {
  const queue: Queue = { waiting: new Map(), running: new Map() };
  queues.set(scene.textures, queue);
  const always = JSON.stringify([SEASON_CONFIG, TERRAIN_CONFIG]);
  const elsewhere = new Set([...REGIONS.flatMap(regionArt), ...Object.keys(SCENERY_CONFIG).flatMap(groundsOf).filter((key) => !always.includes(`"${key}"`))]);
  const now = new Set(stageArt(stage));
  const jobs: Array<Promise<unknown>> = [];
  const add = (key: string, isLate: boolean, job: () => Promise<unknown>) => {
    if (isLate && !now.has(key)) queue.waiting.set(key, job);
    else jobs.push(job());
  };
  for (const entry of ASSET_MANIFEST) {
    if (scene.textures.exists(entry.key)) continue;
    if (RIGGED.has(entry.category)) {
      for (const star of entry.category === 'unit' ? STARS : STARS.slice(0, 1)) {
        add(rigTextureKey(entry.key, star), entry.category !== 'commander', () => drawRig(scene, entry, star));
      }
      continue;
    }
    add(entry.key, elsewhere.has(entry.key), () => drawPicture(scene, entry));
  }
  const tiles = Object.values(SCENERY_CONFIG).flatMap(({ ground }) => Object.values(ground.tiles ?? {}));
  const terrain = [...Object.values(TERRAIN_CONFIG.looks).map(({ tile }) => tile), 'ground_sea_bed', 'ground_water'];
  for (const key of new Set([...tiles, ...terrain, ...VFX_CONFIG.pictures])) {
    const url = bakedUrl(key);
    if (url && !scene.textures.exists(key)) add(key, elsewhere.has(key), () => draw(scene, key, url));
  }
  for (const [key, { cell, frames }] of Object.entries(VFX_CONFIG.sheets)) {
    const url = bakedUrl(key);
    if (url && !scene.textures.exists(key)) {
      jobs.push(draw(scene, key, url).then((texture) => texture && cutFrames(texture, cell, frames)));
    }
  }
  await Promise.all(jobs);
}

/** Between the name of a character and the name of its outfit. */
const OUTFIT_MARK = '#';

export function plainKey(key: string): string {
  return key.split(OUTFIT_MARK)[0]!;
}

/** Makes the parts of a character in another colour. Returns the key to draw with. */
export function dressCharacter(
  scene: Phaser.Scene,
  textureKey: string,
  cloth: ClothColor,
  outfit: Pick<OutfitDefinition, 'id' | 'dye'>,
  star: StarLevel = 1,
): string {
  const plain = rigTextureKey(textureKey, star);
  const shape = rigShape(scene, plain);
  if (!outfit.dye || !shape) return textureKey;
  const key = `${textureKey}${OUTFIT_MARK}${outfit.id}`;
  const sheet = rigTextureKey(key, star);
  if (scene.textures.exists(sheet)) return key;
  const source = scene.textures.get(plain).getSourceImage() as HTMLCanvasElement;
  const texture = scene.textures.createCanvas(sheet, source.width, source.height);
  if (!texture) return textureKey;
  const context = texture.getContext();
  context.drawImage(source, 0, 0);
  const picture = context.getImageData(0, 0, source.width, source.height);
  dye(picture.data, cloth, outfit.dye);
  context.putImageData(picture, 0, 0);
  texture.refresh();
  cutSheet(texture, scene.textures.get(plain).get(0).width, shape);
  return key;
}
