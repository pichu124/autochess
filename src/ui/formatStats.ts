import type { StatModifier } from '../core/types';
import { t } from '../data';

export function formatStatBadges(stats: StatModifier): string[] {
  return Object.entries(stats)
    .filter(([, value]) => value !== undefined && value !== 0)
    .map(([key, value]) => t(`panel.inventory.stat.${key}`, { val: value as number }).replace('+-', '-'));
}
