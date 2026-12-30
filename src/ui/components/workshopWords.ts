import type { WorkshopMap } from '../../core/types';
import { ENEMY_MAP, STAGE_MAP, WORKSHOP_CONFIG as config, t } from '../../data';

/** Maps have no title of their own: the place and the boss tell them apart. */
export const nameOfMap = ({ place, boss }: WorkshopMap): string => `${t(STAGE_MAP[config.places[place]!.id]!.nameKey)} · ${t(ENEMY_MAP[config.bosses[boss]!]!.nameKey)}`;

export function sumOfMap({ items, strength }: WorkshopMap): string {
  const count = (piece: string) => items.filter((item) => item.piece === piece).length;
  const [chests, shrines] = [count('chest'), count('shrine')];
  return t('workshop.sum', { camps: items.length - chests - shrines, chests, shrines, strength: t(`workshop.strength.${strength}`) });
}
