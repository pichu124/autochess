import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeArmy } from '../core/army';
import { weekKeyOf } from '../core/journey';
import { getDayKey } from '../core/quests';
import { createDefaultSaveState } from '../core/saveManager';
import type { CloudApi, LadderApi, LadderView, MapApi, SharedMap } from '../core/types';
import { ARMY_LISTS, LADDER_CONFIG } from '../data';
import { createCloudStore } from '../ui/cloud/cloudStore';
import { createLadderStore } from '../ui/cloud/ladderStore';
import { createMapStore } from '../ui/cloud/mapStore';
import { useGameStore } from '../ui/store/useGameStore';

const [weak, strong] = [LADDER_CONFIG.house[0]!, LADDER_CONFIG.house[1]!].map(({ army }) => encodeArmy(army, ARMY_LISTS)) as [string, string];
const week = weekKeyOf(getDayKey(Date.now()));
const cloud = () => {
  const store = createCloudStore({} as CloudApi, null);
  store.getState().setName('An');
  return store;
};

beforeEach(() => useGameStore.setState({ saveState: createDefaultSaveState(), toasts: [] }));

describe('the ranked table', () => {
  const empty: LadderView = { rows: [], mine: null, total: 0, me: null, foes: [], lastPoints: null };
  const fake = (view: Partial<LadderView> = {}) => {
    const startMatch = vi.fn();
    useGameStore.setState({ startMatch });
    const api = {
      joinLadder: vi.fn<LadderApi['joinLadder']>().mockResolvedValue(undefined),
      ladder: vi.fn<LadderApi['ladder']>().mockResolvedValue({ ...empty, ...view }),
      startLadder: vi.fn<LadderApi['startLadder']>().mockResolvedValue({ points: 984 }),
      winLadder: vi.fn<LadderApi['winLadder']>().mockResolvedValue({ points: 1016, gained: 16 }),
    };
    return { api, startMatch, ladder: createLadderStore(api, cloud(), 0) };
  };
  const me = { army: weak, wins: 0, losses: 0, held: 0, fallen: 0, triesToday: 0 };

  it('always offers someone to fight', async () => {
    const { ladder } = fake();
    await ladder.getState().load();
    expect(ladder.getState().foes).toHaveLength(LADDER_CONFIG.offered);
  });

  it('pays for last week once', async () => {
    const { ladder } = fake({ lastPoints: 1250 });
    const before = useGameStore.getState().saveState.commander.gold;
    await ladder.getState().load();
    await ladder.getState().load();
    expect(useGameStore.getState().saveState.commander.gold).toBe(before + 900);
  });

  it('starts a fight only once the server knows of it', async () => {
    const { api, ladder, startMatch } = fake({ me });
    await ladder.getState().load();
    const foe = ladder.getState().foes[0]!;
    await ladder.getState().fight(foe, weak);
    expect(api.joinLadder).not.toHaveBeenCalled();
    expect(api.startLadder).toHaveBeenCalledWith(expect.any(String), week, foe.id);
    expect(startMatch).toHaveBeenCalledWith({ mine: weak, foe: foe.army, ladder: { week, points: foe.points } });

    api.startLadder.mockRejectedValue(new Error('offline'));
    await ladder.getState().fight(foe, weak);
    expect(startMatch).toHaveBeenCalledTimes(1);
    expect(ladder.getState().status).toBe('offline');
  });

  it('sends another squad along when the player changed it', async () => {
    const { api, ladder } = fake({ me });
    await ladder.getState().load();
    await ladder.getState().fight(ladder.getState().foes[0]!, strong);
    expect(api.joinLadder).toHaveBeenCalledWith(expect.any(String), week, 'An', strong);
  });

  it('reports a win, and tries again when the network fails', async () => {
    const { api, ladder } = fake({ me });
    api.winLadder.mockRejectedValueOnce(new Error('offline'));
    await ladder.getState().finish(week, true);
    expect(api.winLadder).toHaveBeenCalledTimes(2);
    expect(ladder.getState().result).toEqual({ points: 1016, gained: 16 });
  });

  it('says so when the win never got through', async () => {
    const { api, ladder } = fake({ me });
    api.winLadder.mockRejectedValue(new Error('offline'));
    await ladder.getState().finish(week, true);
    expect(ladder.getState().result).toBe('unsent');
  });

  it('has nothing to report after a loss', async () => {
    const { api, ladder } = fake({ me });
    await ladder.getState().finish(week, false);
    expect(api.winLadder).not.toHaveBeenCalled();
    expect(ladder.getState().result).toBeNull();
  });
});

describe('the maps of all players', () => {
  const map = (code: string, more: Partial<SharedMap> = {}): SharedMap => ({ map: code, name: 'Na', plays: 1, wins: 0, likes: 2, isMine: false, isLiked: false, ...more });
  const good = 'M0101';
  const fake = (rows: SharedMap[], total = rows.length) => {
    const api = {
      shareMap: vi.fn<MapApi['shareMap']>().mockResolvedValue(true),
      maps: vi.fn<MapApi['maps']>().mockResolvedValue({ rows, total }),
      noteMap: vi.fn<MapApi['noteMap']>().mockResolvedValue(undefined),
      removeMap: vi.fn<MapApi['removeMap']>().mockResolvedValue(undefined),
    };
    return { api, maps: createMapStore(api, cloud(), (code) => code.startsWith('M')) };
  };

  it('leave out what this version cannot read', async () => {
    const { maps } = fake([map(good), map('X1')]);
    await maps.getState().load('new');
    expect(maps.getState().rows?.map((row) => row.map)).toEqual([good]);
  });

  it('come page by page', async () => {
    const { api, maps } = fake([map(good)], 12);
    await maps.getState().load('top');
    expect(maps.getState().hasMore).toBe(true);
    api.maps.mockResolvedValue({ rows: [map('M2')], total: 12 });
    await maps.getState().more();
    expect(api.maps).toHaveBeenLastCalledWith(expect.any(String), 'top', 1);
    expect(maps.getState().rows?.map((row) => row.map)).toEqual([good, 'M2']);
    expect(maps.getState().hasMore).toBe(false);
  });

  it('can be liked, and liked no more', async () => {
    const { maps } = fake([map(good)]);
    await maps.getState().load('new');
    await maps.getState().like(good);
    expect(maps.getState().rows![0]).toMatchObject({ likes: 3, isLiked: true });
    await maps.getState().like(good);
    expect(maps.getState().rows![0]).toMatchObject({ likes: 2, isLiked: false });
  });

  it('are gone for the player who reported or took them back', async () => {
    const { api, maps } = fake([map(good), map('M2', { isMine: true })]);
    await maps.getState().load('new');
    await maps.getState().report(good);
    await maps.getState().remove('M2');
    expect(maps.getState().rows).toEqual([]);
    expect(api.noteMap).toHaveBeenCalledWith(expect.any(String), good, 'report');
    expect(api.removeMap).toHaveBeenCalledWith(expect.any(String), 'M2');
  });

  it('tell whether sharing worked', async () => {
    const { api, maps } = fake([]);
    expect(await maps.getState().share(good)).toBe('shared');
    api.shareMap.mockResolvedValue(false);
    expect(await maps.getState().share(good)).toBe('known');
    api.shareMap.mockRejectedValue(new Error('busy'));
    expect(await maps.getState().share(good)).toBe('failed');
  });
});
