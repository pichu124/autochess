import { reclaimLostGear } from './gear';
import { autoDeployUpToLimit, sellUnit } from './shop';
import type { RunState, ShopConfig, UnitDefinition } from './types';

/**
 * The run as it will be once this unit is sold; null when it has to stay.
 * The run that was given stays as it is, so taking the sale back is keeping that one.
 */
export function afterSale(
  run: RunState,
  unitId: string,
  defs: Readonly<Record<string, UnitDefinition>>,
  config: ShopConfig,
): { run: RunState; refund: number } | null {
  if (run.roster.length <= 1) return null;
  const sale = sellUnit(run.roster, unitId, defs, config);
  if (!sale.ok) return null;
  const roster = autoDeployUpToLimit(sale.roster, run.maxSquadSlots);
  return {
    run: { ...run, gold: run.gold + sale.refundGold, roster, gearBag: reclaimLostGear(run.roster, roster, run.gearBag) },
    refund: sale.refundGold,
  };
}
