import type { StarLevel, UltimateMastery, UnitDefinition, UnitEvolution, UnitUltimateConfig } from './types';

interface Point {
  x: number;
  y: number;
}

export function masteryOf({ ultimate }: UnitDefinition, star: StarLevel, way: UnitEvolution | null = null): UltimateMastery | null {
  const { mastery } = ultimate;
  if (star !== 3 || !mastery) return null;
  if (!way?.mastery) return mastery;
  return { ...mastery, ...way.mastery, change: { ...mastery.change, ...way.mastery.change } };
}

/** The ultimate as a unit of this star casts it. */
export function ultimateFor(definition: UnitDefinition, star: StarLevel, way: UnitEvolution | null = null): UnitUltimateConfig {
  const mastery = masteryOf(definition, star, way);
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
