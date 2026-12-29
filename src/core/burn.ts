/** Flames on an enemy. `by` is whoever lit them. */
export interface Burn<T> {
  by: T;
  perSec: number;
  leftSec: number;
  sinceTickSec: number;
}

/** Fires do not pile up: the hotter one stays, and burns anew. */
export function catchFire<T>(burn: Burn<T> | null, totalDamage: number, by: T, sec: number): Burn<T> {
  const perSec = totalDamage / sec;
  if (burn && burn.perSec > perSec) return { ...burn, leftSec: sec };
  return { by, perSec, leftSec: sec, sinceTickSec: burn?.sinceTickSec ?? 0 };
}

/** Lets a fire burn on for a moment. Damage comes in beats, the rest once it goes out. */
export function tickBurn<T>(burn: Burn<T>, dtSec: number, tickSec: number): { burn: Burn<T> | null; damage: number } {
  const burned = Math.min(dtSec, burn.leftSec);
  const leftSec = burn.leftSec - burned;
  const sinceTickSec = burn.sinceTickSec + burned;
  const isOut = leftSec <= 1e-6;
  if (!isOut && sinceTickSec < tickSec) return { burn: { ...burn, leftSec, sinceTickSec }, damage: 0 };
  return { burn: isOut ? null : { ...burn, leftSec, sinceTickSec: 0 }, damage: burn.perSec * sinceTickSec };
}
