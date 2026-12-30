import { create, type StoreApi, type UseBoundStore } from 'zustand';
import type { MapApi, MapSort, SharedMap } from '../../core/types';
import { decodeMap, isPlayable } from '../../core/workshop';
import { WORKSHOP_CONFIG } from '../../data';
import { cloudApi, useCloudStore, type CloudState } from './cloudStore';

/** As many as the server sends at once. */
const PAGE = 10;

export interface MapState {
  sort: MapSort;
  page: number;
  /** Null until they are here. */
  rows: SharedMap[] | null;
  hasMore: boolean;
  failed: boolean;
  load: (sort: MapSort) => Promise<void>;
  more: () => Promise<void>;
  like: (map: string) => Promise<void>;
  report: (map: string) => Promise<void>;
  remove: (map: string) => Promise<void>;
  /** Tells the server that a map was begun or beaten; it does not matter when that fails. */
  note: (map: string, kind: 'play' | 'win') => void;
  share: (map: string) => Promise<'shared' | 'known' | 'failed'>;
}

export function createMapStore(api: MapApi, cloud: Pick<StoreApi<CloudState>, 'getState'>, isReadable: (code: string) => boolean): UseBoundStore<StoreApi<MapState>> {
  return create<MapState>((set, get) => {
    const ownCode = () => cloud.getState().ownCode();
    const fetchPage = async (sort: MapSort, page: number) => {
      try {
        const { rows, total } = await api.maps(ownCode(), sort, page);
        // Another tab was opened in the meantime.
        if (get().sort !== sort) return;
        const known = page > 0 ? (get().rows ?? []) : [];
        const fresh = rows.filter(({ map }) => isReadable(map) && !known.some((row) => row.map === map));
        set({ rows: [...known, ...fresh], page, hasMore: (page + 1) * PAGE < total, failed: false });
      } catch {
        if (get().sort === sort) set({ failed: true });
      }
    };
    const drop = (map: string) => set({ rows: get().rows?.filter((row) => row.map !== map) ?? null });
    const attempt = async (work: () => Promise<unknown>, then: () => void) => {
      try {
        await work();
        then();
      } catch {
        set({ failed: true });
      }
    };

    return {
      sort: 'new',
      page: 0,
      rows: null,
      hasMore: false,
      failed: false,

      load: (sort) => {
        set({ sort, rows: null, page: 0, hasMore: false, failed: false });
        return fetchPage(sort, 0);
      },

      more: () => fetchPage(get().sort, get().page + 1),

      like: (map) =>
        attempt(
          () => api.noteMap(ownCode(), map, 'like'),
          () =>
            set({
              rows: get().rows?.map((row) => (row.map === map ? { ...row, isLiked: !row.isLiked, likes: row.likes + (row.isLiked ? -1 : 1) } : row)) ?? null,
            }),
        ),

      report: (map) => attempt(() => api.noteMap(ownCode(), map, 'report'), () => drop(map)),

      remove: (map) => attempt(() => api.removeMap(ownCode(), map), () => drop(map)),

      note: (map, kind) => void api.noteMap(ownCode(), map, kind).catch(() => {}),

      share: async (map) => {
        const { name } = cloud.getState();
        if (!name) return 'failed';
        try {
          return (await api.shareMap(ownCode(), map, name)) ? 'shared' : 'known';
        } catch {
          return 'failed';
        }
      },
    };
  });
}

export const useMapStore = createMapStore(cloudApi, useCloudStore, (code) => {
  const map = decodeMap(code, WORKSHOP_CONFIG);
  return map !== null && isPlayable(map);
});
