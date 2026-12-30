import type { RunState, TutorialSignal } from './types';

/** Kept small, so a device that is never online does not collect without end. */
const MAX_KEYS = 40;

/** What this device has counted and not handed in yet. Nothing in here tells who plays. */
export interface StatNotes {
  counts: Record<string, number>;
  /** The run being played, once it has seen a fight. */
  open: { place: string; camps: number; isBoss: boolean } | null;
  /** Steps of the first run that were already counted. */
  steps: string[];
}

export type StatEvent =
  | { kind: 'ready'; place: string; camps: number }
  | { kind: 'fight'; place: string; camps: number; isBoss: boolean }
  | { kind: 'end'; place: string; camps: number; victory: boolean }
  | { kind: 'step'; step: TutorialSignal | 'skipped' };

export function startCounter(): StatNotes {
  return { counts: {}, open: null, steps: [] };
}

export function statPlace(run: Partial<RunState> & Pick<RunState, 'stageId'>): string {
  if (run.first) return 'first';
  const mode = (['challenge', 'journey', 'match', 'hunt', 'workshop', 'quick'] as const).find((id) => run[id]);
  return mode ?? run.stageId;
}

export function addCount(notes: StatNotes, key: string): StatNotes {
  const { counts } = notes;
  if (!(key in counts) && Object.keys(counts).length >= MAX_KEYS) return notes;
  return { ...notes, counts: { ...counts, [key]: (counts[key] ?? 0) + 1 } };
}

const spot = ({ camps, isBoss }: { camps: number; isBoss: boolean }) => (isBoss ? 'boss' : `camp_${camps + 1}`);

export function noteRun(notes: StatNotes, event: StatEvent): StatNotes {
  if (event.kind === 'step') {
    if (notes.steps.includes(event.step)) return notes;
    return addCount({ ...notes, steps: [...notes.steps, event.step] }, `step.first.${event.step}`);
  }
  const { place, camps } = event;
  const { open } = notes;
  if (event.kind === 'fight') {
    const next = { ...notes, open: { place, camps, isBoss: event.isBoss } };
    return open ? next : addCount(next, `start.${place}`);
  }
  if (!open) return notes;
  if (event.kind === 'end') {
    return addCount({ ...notes, open: null }, event.victory ? `win.${place}` : `loss.${place}.${spot({ ...open, camps })}`);
  }
  const goesOn = open.place === place && camps > 0 && camps >= open.camps;
  return goesOn ? notes : addCount({ ...notes, open: null }, `quit.${open.place}.${spot(open)}`);
}
