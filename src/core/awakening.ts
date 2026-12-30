import type { AwakeningConfig, MergeEvent, StatModifier, UnitCost, UnitDefinition, UnitInstance } from './types';

type Definitions = Readonly<Record<string, UnitDefinition | undefined>>;

const FULL_STAR = 3;
/** One-star copies in a unit. */
const worth = ({ star }: UnitInstance) => 3 ** (star - 1);

export function awakeningOf(unit: UnitInstance, defs: Definitions, { copiesByCost, latePct }: AwakeningConfig): { fed: number; needed: number; isAwake: boolean } | null {
  const def = defs[unit.definitionId];
  if (unit.star !== FULL_STAR || !def) return null;
  const needed = Math.ceil((copiesByCost[`${def.cost}` as UnitCost] ?? Infinity) * (1 + ((unit.late ?? 0) * latePct) / 100));
  const fed = unit.fed ?? 0;
  return { fed, needed, isAwake: fed >= needed };
}

export const isAwake = (unit: UnitInstance, defs: Definitions, config: AwakeningConfig): boolean => awakeningOf(unit, defs, config)?.isAwake ?? false;

/** The one that takes in the next copy of this unit. Only one of a kind can wake up in a run. */
export function hungryOf(roster: readonly UnitInstance[], definitionId: string, defs: Definitions, config: AwakeningConfig): UnitInstance | null {
  const full = roster.filter((unit) => unit.definitionId === definitionId && unit.star === FULL_STAR);
  if (full.some((unit) => isAwake(unit, defs, config))) return null;
  return full.sort((a, b) => (b.fed ?? 0) - (a.fed ?? 0) || Number(b.deployed) - Number(a.deployed))[0] ?? null;
}

export function awakeModifiers(unit: UnitInstance, defs: Definitions, config: AwakeningConfig): StatModifier {
  return isAwake(unit, defs, config) ? config.modifiers : {};
}

/** Stars as they are written next to a unit. */
export function starMarks(unit: UnitInstance, defs: Definitions, config: AwakeningConfig): string {
  return '★'.repeat(unit.star) + (isAwake(unit, defs, config) ? '✦' : '');
}

/** Everyone still asleep has it harder for each hero who is awake. */
function withLateness(roster: readonly UnitInstance[], defs: Definitions, config: AwakeningConfig): UnitInstance[] {
  const awake = new Set(roster.filter((unit) => isAwake(unit, defs, config)).map(({ definitionId }) => definitionId));
  return roster.map((unit) => (unit.star !== FULL_STAR || awake.has(unit.definitionId) || (unit.late ?? 0) === awake.size ? unit : { ...unit, late: awake.size }));
}

/** Copies on the bench go into a unit of three stars, until it wakes up. */
export function feedCopies(
  roster: readonly UnitInstance[],
  defs: Definitions,
  config: AwakeningConfig,
): { roster: UnitInstance[]; merges: MergeEvent[]; reassignedEquipment: Array<{ fromUnitId: string; toUnitId: string }> } {
  let working = withLateness(roster, defs, config);
  const merges: MergeEvent[] = [];
  const spares = roster.filter(({ star, deployed }) => star < FULL_STAR && !deployed).sort((a, b) => a.star - b.star);
  for (const spare of spares) {
    const eater = hungryOf(working, spare.definitionId, defs, config);
    if (!eater) continue;
    const next = { ...eater, fed: (eater.fed ?? 0) + worth(spare) };
    working = working.filter(({ instanceId }) => instanceId !== spare.instanceId).map((unit) => (unit === eater ? next : unit));
    if (isAwake(next, defs, config)) working = withLateness(working, defs, config);
    merges.push({
      definitionId: spare.definitionId,
      fromStar: FULL_STAR,
      toStar: FULL_STAR,
      consumedInstanceIds: [eater.instanceId, spare.instanceId],
      resultInstanceId: eater.instanceId,
      awakening: awakeningOf(next, defs, config)!,
    });
  }
  return {
    roster: working,
    merges,
    reassignedEquipment: merges.map(({ consumedInstanceIds, resultInstanceId }) => ({ fromUnitId: consumedInstanceIds[1]!, toUnitId: resultInstanceId })),
  };
}
