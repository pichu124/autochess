import Phaser from 'phaser';
import {
  ACTIVE_SKILLS,
  ENEMY_ARCHETYPES,
  ITEM_TEMPLATES,
  RARITY_LIST,
  UNITS,
} from '../../data';
import { isArtWaiting } from './artTextures';
import { ASSET_MANIFEST, type AssetManifestEntry } from './assetManifest';
import type { EnemyArchetype, ItemTemplate, UnitDefinition } from '../../core/types';

function createCtx(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
): { canvasTex: Phaser.Textures.CanvasTexture; ctx: CanvasRenderingContext2D } | null {
  if (scene.textures.exists(key)) return null;
  const canvasTex = scene.textures.createCanvas(key, width, height);
  if (!canvasTex) return null;
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, width, height);
  return { canvasTex, ctx };
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rotationRad = -Math.PI / 2,
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = rotationRad + (i * Math.PI * 2) / sides;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawCommander(scene: Phaser.Scene, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const cx = entry.width / 2;
  const cy = entry.height / 2;

  // Outer golden aura ring
  const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, 23);
  glow.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 23, 0, Math.PI * 2);
  ctx.fill();

  // Armored medallion base
  const body = ctx.createLinearGradient(cx - 14, cy - 16, cx + 14, cy + 16);
  body.addColorStop(0, '#fef08a');
  body.addColorStop(0.45, '#f59e0b');
  body.addColorStop(1, '#92400e');
  ctx.fillStyle = body;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner dark crest backing
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy + 1, 10.5, 0, Math.PI * 2);
  ctx.fill();

  // Crown / chevron crest
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(cx - 7, cy + 5);
  ctx.lineTo(cx - 7, cy - 2);
  ctx.lineTo(cx - 2.5, cy + 1.5);
  ctx.lineTo(cx, cy - 6);
  ctx.lineTo(cx + 2.5, cy + 1.5);
  ctx.lineTo(cx + 7, cy - 2);
  ctx.lineTo(cx + 7, cy + 5);
  ctx.closePath();
  ctx.fill();

  // Top directional pointer chevron
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 21);
  ctx.lineTo(cx - 4.5, cy - 15.5);
  ctx.lineTo(cx + 4.5, cy - 15.5);
  ctx.closePath();
  ctx.fill();

  canvasTex.refresh();
}

function drawUnit(scene: Phaser.Scene, unit: UnitDefinition, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const cx = entry.width / 2;
  const cy = entry.height / 2;
  const r = 16;

  // Base silhouette by visual.shape
  ctx.fillStyle = unit.visual.primaryColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;

  switch (unit.visual.shape) {
    case 'shield': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.lineTo(cx + r * 0.85, cy - r * 0.45);
      ctx.lineTo(cx + r * 0.72, cy + r * 0.35);
      ctx.lineTo(cx, cy + r);
      ctx.lineTo(cx - r * 0.72, cy + r * 0.35);
      ctx.lineTo(cx - r * 0.85, cy - r * 0.45);
      ctx.closePath();
      break;
    }
    case 'hex':
      drawPolygon(ctx, cx, cy, r, 6, -Math.PI / 6);
      break;
    case 'triangle':
      drawPolygon(ctx, cx, cy + 2, r * 1.05, 3, -Math.PI / 2);
      break;
    case 'diamond':
      drawPolygon(ctx, cx, cy, r * 1.05, 4, -Math.PI / 2);
      break;
    case 'circle':
    default:
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      break;
  }
  ctx.fill();
  ctx.stroke();

  // Subtle rim highlight
  ctx.strokeStyle = unit.visual.accentColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Inner class glyph
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, 6.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = unit.visual.accentColor;
  const primaryClass = unit.classes[0];
  if (primaryClass === 'do_don') {
    ctx.fillRect(cx - 2, cy - 5, 4, 10);
    ctx.fillRect(cx - 5, cy - 2, 10, 4);
  } else if (primaryClass === 'xa_thu') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx + 4.5, cy + 4);
    ctx.lineTo(cx - 4.5, cy + 4);
    ctx.closePath();
    ctx.fill();
  } else {
    drawPolygon(ctx, cx, cy, 4.8, 4, -Math.PI / 2);
    ctx.fill();
  }

  canvasTex.refresh();
}

