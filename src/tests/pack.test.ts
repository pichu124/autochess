import { beforeEach, describe, expect, it, vi } from 'vitest';
import { weekKeyOf } from '../core/journey';
import { newPackCode, packShare, packState, payPack, readPackCode } from '../core/pack';
import { getDayKey } from '../core/quests';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import type { CloudApi, PackApi, PackMember } from '../core/types';
import { PACK_CONFIG as C } from '../data';
import { createCloudStore } from '../ui/cloud/cloudStore';
import { createPackStore } from '../ui/cloud/packStore';
import { useGameStore } from '../ui/store/useGameStore';

const member = (done: number, isMe = false): PackMember => ({ name: 'An', done, isMe });
const week = weekKeyOf(getDayKey(Date.now()));

describe('one boss for a group of friends', () => {
  it('makes codes that are easy to read out and understands them however they are typed', () => {
    const code = newPackCode(new Uint8Array([0, 1, 2, 3, 4, 250]));
    expect(code).toMatch(/^[2-9A-HJ-NP-Z]{6}$/);
    expect(readPackCode(` ${code.toLowerCase().slice(0, 3)}-${code.slice(3)} `)).toBe(code);
    expect(readPackCode('ABC')).toBeNull();
    expect(readPackCode('ABC0O1')).toBeNull();
  });

  it('counts wounds in thousandths of the own boss, so weak and strong players weigh the same', () => {
    expect(packShare({ maxHp: 1000, dealt: 250 })).toBe(250);
    expect(packShare({ maxHp: 9_000_000, dealt: 2_250_000 })).toBe(250);
    expect(packShare({ maxHp: 1000, dealt: 5000 })).toBe(1000);
    expect(packShare({ maxHp: 1000, dealt: 1 })).toBe(1);
    expect(packShare({ maxHp: 0, dealt: 0 })).toBe(0);
  });

  it('gives the boss health for everyone in the group, and for two at least', () => {
    expect(packState([member(100)], C).maxHp).toBe(C.minMembers * C.hpPerMember);
    expect(packState([member(100), member(1), member(0)], C)).toMatchObject({ maxHp: 3 * C.hpPerMember, dealt: 101, isWon: false });
    expect(packState([member(1000), member(C.hpPerMember * 2 - 1000)], C).isWon).toBe(true);
  });

  it('lets no one win it alone', () => {
    expect(packState([member(1000, true)], C).isWon).toBe(false);
  });

  it('pays once a week, and only those who took part', () => {
    const save = createDefaultSaveState();
    const won = [member(1000, true), member(1000)];
    const paid = payPack(save, week, won, C)!;
    expect(paid.commander.gold).toBe(save.commander.gold + C.gems);
    expect(payPack(paid, week, won, C)).toBeNull();
    expect(payPack(save, week, [member(0, true), member(1000), member(1000)], C)).toBeNull();
    expect(payPack(save, week, [member(10, true), member(10)], C)).toBeNull();
  });

  it('still pays for last week, but never again after this week was paid', () => {
    const won = [member(1000, true), member(1000)];
    const save = createDefaultSaveState();
    const last = payPack(save, '2026-12-21', won, C)!;
    const both = payPack(last, '2026-12-28', won, C)!;
    expect(both.commander.gold).toBe(save.commander.gold + 2 * C.gems);
    expect(payPack(both, '2026-12-21', won, C)).toBeNull();
  });

  it('is kept in the save', () => {
    expect(migrateSaveState({ schemaVersion: 2, pack: { code: 'ABCDEF', paidWeek: week } }).pack).toEqual({ code: 'ABCDEF', paidWeek: week });
    expect(migrateSaveState({ schemaVersion: 2, pack: { code: 'x' } }).pack).toEqual({ code: null, paidWeek: '' });
    expect(migrateSaveState({ schemaVersion: 2 }).pack).toEqual({ code: null, paidWeek: '' });
  });
});

describe('the group on the network', () => {
  beforeEach(() => useGameStore.setState({ saveState: createDefaultSaveState(), toasts: [] }));
  const fake = (members: PackMember[] = [member(0, true)]) => {
    const cloud = createCloudStore({} as CloudApi, null);
    cloud.getState().setName('An');
    const api = { putPack: vi.fn<PackApi['putPack']>().mockResolvedValue({ members }), leavePack: vi.fn<PackApi['leavePack']>().mockResolvedValue(undefined) };
    return { api, pack: createPackStore(api, cloud) };
  };

  it('starts one and hands in what was done this week already', async () => {
    const { saveState } = useGameStore.getState();
    useGameStore.setState({ saveState: { ...saveState, hunt: { ...saveState.hunt, weekKey: week, maxHp: 1000, dealt: 300 } } });
    const { api, pack } = fake();
    await pack.getState().join(null);
    const { code } = useGameStore.getState().saveState.pack;
    expect(code).toMatch(/^.{6}$/);
    expect(api.putPack).toHaveBeenCalledWith(expect.any(String), week, code, 'An', 300);
  });

  it('stays out of a group that is full', async () => {
    const { api, pack } = fake();
    api.putPack.mockResolvedValue({ members: null });
    await pack.getState().join('ABCDEF');
    expect(useGameStore.getState().saveState.pack.code).toBeNull();
    expect(pack.getState().isFull).toBe(true);
  });

  it('asks nothing of the server without a group', async () => {
    const { api, pack } = fake();
    await pack.getState().sync();
    expect(api.putPack).not.toHaveBeenCalled();
  });

  it('pays when the boss has fallen, and stays quiet when the network is gone', async () => {
    const { api, pack } = fake([member(1000, true), member(1000)]);
    await pack.getState().join('ABCDEF');
    expect(useGameStore.getState().saveState.commander.gold).toBe(C.gems);
    api.putPack.mockRejectedValue(new Error('offline'));
    await pack.getState().sync();
    expect(pack.getState().status).toBe('offline');
    expect(pack.getState().members).toHaveLength(2);
  });

  it('hands over the prize of last week when the boss fell after the last visit', async () => {
    const { api, pack } = fake();
    api.putPack.mockResolvedValue({ members: [member(0, true)], last: [member(700, true), member(700)] });
    await pack.getState().join('ABCDEF');
    expect(useGameStore.getState().saveState.commander.gold).toBe(C.gems);
  });

  it('leaves for good', async () => {
    const { api, pack } = fake();
    await pack.getState().join('ABCDEF');
    await pack.getState().leave();
    expect(api.leavePack).toHaveBeenCalledWith(expect.any(String), week, 'ABCDEF');
    expect(useGameStore.getState().saveState.pack.code).toBeNull();
    expect(pack.getState().members).toBeNull();
  });
});
