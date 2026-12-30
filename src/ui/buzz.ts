import { nextBuzz, type Buzz } from '../core/buzz';
import type { BuzzKind } from '../core/types';
import { FEEL_CONFIG } from '../data';
import { EventBus } from '../game/EventBus';
import { useGameStore } from './store/useGameStore';

/** Lets the phone buzz with what happens. Devices that cannot simply stay still. */
export function bindBuzz(now: () => number = () => performance.now()): () => void {
  let playing: Buzz | null = null;
  const buzz = (kind: BuzzKind) => {
    if (!useGameStore.getState().saveState.settings.buzz) return;
    const next = nextBuzz(playing, kind, now(), FEEL_CONFIG.buzz);
    if (!next) return;
    playing = next;
    navigator.vibrate?.(next.pattern);
  };
  const offs = [
    EventBus.on('fx:shake', ({ strength }) => {
      if (strength !== 'light') buzz(strength);
    }),
    EventBus.on('moment:seen', ({ kind }) => {
      if (kind === 'parry' || kind === 'part') buzz(kind);
      else if (kind === 'villain') buzz('boss');
    }),
    EventBus.on('duo:cast', () => buzz('duo')),
    EventBus.on('combat:ended', ({ victory, isBoss }) => {
      if (victory && isBoss) buzz('boss');
    }),
    EventBus.on('shop:merged', ({ event }) => buzz(event.toStar === 3 ? 'star' : 'merge')),
  ];
  return () => offs.forEach((off) => off());
}
