import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { payLeague, pickFoes } from '../../core/ladder';
import { weekKeyOf } from '../../core/journey';
import { getDayKey } from '../../core/quests';
import type { LadderApi, LadderFoe, LadderView } from '../../core/types';
import { ARMY_LISTS, LADDER_CONFIG, t } from '../../data';
import { useGameStore } from '../store/useGameStore';
import { cloudApi, useCloudStore, type CloudState } from './cloudStore';

const SENDING_TRIES = 4;
const RETRY_MS = 2500;

export interface LadderState {
  status: 'idle' | 'busy' | 'offline';
  view: LadderView | null;
  /** Whom the player may fight now. */
  foes: LadderFoe[];
  /** How the last won fight was counted. */
  result: { points: number; gained: number } | 'unsent' | null;
  load: () => Promise<void>;
  join: (army: string) => Promise<void>;
  fight: (foe: LadderFoe, army: string) => Promise<void>;
  finish: (week: string, victory: boolean) => Promise<void>;
}

const thisWeek = () => weekKeyOf(getDayKey(Date.now()));
export const pointsOf = (view: LadderView | null): number => view?.mine?.score ?? LADDER_CONFIG.startPoints;

export function createLadderStore(api: LadderApi, cloud: Pick<StoreApi<CloudState>, 'getState'>, retryMs = RETRY_MS): UseBoundStore<StoreApi<LadderState>> {
  return create<LadderState>((set, get) => {
    const attempt = async (work: (code: string, week: string) => Promise<void>) => {
      if (get().status === 'busy') return;
      set({ status: 'busy' });
      try {
        await work(cloud.getState().ownCode(), thisWeek());
        set({ status: 'idle' });
      } catch {
        set({ status: 'offline' });
      }
    };
    const refresh = async (code: string, week: string) => {
      const view = await api.ladder(code, week);
      set({ view, foes: pickFoes(view.foes, pointsOf(view), LADDER_CONFIG, ARMY_LISTS) });
      const { saveState, commitSave, pushToast } = useGameStore.getState();
      const paid = payLeague(saveState, week, view.lastPoints, LADDER_CONFIG);
      if (!paid) return;
      commitSave(paid.saveState);
      pushToast(t('ladder.paid', { league: t(`ladder.league.${paid.league.id}`), gold: paid.league.gold }), 'loot');
    };

    return {
      status: 'idle',
      view: null,
      foes: [],
      result: null,

      load: () => attempt(refresh),

      join: (army) =>
        attempt(async (code, week) => {
          const { name } = cloud.getState();
          if (!name) return;
          await api.joinLadder(code, week, name, army);
          await refresh(code, week);
        }),

      fight: (foe, army) =>
        attempt(async (code, week) => {
          const { name } = cloud.getState();
          if (name && get().view?.me?.army !== army) await api.joinLadder(code, week, name, army);
          await api.startLadder(code, week, foe.id);
          set({ result: null });
          useGameStore.getState().startMatch({ mine: army, foe: foe.army, ladder: { week, points: foe.points } });
        }),

      finish: async (week, victory) => {
        set({ result: null });
        if (!victory) return;
        const code = cloud.getState().ownCode();
        for (let i = 0; i < SENDING_TRIES; i += 1) {
          if (i > 0) await new Promise((done) => setTimeout(done, retryMs));
          try {
            set({ result: await api.winLadder(code, week) });
            return;
          } catch {
            // Tried again below.
          }
        }
        set({ result: 'unsent' });
      },
    };
  });
}

export const useLadderStore = createLadderStore(cloudApi, useCloudStore);
