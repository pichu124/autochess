import type { StarLevel, UltimateMastery, UnitDefinition, UnitUltimateConfig } from './types';

interface Point {
  x: number;
  y: number;
}

export function masteryOf({ ultimate }: UnitDefinition, star: StarLevel): UltimateMastery | null {
  return star === 3 ? (ultimate.mastery ?? null) : null;
}

/** The ultimate as a unit of this star casts it. */
export function ultimateFor(definition: UnitDefinition, star: StarLevel): UnitUltimateConfig {
  const mastery = masteryOf(definition, star);
  if (!mastery) return definition.ultimate;
  const { nameKey, descriptionKey, change } = mastery;
  return { ...definition.ultimate, ...change, nameKey, descriptionKey };
}

/** Moves a share of the way to the centre, but no closer than `gap`. */
export function pullToward(from: Point, center: Point, share: number, gap: number): Point {
  const far = Math.hypot(center.x - from.x, center.y - from.y);
  if (far <= gap) return from;
  const step = Math.min(far * share, far - gap) / far;
  return { x: from.x + (center.x - from.x) * step, y: from.y + (center.y - from.y) * step };
}
