import type { CommanderDefinition, SaveState } from './types';

/** The Commander with this id; the first one when it is unknown. */
export function commanderOf(id: string | undefined, commanders: readonly CommanderDefinition[]): CommanderDefinition {
  return commanders.find((commander) => commander.id === id) ?? commanders[0]!;
}

export function isCommanderUnlocked({ unlockStage }: CommanderDefinition, highestStageCleared: number): boolean {
  return highestStageCleared >= unlockStage;
}

/** Picks who leads the next run. */
export function chooseCommander(save: SaveState, id: string, commanders: readonly CommanderDefinition[]): SaveState {
  const wanted = commanders.find((commander) => commander.id === id);
  if (!wanted || !isCommanderUnlocked(wanted, save.highestStageCleared)) return save;
  return { ...save, commanderId: id };
}
