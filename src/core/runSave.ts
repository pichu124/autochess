import { getDefaultBrowserStorage } from './saveManager';
import type { RunContent, RunSnapshot, RunState, StorageLike } from './types';

const RUN_STORAGE_KEY = 'autochess_explorer_run_v1';
/** The valley waits here while other runs are played. */
export const REGION_STORAGE_KEY = 'autochess_explorer_region_v1';
/** Every region waits in a slot of its own; the first one keeps the slot it always had. */
export const regionSlot = (regionId: string): string => (regionId === 'region_1' ? REGION_STORAGE_KEY : `${REGION_STORAGE_KEY}_${regionId}`);

/** Whether this version still has everything the squad consists of. */
export function isSquadKnown({ roster, relics, gearBag }: Pick<RunState, 'roster' | 'relics' | 'gearBag'>, content: RunContent): boolean {
  return (
    roster.length > 0 &&
    roster.every((unit) => content.units.has(unit?.definitionId)) &&
    relics.every((id) => content.relics.has(id)) &&
    gearBag.every((id) => content.gear.has(id))
  );
}

/** Null when the text is damaged or refers to content this version no longer has. */
export function parseRunSnapshot(text: string, content: RunContent): RunSnapshot | null {
  try {
    const raw = JSON.parse(text) as RunSnapshot;
    const { runState, commander } = raw;
    const camps = content.stages[runState.stageId];
    const isKnown =
      raw.version === 1 &&
      camps !== undefined &&
      Number.isFinite(raw.seed) &&
      [commander.x, commander.y, commander.hpPct].every(Number.isFinite) &&
      Array.isArray(raw.loot) &&
      isSquadKnown(runState, content) &&
      (runState.workshop !== undefined || runState.clearedCampIds.every((id) => camps.includes(id))) &&
      !runState.bossDefeated;
    if (!isKnown) return null;
    const { tower } = runState;
    return tower ? { ...raw, runState: { ...runState, tower: { ...tower, fighting: false } } } : raw;
  } catch {
    return null;
  }
}

/** A run nobody has played yet is not worth asking about. */
export function hasRunProgress({ runState }: RunSnapshot): boolean {
  return (
    runState.runLevel > 1 ||
    runState.runExp > 0 ||
    runState.clearedCampIds.length > 0 ||
    runState.openedChestIds.length > 0 ||
    runState.resolvedEventIds.length > 0 ||
    (runState.tower?.floor ?? 1) > 1
  );
}

export class RunStorage {
  constructor(
    private readonly storage: StorageLike | null = getDefaultBrowserStorage(),
    private readonly key = RUN_STORAGE_KEY,
  ) {}

  load(content: RunContent): RunSnapshot | null {
    try {
      const text = this.storage?.getItem(this.key);
      return text ? parseRunSnapshot(text, content) : null;
    } catch {
      return null;
    }
  }

  save(snapshot: RunSnapshot | null): void {
    try {
      if (snapshot) this.storage?.setItem(this.key, JSON.stringify(snapshot));
      else this.storage?.removeItem(this.key);
    } catch {
      // A full or blocked storage only costs the resume.
    }
  }
}
