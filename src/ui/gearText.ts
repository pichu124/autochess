import type { GearEffects, StatModifier } from '../core/types';
import { GEAR_CONFIG, GEAR_MAP, t } from '../data';

export const gearName = (id: string): string => t(`gear.${id}.name`);

/** One line per stat and effect of a fragment or finished piece. */
export function describeGear(id: string): { stats: string[]; effects: string[] } {
  const piece = GEAR_MAP[id];
  if (!piece) return { stats: [], effects: [] };
  const filled = <T extends object>(values: T) =>
    (Object.entries(values) as Array<[string, number]>).filter(([, value]) => value !== 0);
  return {
    stats: filled<StatModifier>(piece.modifiers).map(([key, val]) => t(`panel.inventory.stat.${key}`, { val })),
    effects: filled<Partial<GearEffects>>(piece.effects ?? {}).map(([key, v]) =>
      t(`gear.fx.${key}`, {
        v,
        sec: GEAR_CONFIG.openingHasteSec,
        every: GEAR_CONFIG.chainEvery,
        targets: GEAR_CONFIG.chainTargets,
      }),
    ),
  };
}
