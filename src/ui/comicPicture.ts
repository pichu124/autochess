import { commanderOf } from '../core/commanders';
import { outfitOf } from '../core/outfits';
import type { ComicPanel, SaveState } from '../core/types';
import { COMMANDERS, ENEMY_MAP, OUTFITS, RELIC_MAP, SCENERY_CONFIG, SHARE_LINK, STAGE_MAP, UNIT_MAP, t } from '../data';
import { dyedPortrait } from './dye';
import { art, load } from './sharePicture';

const WIDTH = 1080;
const HEIGHT = 1400;
const MARGIN = 36;
const GAP = 24;
const TOP = 128;
const PANEL_W = (WIDTH - 2 * MARGIN - GAP) / 2;
const PANEL_H = 566;
const CAPTION_H = 112;
const INK = '#0b1020';
const FONT = 'system-ui, "Segoe UI", Roboto, sans-serif';
/** Colours of the burst behind each picture. */
const MOOD: Record<ComicPanel['scene'], [string, string]> = {
  start: ['#7dd3fc', '#2563eb'],
  danger: ['#fca5a5', '#b91c1c'],
  turn: ['#fde68a', '#d97706'],
  end: ['#c4b5fd', '#6d28d9'],
};

type Place = readonly [x: number, y: number, size: number, flip?: boolean];

function linesOf(ctx: CanvasRenderingContext2D, text: string, room: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const longer = lines.length > 0 ? `${lines.at(-1)} ${word}` : word;
    if (lines.length > 0 && ctx.measureText(longer).width <= room) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

/** Writes text in the middle of a box, as large as fits. */
function writeIn(ctx: CanvasRenderingContext2D, text: string, [x, y, w, h]: readonly [number, number, number, number], most: number, color: string, weight = 800): void {
  let size = most;
  let lines: string[] = [];
  for (; size > 16; size -= 2) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    lines = linesOf(ctx, text, w);
    if (lines.length * size * 1.18 <= h && lines.every((line) => ctx.measureText(line).width <= w)) break;
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * size * 1.18));
}

function burst(ctx: CanvasRenderingContext2D, cx: number, cy: number, [light, dark]: [string, string]): void {
  const glow = ctx.createRadialGradient(cx, cy, 30, cx, cy, 460);
  glow.addColorStop(0, light);
  glow.addColorStop(1, dark);
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 600, cy - 600, 1200, 1200);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 18; i += 1) {
    const [a, b] = [(i / 18) * Math.PI * 2, ((i + 0.45) / 18) * Math.PI * 2];
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 900, cy + Math.sin(a) * 900);
    ctx.lineTo(cx + Math.cos(b) * 900, cy + Math.sin(b) * 900);
    ctx.fill();
  }
  // Dots like in cheap print.
  ctx.fillStyle = 'rgba(11,16,32,0.13)';
  for (let row = 0; row < 40; row += 1)
    for (let col = 0; col < 40; col += 1) {
      const [x, y] = [cx - 500 + col * 26 + (row % 2) * 13, cy - 500 + row * 26];
      ctx.beginPath();
      ctx.arc(x, y, Math.min(9, Math.hypot(x - cx, y - cy) / 55), 0, Math.PI * 2);
      ctx.fill();
    }
}

function bubble(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, h: number, tail: readonly [number, number]): void {
  const [cx, cy] = [x + w / 2, y + h / 2];
  const trace = () => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
  };
  const point = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 24, y + h - 12);
    ctx.lineTo(...tail);
    ctx.lineTo(cx + 28, y + h - 12);
  };
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 10;
  point();
  ctx.stroke();
  trace();
  ctx.stroke();
  trace();
  ctx.fill();
  point();
  ctx.fill();
  writeIn(ctx, text, [x + w * 0.12, y + h * 0.14, w * 0.76, h * 0.72], 38, INK, 900);
}

/** Who stands where. Heroes look to the right, foes to the left. */
function placesFor({ scene, heroes, foe }: ComicPanel): { commander: Place | null; heroes: Place[]; foe: Place | null } {
  if (scene === 'start') return { commander: [246, 300, 270], heroes: heroes.slice(0, 2).map((_, i) => [84 + i * 324, 352, 170, i === 1] as const), foe: null };
  if (scene === 'danger') return { commander: [125, 325, 230], heroes: [], foe: [355, 285, 310, true] };
  if (scene === 'end') return foe ? { commander: [130, 320, 240], heroes: [], foe: [355, 290, 300, true] } : { commander: [250, 300, 290], heroes: [], foe: null };
  if (heroes.length > 1) return { commander: null, heroes: [[140, 310, 260], [355, 310, 260, true]], foe: null };
  return { commander: null, heroes: heroes.length > 0 ? [[250, 300, 300]] : [], foe: foe ? [250, 300, 300, true] : null };
}

