import type { ElementMarks, MarkElement, Reaction, ReactionConfig, SaveState } from './types';

/** One element lands on a foe: it either leaves its mark or reacts with one that is already there. */
export function touchElement(
  marks: ElementMarks | undefined,
  element: MarkElement,
  atSec: number,
  isWet: boolean,
  { reactions, markSec, againSec }: ReactionConfig,
): { marks: ElementMarks; reaction: Reaction | null } {
  const until = { ...marks?.until };
  const last = { ...marks?.last };
  const isThere = (other: MarkElement) => (other === 'water' && isWet) || (until[other] ?? -1) >= atSec;
  const reaction = reactions.find(
    ({ id, of: [a, b] }) => ((a === element && isThere(b)) || (b === element && isThere(a))) && atSec - (last[id] ?? -Infinity) >= againSec,
  );
  if (!reaction) return { marks: { until: { ...until, [element]: atSec + markSec }, last }, reaction: null };
  for (const used of reaction.of) delete until[used];
  return { marks: { until, last: { ...last, [reaction.id]: atSec } }, reaction };
}

/** Notes a reaction and pays for finding it; null when there is nothing new. */
export function discoverReaction(saveState: SaveState, id: string, { reactions, foundGold }: ReactionConfig): SaveState | null {
  if (saveState.reactionsFound.includes(id) || !reactions.some((reaction) => reaction.id === id)) return null;
  return {
    ...saveState,
    reactionsFound: [...saveState.reactionsFound, id],
    commander: { ...saveState.commander, gold: saveState.commander.gold + foundGold },
  };
}