function drawEnemy(scene: Phaser.Scene, enemy: EnemyArchetype, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const cx = entry.width / 2;
  const cy = entry.height / 2;
  const r = Math.min(entry.width, entry.height) / 2 - 2;

  ctx.lineWidth = enemy.role === 'boss' ? 3.5 : 2.5;
  ctx.strokeStyle = '#090d16';

  if (enemy.id === 'mist_slime') {
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, r * 0.88, Math.PI, 0, false);
    ctx.quadraticCurveTo(cx + r * 0.9, cy + r * 0.9, cx, cy + r * 0.82);
    ctx.quadraticCurveTo(cx - r * 0.9, cy + r * 0.9, cx - r * 0.88, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx - 4.5, cy + 1, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 4.5, cy + 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.id === 'forest_wolf') {
    ctx.fillStyle = enemy.color;
    ctx.beginPath();
    ctx.arc(cx, cy + 2, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ears
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 3);
    ctx.lineTo(cx - 11, cy - r * 0.95);
    ctx.lineTo(cx - 2, cy - 9);
    ctx.moveTo(cx + 9, cy - 3);
    ctx.lineTo(cx + 11, cy - r * 0.95);
    ctx.lineTo(cx + 2, cy - 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Fierce eyes
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx - 6, cy - 1, 4, 2.5);
    ctx.fillRect(cx + 2, cy - 1, 4, 2.5);
  } else if (enemy.id === 'void_wraith') {
    const grad = ctx.createRadialGradient(cx, cy - 2, 2, cx, cy, r);
    grad.addColorStop(0, '#f0abfc');
    grad.addColorStop(0.6, enemy.color);
    grad.addColorStop(1, '#3b0764');
    ctx.fillStyle = grad;
    drawPolygon(ctx, cx, cy, r * 0.92, 4, -Math.PI / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy - 1, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.id === 'stone_golem') {
    ctx.fillStyle = enemy.color;
    drawPolygon(ctx, cx, cy, r * 0.94, 8, Math.PI / 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#334155';
    drawPolygon(ctx, cx, cy, r * 0.56, 6, 0);
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cx - 7, cy - 3, 5, 3);
    ctx.fillRect(cx + 2, cy - 3, 5, 3);
  } else if (enemy.id === 'boss_mist_treant') {
    const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, r);
    grad.addColorStop(0, '#4ade80');
    grad.addColorStop(0.55, '#15803d');
    grad.addColorStop(1, '#052e16');
    ctx.fillStyle = grad;
    drawPolygon(ctx, cx, cy, r * 0.95, 7, -Math.PI / 2);
    ctx.fill();
    ctx.stroke();

    // Crown horns
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing core & eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#bef264';
    ctx.beginPath();
    ctx.arc(cx - 8, cy - 3, 4, 0, Math.PI * 2);
    ctx.arc(cx + 8, cy - 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 4, cy + 5, 8, 5);
  } else {
    // boss_ruin_warden or fallback boss/enemy
    const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, r);
    grad.addColorStop(0, '#fdba74');
    grad.addColorStop(0.6, enemy.color);
    grad.addColorStop(1, '#431407');
    ctx.fillStyle = grad;
    drawPolygon(ctx, cx, cy, r * 0.95, 6, -Math.PI / 6);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    drawPolygon(ctx, cx, cy, r * 0.62, 4, -Math.PI / 2);
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  canvasTex.refresh();
}

