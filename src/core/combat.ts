import type { ActiveSkillDefinition } from './types';

export const COMBAT_GRID_COLS = 4;
export const COMBAT_GRID_ROWS = 3;
export const DEFAULT_CELL_W = 68;
export const DEFAULT_CELL_H = 54;

export function computeMitigatedDamage(
  rawDamage: number,
  targetDef: number,
  damageReductionPct = 0,
): number {
  const safeRaw = Math.max(0, rawDamage);
  const armorFactor = 100 / (100 + Math.max(0, targetDef));
  const drFactor = 1 - Math.min(75, Math.max(0, damageReductionPct)) / 100;
  return Math.max(1, Math.round(safeRaw * armorFactor * drFactor));
}

export interface AttackDamageParams {
  atk: number;
  critChancePct: number;
  critDamagePct: number;
  targetDef: number;
  damageReductionPct?: number;
}

export interface AttackDamageResult {
  damage: number;
  isCrit: boolean;
}

export function computeAttackDamage(
  params: AttackDamageParams,
  rng: () => number = Math.random,
): AttackDamageResult {
  const critChance = Math.min(100, Math.max(0, params.critChancePct));
  const isCrit = rng() * 100 < critChance;
  const critMult = isCrit ? Math.max(100, params.critDamagePct) / 100 : 1;
  const rawDamage = Math.max(0, params.atk) * critMult;
  return {
    damage: computeMitigatedDamage(rawDamage, params.targetDef, params.damageReductionPct),
    isCrit,
  };
}

export function computeManaGainOnAttack(manaRegenPct = 0): number {
  return Math.max(0, 14 * (1 + manaRegenPct / 100));
}

export function computeManaGainOnHit(
  damageTaken: number,
  maxHp: number,
  manaRegenPct = 0,
): number {
  const ratio = maxHp > 0 ? Math.max(0, damageTaken) / maxHp : 0;
  const bonus = Math.min(14, Math.max(0, ratio * 22));
  return Math.max(0, (6 + bonus) * (1 + manaRegenPct / 100));
}

export function computeCommanderSkillValue(
  skill: ActiveSkillDefinition,
  skillLevel: number,
): number {
  const level = Math.max(1, skillLevel);
  return Math.round(skill.powerValue * (1 + (level - 1) * (skill.levelScalingPct / 100)));
}

export function clampArenaCenter(
  centerX: number,
  centerY: number,
  mapWidth: number,
  mapHeight: number,
  cellW = DEFAULT_CELL_W,
  cellH = DEFAULT_CELL_H,
): { x: number; y: number } {
  const halfWidth = (COMBAT_GRID_COLS * cellW) / 2 + 24;
  const halfHeight = COMBAT_GRID_ROWS * cellH + 36;
  const minX = Math.min(halfWidth, mapWidth / 2);
  const maxX = Math.max(mapWidth / 2, mapWidth - halfWidth);
  const minY = Math.min(halfHeight, mapHeight / 2);
  const maxY = Math.max(mapHeight / 2, mapHeight - halfHeight);

  return {
    x: Math.max(minX, Math.min(maxX, centerX)),
    y: Math.max(minY, Math.min(maxY, centerY)),
  };
}

const COLUMN_ORDER = [1, 2, 0, 3] as const;

/** Column for the nth fighter of a side, filling each row from the middle outwards. */
export function gridColumnFor(index: number): number {
  return COLUMN_ORDER[index % COLUMN_ORDER.length] ?? 1;
}

/**
 * Computes world coordinates for a 3x4 tactical Auto-Chess grid cell.
 * col: 0..3 left-to-right.
 * row: 0..2 where row 0 is the frontline closest to the center divider.
 */
export function computeGridSlotPosition(
  arenaCenterX: number,
  arenaCenterY: number,
  side: 'player' | 'enemy',
  col: number,
  row: number,
  cellW = DEFAULT_CELL_W,
  cellH = DEFAULT_CELL_H,
): { x: number; y: number } {
  const clampedCol = Math.max(0, Math.min(COMBAT_GRID_COLS - 1, Math.floor(col)));
  const clampedRow = Math.max(0, Math.min(COMBAT_GRID_ROWS - 1, Math.floor(row)));

  const x = arenaCenterX + (clampedCol - (COMBAT_GRID_COLS - 1) / 2) * cellW;
  const halfDividerGap = 12;
  const rowOffset = halfDividerGap + (clampedRow + 0.5) * cellH;
  const y = side === 'enemy' ? arenaCenterY - rowOffset : arenaCenterY + rowOffset;

  return { x, y };
}

/** How far a point is from the line between two others. */
export function segmentDistance(
  point: { x: number; y: number },
  from: { x: number; y: number },
  to: { x: number; y: number },
): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length2 = dx * dx + dy * dy;
  const t = length2 === 0 ? 0 : Math.min(1, Math.max(0, ((point.x - from.x) * dx + (point.y - from.y) * dy) / length2));
  return Math.hypot(point.x - from.x - dx * t, point.y - from.y - dy * t);
}
