import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { decodeArmy, encodeArmy } from '../../core/army';
import { afterPulse, cleanRoom, coopHp, halfOf, NO_MATE, newRoom, onSide, readCoopMessage, type CoopMate, type CoopMessage, type CoopPulse } from '../../core/coop';
import { huntArmies } from '../../core/hunt';
import type { ArmyUnit, CoopRun } from '../../core/types';
import { ARMY_LISTS, CLOUD_CONFIG, COMMANDERS, COOP_CONFIG, HUNT_CONFIG } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { openLocalLink, openOnlineLink, type CoopLink } from './coopLink';

export type CoopStart = CoopRun;

export interface CoopParts {
  open: (room: string, hear: (raw: unknown) => void) => CoopLink;
  me: () => { commander: string; army: ArmyUnit[]; stages: number };
  onStart: (run: CoopRun) => void;
}

export interface CoopState {
  status: 'idle' | 'waiting' | 'joining' | 'fighting' | 'left';
  room: string | null;
  /** The room name just typed has a mistake. */
  isWrong: boolean;
  run: CoopRun | null;
  mate: CoopMate;
  /** Gems of this win, null while there is none. */
  gems: number | null;
  host: (room?: string) => void;
  join: (text: string) => void;
  tell: (pulse: CoopPulse) => void;
  leave: () => void;
  /** The same two, in the same room. */
  again: () => void;
}

const LISTS = { armies: ARMY_LISTS, commanders: COMMANDERS.map(({ id }) => id), bosses: COOP_CONFIG.bosses };
const QUIET = { status: 'idle', room: null, isWrong: false, run: null, mate: NO_MATE, gems: null } as const;

/** How often the end of a fight is repeated. */
const LAST_WORDS = 20;

export function createCoopStore({ open, me, onStart }: CoopParts): UseBoundStore<StoreApi<CoopState>> {
  let link: CoopLink | null = null;
  let knocking: ReturnType<typeof setInterval> | undefined;
  let repeating: ReturnType<typeof setInterval> | undefined;

  return create<CoopState>((set, get) => {
    const hangUp = () => {
      clearInterval(knocking);
      clearInterval(repeating);
      link?.close();
      link = null;
    };

    const enter = (room: string, status: 'waiting' | 'joining') => {
      hangUp();
      const from = Math.random().toString(36).slice(2);
      const { commander, army, stages } = me();
      const mine = halfOf(army, COOP_CONFIG);
      const player = { from, commander, army: encodeArmy(mine, ARMY_LISTS) };
      let answer: Extract<CoopMessage, { kind: 'start' }> | null = null;

      const begin = (side: CoopRun['side'], mate: { commander: string; army: string }, { bossId, hp, stages: strength }: { bossId: string; hp: number; stages: number }) => {
        clearInterval(knocking);
        const run: CoopRun = { side, bossId, hp, stages: strength, army: onSide(mine, side), mate: { commander: mate.commander, army: decodeArmy(mate.army, ARMY_LISTS)! } };
        set({ status: 'fighting', run, mate: NO_MATE });
        onStart(run);
      };

      const hear = (raw: unknown) => {
        const message = readCoopMessage(raw, LISTS);
        if (!message) return;
        if (message.kind === 'hello' && status === 'waiting') {
          // A guest who knocks again did not hear the answer.
          if (answer && answer.to !== message.from) return;
          const isNew = !answer;
          answer ??= {
            kind: 'start',
            ...player,
            to: message.from,
            bossId: COOP_CONFIG.bosses[Math.floor(Math.random() * COOP_CONFIG.bosses.length)]!,
            hp: coopHp([mine, decodeArmy(message.army, ARMY_LISTS)!], COOP_CONFIG),
            stages,
          };
          link?.send(answer);
          if (isNew) begin('host', message, answer);
        }
        if (message.kind === 'start' && message.to === from && get().status === 'joining') begin('guest', message, message);
        if (message.kind === 'pulse' && get().status === 'fighting') set({ mate: afterPulse(get().mate, message, Date.now()) });
        if (message.kind === 'bye' && get().status === 'fighting') {
          hangUp();
          set({ status: 'left' });
        }
      };

      set({ ...QUIET, room, status });
      link = open(room, hear);
      if (status === 'joining') {
        const knock = () => link?.send({ kind: 'hello', ...player });
        knocking = setInterval(knock, COOP_CONFIG.helloMs);
        knock();
      }
    };

    return {
      ...QUIET,
      host: (room = newRoom(Math.random)) => enter(room, 'waiting'),
      join: (text) => {
        const room = cleanRoom(text);
        if (room) enter(room, 'joining');
        else set({ isWrong: true });
      },
      again: () => {
        const { room, run } = get();
        if (room && run) enter(room, run.side === 'host' ? 'waiting' : 'joining');
      },
      tell: (pulse) => {
        link?.send(pulse);
        if (!pulse.done) return;
        // The last word counts most, and the line may be down just now.
        let left = LAST_WORDS;
        clearInterval(repeating);
        repeating = setInterval(() => {
          link?.send(pulse);
          left -= 1;
          if (left <= 0) clearInterval(repeating);
        }, COOP_CONFIG.helloMs);
      },
      leave: () => {
        if (get().status === 'fighting') link?.send({ kind: 'bye' });
        hangUp();
        set(QUIET);
      },
    };
  });
}

/** Two windows of one browser can try it without a server. */
const isLocal = typeof location !== 'undefined' && new URLSearchParams(location.search).get('coop') === 'local';
export const hasCoop = CLOUD_CONFIG.coop || isLocal;

export const useCoopStore = createCoopStore({
  open: (room, hear) => (isLocal ? openLocalLink(room, hear) : openOnlineLink(CLOUD_CONFIG.url, CLOUD_CONFIG.key, room, hear)),
  me: () => {
    const { commanderId, armies, highestStageCleared } = useGameStore.getState().saveState;
    return { commander: commanderId, army: huntArmies(armies, HUNT_CONFIG, ARMY_LISTS)[0]!, stages: highestStageCleared };
  },
  onStart: (run) => useGameStore.getState().startCoop(run),
});
