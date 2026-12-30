import type { Mood, Situation, TemperConfig, TemperWhen, UnitInstance } from './types';

/** Everybody who has no temper yet gets one; the same list comes back when nobody was missing one. */
export function giveTempers(roster: readonly UnitInstance[], { tempers }: TemperConfig, rng: () => number): readonly UnitInstance[] {
  if (roster.every(({ temper }) => temper)) return roster;
  return roster.map((unit) => (unit.temper ? unit : { ...unit, temper: tempers[Math.floor(rng() * tempers.length)]!.id }));
}

function isMoment(when: TemperWhen, { hpPct, foesNear, alliesNear, isBest, sec }: Situation): boolean {
  if (when.hpBelowPct !== undefined && hpPct >= when.hpBelowPct) return false;
  if (when.foesNear !== undefined && foesNear < when.foesNear) return false;
  if (when.isBest !== undefined && isBest !== when.isBest) return false;
  if (when.untilSec !== undefined && sec >= when.untilSec) return false;
  if (when.hasCompany !== undefined && alliesNear > 0 !== when.hasCompany) return false;
  return true;
}

/** What a hero's temper does right now; null while its moment has not come. */
export function moodOf(temperId: string | undefined, situation: Situation, { tempers }: TemperConfig): Mood | null {
  const temper = tempers.find(({ id }) => id === temperId);
  return temper && isMoment(temper.when, situation) ? temper.mood : null;
}
