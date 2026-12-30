import { starMarks } from '../core/awakening';
import type { UnitInstance } from '../core/types';
import { SHOP_CONFIG, UNIT_MAP } from '../data';

export const marksOf = (unit: UnitInstance): string => starMarks(unit, UNIT_MAP, SHOP_CONFIG.awakening);