function drawChest(
  scene: Phaser.Scene,
  key: string,
  state: 'closed' | 'locked' | 'open',
  w: number,
  h: number,
): void {
  const res = createCtx(scene, key, w, h);
  if (!res) return;
  const { canvasTex, ctx } = res;

  if (state === 'open') {
    ctx.fillStyle = '#57534e';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2;
    ctx.fillRect(5, 16, w - 10, h - 20);
    ctx.strokeRect(5, 16, w - 10, h - 20);
    // Open lid tilted back
    ctx.fillStyle = '#44403c';
    ctx.fillRect(4, 7, w - 8, 10);
    ctx.strokeRect(4, 7, w - 8, 10);
    // Dark interior
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(8, 18, w - 16, 6);
  } else {
    const grad = ctx.createLinearGradient(0, 8, 0, h - 4);
    grad.addColorStop(0, state === 'locked' ? '#92400e' : '#f59e0b');
    grad.addColorStop(1, state === 'locked' ? '#451a03' : '#b45309');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.2;
    ctx.fillRect(4, 9, w - 8, h - 13);
    ctx.strokeRect(4, 9, w - 8, h - 13);

    // Metallic straps
    ctx.fillStyle = state === 'locked' ? '#94a3b8' : '#fde047';
    ctx.fillRect(9, 9, 4, h - 13);
    ctx.fillRect(w - 13, 9, 4, h - 13);
    ctx.fillRect(4, 17, w - 8, 3.5);

    // Center clasp / lock badge
    if (state === 'locked') {
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(w / 2, 16, 4.5, Math.PI, 0, false);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(w / 2 - 5, 16, 10, 9);
      ctx.strokeRect(w / 2 - 5, 16, 10, 9);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(w / 2 - 1, 19, 2, 3);
    } else {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(w / 2 - 3.5, 15.5, 7, 7);
      ctx.strokeRect(w / 2 - 3.5, 15.5, 7, 7);
    }
  }

  canvasTex.refresh();
}

function drawShrine(scene: Phaser.Scene, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const cx = entry.width / 2;
  const cy = entry.height / 2;

  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 21);
  glow.addColorStop(0, 'rgba(52, 211, 153, 0.7)');
  glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2.5;
  drawPolygon(ctx, cx, cy, 15, 6, -Math.PI / 2);
  ctx.fill();
  ctx.stroke();

  // Healing cross
  ctx.fillStyle = '#6ee7b7';
  ctx.fillRect(cx - 2.8, cy - 8, 5.6, 16);
  ctx.fillRect(cx - 8, cy - 2.8, 16, 5.6);

  canvasTex.refresh();
}

/** White standing stone with a rune, tinted per event by the scene. */
function drawWorldEvent(scene: Phaser.Scene, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const cx = entry.width / 2;

  const glow = ctx.createRadialGradient(cx, cx, 4, cx, cx, 21);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, entry.width, entry.height);

  ctx.fillStyle = '#475569';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 11, 38);
  ctx.lineTo(cx - 9, 14);
  ctx.lineTo(cx, 6);
  ctx.lineTo(cx + 9, 14);
  ctx.lineTo(cx + 11, 38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  drawPolygon(ctx, cx, 22, 6, 4, -Math.PI / 2);
  ctx.fill();
  ctx.fillRect(cx - 1.5, 30, 3, 5);

  canvasTex.refresh();
}

