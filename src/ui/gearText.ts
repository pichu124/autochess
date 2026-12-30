import type { GearEffects, StatModifier, UnitEvolution } from '../core/types';
import { GEAR_CONFIG, GEAR_MAP, t } from '../data';

export const gearName = (id: string): string => t(`gear.${id}.name`);

/** One line per stat and effect of a fragment or finished piece. */
export function describeGear(id: string): { stats: string[]; effects: string[] } {
  const piece = GEAR_MAP[id];
  if (!piece) return { stats: [], effects: [] };
  return describeNumbers(piece);
}

export const wayName = (unitId: string, wayId: string): string => t(`evolution.${unitId}.${wayId}.name`);

/** One line per thing that a way changes. */
export function describeWay(unitId: string, way: UnitEvolution): string[] {
  const { stats, effects } = describeNumbers(way);
  return [...(way.mastery ? [t(`evolution.${unitId}.${way.id}.ult`)] : []), ...stats, ...effects];
}

function describeNumbers(piece: Pick<UnitEvolution, 'modifiers' | 'effects'>): { stats: string[]; effects: string[] } {
  const filled = <T extends object>(values: T) =>
    (Object.entries(values) as Array<[string, number]>).filter(([, value]) => value !== 0);
  return {
    stats: filled<StatModifier>(piece.modifiers).map(([key, val]) => t(`panel.inventory.stat.${key}`, { val })),
    effects: describeEffects(piece.effects ?? {}),
  };
}

export function describeEffects(effects: Partial<GearEffects>): string[] {
  return Object.entries(effects).flatMap(([key, v]) =>
    v
      ? t(`gear.fx.${key}`, {
          v,
          sec: GEAR_CONFIG.openingHasteSec,
          every: GEAR_CONFIG.chainEvery,
          targets: GEAR_CONFIG.chainTargets,
        })
      : [],
  );
}
