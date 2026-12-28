/** Cuts a long simulation step into equal ones no longer than `maxSec`, so fast fights play out like slow ones. */
export function splitStep(dtSec: number, maxSec: number): { steps: number; stepSec: number } {
  const steps = Math.max(1, Math.ceil(dtSec / maxSec - 1e-9));
  return { steps, stepSec: dtSec / steps };
}