function drawSimpleProp(scene: Phaser.Scene, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const cx = entry.width / 2;
  const cy = entry.height / 2;

  if (entry.key === 'loot_gold') {
    const grad = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 8.5);
    grad.addColorStop(0, '#fef9c3');
    grad.addColorStop(0.7, '#f59e0b');
    grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (entry.key === 'loot_exp') {
    const grad = ctx.createLinearGradient(cx - 6, cy - 8, cx + 6, cy + 8);
    grad.addColorStop(0, '#e0f2fe');
    grad.addColorStop(0.5, '#38bdf8');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 1.5;
    drawPolygon(ctx, cx, cy, 7.8, 4, -Math.PI / 2);
    ctx.fill();
    ctx.stroke();
  } else if (entry.key === 'particle_dot') {
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, entry.width / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, entry.width / 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (entry.key === 'particle_ring') {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, entry.width / 2 - 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  canvasTex.refresh();
}

function drawBeam(scene: Phaser.Scene, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const w = entry.width;
  const h = entry.height;

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, entry.fallbackColor);
  grad.addColorStop(0.35, `${entry.fallbackColor}aa`);
  grad.addColorStop(1, `${entry.fallbackColor}00`);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(w * 0.15, h);
  ctx.lineTo(w * 0.85, h);
  ctx.lineTo(w * 0.65, 0);
  ctx.lineTo(w * 0.35, 0);
  ctx.closePath();
  ctx.fill();

  // Bright central core
  const core = ctx.createLinearGradient(0, h, 0, 0);
  core.addColorStop(0, 'rgba(255,255,255,0.85)');
  core.addColorStop(0.7, 'rgba(255,255,255,0)');
  ctx.fillStyle = core;
  ctx.fillRect(w * 0.42, 0, w * 0.16, h);

  canvasTex.refresh();
}

function drawItemIcon(scene: Phaser.Scene, tpl: ItemTemplate, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const cx = entry.width / 2;
  const cy = entry.height / 2;

  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = entry.fallbackColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = entry.fallbackColor;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  if (tpl.slot === 'weapon') {
    // Diagonal blade
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 7);
    ctx.lineTo(cx + 6, cy - 8);
    ctx.lineTo(cx + 8, cy - 6);
    ctx.lineTo(cx - 5, cy + 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tpl.slot === 'armor') {
    // Shield emblem
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 7, cy - 4);
    ctx.lineTo(cx + 5.5, cy + 4);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx - 5.5, cy + 4);
    ctx.lineTo(cx - 7, cy - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Ring / amulet
    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.strokeStyle = entry.fallbackColor;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  canvasTex.refresh();
}

function drawSkillIcon(scene: Phaser.Scene, entry: AssetManifestEntry): void {
  const res = createCtx(scene, entry.key, entry.width, entry.height);
  if (!res) return;
  const { canvasTex, ctx } = res;
  const cx = entry.width / 2;
  const cy = entry.height / 2;

  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = entry.fallbackColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = entry.fallbackColor;
  drawPolygon(ctx, cx, cy, 9, 4, -Math.PI / 2);
  ctx.fill();

  canvasTex.refresh();
}

export function generateProceduralTextures(scene: Phaser.Scene): void {
  const unitByKey = new Map(UNITS.map((u) => [u.visual.textureKey, u]));
  const enemyByKey = new Map(ENEMY_ARCHETYPES.map((e) => [`enemy_${e.id}`, e]));
  const itemByKey = new Map(ITEM_TEMPLATES.map((t) => [t.iconKey, t]));
  const beamKeys = new Set(RARITY_LIST.map((r) => `beam_${r}`));
  const skillKeys = new Set(ACTIVE_SKILLS.map((s) => s.iconKey));

  for (const entry of ASSET_MANIFEST) {
    if (scene.textures.exists(entry.key) || isArtWaiting(scene, entry.key)) continue;

    if (entry.category === 'commander') {
      drawCommander(scene, entry);
    } else if (entry.key === 'world_chest_closed') {
      drawChest(scene, entry.key, 'closed', entry.width, entry.height);
    } else if (entry.key === 'world_chest_locked') {
      drawChest(scene, entry.key, 'locked', entry.width, entry.height);
    } else if (entry.key === 'world_chest_open') {
      drawChest(scene, entry.key, 'open', entry.width, entry.height);
    } else if (entry.key === 'world_shrine') {
      drawShrine(scene, entry);
    } else if (entry.key.startsWith('event_')) {
      drawWorldEvent(scene, entry);
    } else if (unitByKey.has(entry.key)) {
      drawUnit(scene, unitByKey.get(entry.key)!, entry);
    } else if (enemyByKey.has(entry.key)) {
      drawEnemy(scene, enemyByKey.get(entry.key)!, entry);
    } else if (beamKeys.has(entry.key)) {
      drawBeam(scene, entry);
    } else if (itemByKey.has(entry.key)) {
      drawItemIcon(scene, itemByKey.get(entry.key)!, entry);
    } else if (skillKeys.has(entry.key)) {
      drawSkillIcon(scene, entry);
    } else {
      drawSimpleProp(scene, entry);
    }
  }
}
