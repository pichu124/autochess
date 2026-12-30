import type { EnemyArchetype, FelledBy, Nemesis, NemesisConfig, SaveState, StageDefinition } from './types';

/** Ordinary foes only: a boss has a name already, and some blow themselves up. */
export function isNemesisFoe(archetype: EnemyArchetype | undefined): boolean {
  return archetype !== undefined && !archetype.bossConfig && archetype.behavior?.kind !== 'exploder' && !archetype.star;
}

/** Whoever strikes the last blow gets a name. One who has it already only grows by winning again. */
export function nemesisAfterLoss(known: Nemesis | null, by: FelledBy, rng: () => number, config: NemesisConfig): Nemesis {
  const { archetypeId, scar, isNemesis } = by;
  if (!known) return { archetypeId, nameId: Math.floor(rng() * config.names), level: 1, wins: 1, ...(scar && { scar }) };
  if (!isNemesis) return known;
  return { ...known, level: Math.min(config.maxLevel, known.level + 1), wins: known.wins + 1, ...(scar && { scar }) };
}

export function nemesisStat(level: number, { statBase, statPerLevel }: NemesisConfig): number {
  return statBase + statPerLevel * (level - 1);
}

export function nemesisGems(level: number, { gems, gemsPerLevel }: NemesisConfig): number {
  return gems + gemsPerLevel * (level - 1);
}

/** The camp where it waits: never the first one, nor one with something else going on. */
export function nemesisCamp(stage: StageDefinition, taken: ReadonlyArray<string | null | undefined>, rng: () => number, { fromStage }: NemesisConfig): string | null {
  if (stage.index < fromStage) return null;
  const camps = stage.camps.slice(1).filter(({ id }) => !taken.includes(id));
  return camps[Math.floor(rng() * camps.length)]?.id ?? null;
}

export function avenge(saveState: SaveState, config: NemesisConfig): { gems: number; saveState: SaveState } {
  const { nemesis, commander } = saveState;
  if (!nemesis) return { gems: 0, saveState };
  const gems = nemesisGems(nemesis.level, config);
  return { gems, saveState: { ...saveState, nemesis: null, avenged: saveState.avenged + 1, commander: { ...commander, gold: commander.gold + gems } } };
}
