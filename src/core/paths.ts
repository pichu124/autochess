import type { CommanderPath, PathConfig, PathStep, SaveState } from './types';

/** The way a Commander walks; the first one until another is chosen. */
export function pathOf({ paths }: Pick<SaveState, 'paths'>, commanderId: string, config: PathConfig): CommanderPath | null {
  const own = config.commanders[commanderId];
  return own?.find(({ id }) => id === paths[commanderId]) ?? own?.[0] ?? null;
}

/** How many steps are open for a Commander. They count for both ways. */
export function stepsOpen({ pathPoints }: Pick<SaveState, 'pathPoints'>, commanderId: string, { points }: PathConfig): number {
  return points.filter((need) => (pathPoints[commanderId] ?? 0) >= need).length;
}

export function openSteps(save: Pick<SaveState, 'paths' | 'pathPoints'>, commanderId: string, config: PathConfig): PathStep[] {
  return (pathOf(save, commanderId, config)?.steps ?? []).slice(0, stepsOpen(save, commanderId, config));
}

/** `opened` is the number of the step this reached, if any. */
export function addPathPoints(saveState: SaveState, commanderId: string, points: number, config: PathConfig): { saveState: SaveState; opened: number | null } {
  if (!config.commanders[commanderId]) return { saveState, opened: null };
  const next = { ...saveState, pathPoints: { ...saveState.pathPoints, [commanderId]: (saveState.pathPoints[commanderId] ?? 0) + points } };
  const open = stepsOpen(next, commanderId, config);
  return { saveState: next, opened: open > stepsOpen(saveState, commanderId, config) ? open : null };
}

export function choosePath(saveState: SaveState, commanderId: string, pathId: string, config: PathConfig): SaveState {
  if (!config.commanders[commanderId]?.some(({ id }) => id === pathId)) return saveState;
  return { ...saveState, paths: { ...saveState.paths, [commanderId]: pathId } };
}
