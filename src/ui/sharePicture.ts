import { commanderOf } from '../core/commanders';
import { outfitOf } from '../core/outfits';
import type { Feat, ShareCard } from '../core/shareCard';
import type { SaveState, StarLevel } from '../core/types';
import { COMMANDERS, OUTFITS, RELIC_MAP, SHARE_LINK, STAGE_MAP, UNIT_MAP, t } from '../data';
import { artDataUrl } from '../game/art';
import { bakedPortraitUrl, bakedUrl } from '../game/art/baked';
import { dyedPortrait } from './dye';

const WIDTH = 1080;
const HEIGHT = 1350;
const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
const TILE = 176;
const TILE_GAP = 18;
const PER_ROW = 5;
const MAX_RELICS = 9;
const FRAME: Record<StarLevel, string> = { 1: '#64748b', 2: '#38bdf8', 3: '#fbbf24' };

export async function load(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

export const art = async (key: string, star: StarLevel = 1): Promise<HTMLImageElement | null> =>
  (await load(bakedPortraitUrl(key, star) ?? bakedUrl(key))) ?? load(artDataUrl(key, 256, 256, star));

/** Headline and what it is about. */
export function featText(feat: Feat): { title: string; text: string } {
  const stage = 'stageId' in feat ? t(STAGE_MAP[feat.stageId]?.nameKey ?? '') : '';
  switch (feat.kind) {
    case 'tower':
      return {
        title: t(feat.isRecord ? 'share.tower.record' : 'share.tower.title'),
        text: t('share.tower.text', { floor: feat.floor }),
      };
    case 'challenge':
      return {
        title: t(feat.isRecord ? 'share.challenge.record' : 'share.challenge.title'),
        text: t('share.challenge.text', { score: feat.score }),
      };
    case 'victory':
      return { title: t('share.victory.title'), text: feat.tier > 0 ? t('share.victory.tier', { stage, tier: feat.tier }) : stage };
    case 'defeat':
      return { title: t('share.defeat.title'), text: t('share.defeat.text', { stage, cleared: feat.cleared, total: feat.total }) };
  }
}

/** Draws a run as a picture to send to friends. */
export async function drawSharePicture(card: ShareCard, save: SaveState): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const commander = commanderOf(card.commanderId, COMMANDERS);
  const outfit = outfitOf(save, commander.id, OUTFITS);
  const relics = card.relics.slice(0, MAX_RELICS).flatMap((id) => RELIC_MAP[id] ?? []);
  const units = card.units.flatMap(({ id, star }) => (UNIT_MAP[id] ? [{ unit: UNIT_MAP[id]!, star }] : []));
  const [hero, unitArt, relicArt] = await Promise.all([
    dyedPortrait(commander, outfit).then(async (url) => (await load(url)) ?? art(commander.textureKey)),
    Promise.all(units.map(({ unit, star }) => art(unit.visual.textureKey, star))),
    Promise.all(relics.map((relic) => art(relic.iconKey))),
  ]);

  const write = (text: string, y: number, size: number, color: string, weight = 700, x = WIDTH / 2, room = WIDTH - 120) => {
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let px = size;
    do {
      ctx.font = `${weight} ${px}px ${FONT}`;
      px -= 2;
    } while (ctx.measureText(text).width > room && px > 14);
    ctx.fillText(text, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, stroke?: string, line = 4) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (!stroke) return;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = line;
    ctx.stroke();
  };

  const lost = card.feat.kind === 'defeat';
  const tone = lost ? '#94a3b8' : '#fbbf24';
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#26356b');
  sky.addColorStop(0.55, '#141c3a');
  sky.addColorStop(1, '#0a0f1f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Rays behind the Commander.
  const [cx, cy] = [WIDTH / 2, 475];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = tone;
  for (let i = 0; i < 16; i += 1) {
    ctx.rotate(Math.PI / 8);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-70, -900);
    ctx.lineTo(70, -900);
    ctx.fill();
  }
  ctx.restore();
  const halo = ctx.createRadialGradient(cx, cy, 20, cx, cy, 330);
  halo.addColorStop(0, `${tone}aa`);
  halo.addColorStop(1, `${tone}00`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 100, WIDTH, 760);

  write(t('app.title'), 68, 34, '#c7d2fe');
  const { title, text } = featText(card.feat);
  write(title, 144, 76, lost ? '#e2e8f0' : '#fde68a', 900);
  write(text, 218, 44, '#ffffff', 800);
  if (hero) ctx.drawImage(hero, cx - 205, cy - 215, 410, 410);
  write(t('share.leader', { name: t(commander.nameKey), level: card.level }), 712, 36, '#e0e7ff');

  const rows = Math.max(1, Math.ceil(units.length / PER_ROW));
  const size = rows > 2 ? 118 : rows === 2 ? 150 : TILE;
  units.forEach(({ star }, i) => {
    const row = Math.floor(i / PER_ROW);
    const inRow = Math.min(PER_ROW, units.length - row * PER_ROW);
    const x = cx - (inRow * (size + TILE_GAP) - TILE_GAP) / 2 + (i % PER_ROW) * (size + TILE_GAP);
    const y = 764 + row * (size + TILE_GAP);
    box(x, y, size, size, 24, '#0f1730', FRAME[star], 6);
    const image = unitArt[i];
    if (image) ctx.drawImage(image, x + 8, y + 2, size - 16, size - 16);
    write('★'.repeat(star), y + size - 16, size * 0.16, FRAME[star], 900, x + size / 2);
  });

  if (relics.length > 0) {
    const icon = 72;
    const left = cx - (relics.length * (icon + 14) - 14) / 2;
    relicArt.forEach((image, i) => {
      if (image) ctx.drawImage(image, left + i * (icon + 14), 1128, icon, icon);
    });
  }

  box(60, 1222, WIDTH - 120, 88, 26, '#0b1226', '#334155', 3);
  const climbed = card.towerBest > 0;
  if (climbed) write(t('share.best', { floor: card.towerBest }), 1266, 34, '#c4b5fd', 800, 300, 420);
  write(SHARE_LINK, 1266, 30, '#93c5fd', 700, climbed ? 760 : cx, 480);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