/** Draws the four pictures of a run on one sheet. */
export async function drawComic(panels: readonly ComicPanel[], stageId: string, commanderId: string, save: SaveState): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const commander = commanderOf(commanderId, COMMANDERS);
  const leader = (await load(await dyedPortrait(commander, outfitOf(save, commander.id, OUTFITS)))) ?? (await art(commander.textureKey));
  const scenery = SCENERY_CONFIG[stageId];
  const trees = scenery ? await Promise.all(scenery.props.slice(0, 2).map(({ key }) => art(key))) : [];

  ctx.fillStyle = '#f8f4e6';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  writeIn(ctx, t('comic.title', { stage: t(STAGE_MAP[stageId]?.nameKey ?? '') }), [MARGIN, 24, WIDTH - 2 * MARGIN, 84], 62, INK, 900);

  for (const [i, panel] of panels.entries()) {
    const [left, top] = [MARGIN + (i % 2) * (PANEL_W + GAP), TOP + Math.floor(i / 2) * (PANEL_H + GAP)];
    const places = placesFor(panel);
    const relic = panel.relicId ? RELIC_MAP[panel.relicId] : undefined;
    const cast = await Promise.all([
      ...places.heroes.map(async (place, at) => ({ place, image: await art(UNIT_MAP[panel.heroes[at]!]?.visual.textureKey ?? '', panel.scene === 'turn' ? 3 : 1) })),
      ...(places.commander ? [{ place: places.commander, image: leader }] : []),
      ...(places.foe && panel.foe ? [art(`enemy_${panel.foe}`).then((image) => ({ place: places.foe!, image }))] : []),
      ...(relic ? [art(relic.iconKey).then((image) => ({ place: [250, 310, 260] as Place, image }))] : []),
    ]);

    ctx.save();
    ctx.translate(left, top);
    ctx.beginPath();
    ctx.rect(0, 0, PANEL_W, PANEL_H);
    ctx.clip();
    burst(ctx, PANEL_W / 2, 300, MOOD[panel.scene]);
    ctx.fillStyle = scenery?.ground.base ?? '#17352a';
    ctx.beginPath();
    ctx.ellipse(PANEL_W / 2, PANEL_H, PANEL_W * 0.8, 205, 0, 0, Math.PI * 2);
    ctx.fill();
    trees.forEach((tree, at) => tree && ctx.drawImage(tree, at === 0 ? -50 : PANEL_W - 120, 215, 170, 170));
    for (const { place: [x, y, size, flip], image } of cast) {
      if (!image) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(x, y + size * 0.46, size * 0.34, size * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(x, y);
      if (flip) ctx.scale(-1, 1);
      // The beaten boss lies on its back.
      if (panel.textKey === 'comic.end.won' && panel.foe && flip) ctx.rotate(-1.35);
      ctx.drawImage(image, -size / 2, -size / 2, size, size);
      ctx.restore();
    }
    const speaker = cast.find(({ place }) => place === places.commander)?.place ?? cast[0]?.place ?? [250, 335, 300];
    bubble(ctx, t(`${panel.textKey}.say`), i % 2 === 0 ? 26 : PANEL_W - 356, 18, 330, 128, [speaker[0], Math.max(176, speaker[1] - speaker[2] * 0.42)]);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, PANEL_H - CAPTION_H, PANEL_W, CAPTION_H);
    ctx.fillStyle = INK;
    ctx.fillRect(0, PANEL_H - CAPTION_H - 6, PANEL_W, 6);
    const names = panel.heroes.slice(0, 2).map((id) => t(UNIT_MAP[id]?.nameKey ?? id)).join(panel.scene === 'turn' ? ' và ' : ', ');
    const words = { ...panel.vars, names, commander: t(commander.nameKey), foe: t(ENEMY_MAP[panel.foe ?? '']?.nameKey ?? ''), relic: relic ? t(relic.nameKey) : '' };
    writeIn(ctx, t(panel.textKey, words), [20, PANEL_H - CAPTION_H + 8, PANEL_W - 40, CAPTION_H - 16], 34, INK, 700);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 8;
    ctx.strokeRect(left, top, PANEL_W, PANEL_H);
  }
  writeIn(ctx, `${t('app.title')} · ${SHARE_LINK}`, [MARGIN, HEIGHT - 96, WIDTH - 2 * MARGIN, 72], 30, '#475569', 700);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
