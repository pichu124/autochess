import { beforeEach, describe, expect, it } from 'vitest';
import { cleanName, decideSync, newSyncCode, readSyncCode } from '../core/cloud';
import { getDayKey } from '../core/quests';
import { decodeSave } from '../core/saveCode';
import { createDefaultSaveState } from '../core/saveManager';
import type { CloudApi, StorageLike } from '../core/types';
import { createCloudStore } from '../ui/cloud/cloudStore';
import { useGameStore } from '../ui/store/useGameStore';

describe('sync codes', () => {
  it('are long, easy to read and never the same twice by design', () => {
    const code = newSyncCode(Uint8Array.from({ length: 16 }, (_, i) => i * 37));
    expect(code).toMatch(/^([2-9A-HJ-NP-Z]{4}-){3}[2-9A-HJ-NP-Z]{4}$/);
    expect(newSyncCode(new Uint8Array(16))).not.toBe(code);
  });

  it('are read however they are typed', () => {
    const code = newSyncCode(Uint8Array.from({ length: 16 }, (_, i) => i + 3));
    expect(readSyncCode(` ${code.toLowerCase().replaceAll('-', ' ')} `)).toBe(code);
    expect(readSyncCode(code.slice(1))).toBeNull();
    expect(readSyncCode(`${code.slice(0, -1)}0`)).toBeNull();
  });
});

describe('names on the board', () => {
  it('are trimmed and kept short', () => {
    expect(cleanName('  Bé   Na\n ')).toBe('Bé Na');
    expect(cleanName('a')).toBeNull();
    expect(cleanName('x'.repeat(40))).toHaveLength(16);
    expect(cleanName('\u202Ea\u200Bb')).toBe('ab');
  });
});

describe('deciding what to do', () => {
  it('never replaces progress without asking', () => {
    expect(decideSync({ rev: 3, isDirty: false }, 3)).toBe('none');
    expect(decideSync({ rev: 3, isDirty: true }, 3)).toBe('push');
    expect(decideSync({ rev: 3, isDirty: false }, 5)).toBe('ask');
    expect(decideSync({ rev: 3, isDirty: true }, 5)).toBe('ask');
    expect(decideSync({ rev: 3, isDirty: false }, null)).toBe('push');
  });
});

/** A server in memory with the same rules as the real one. */
function fakeServer() {
  const saves = new Map<string, { save: string; rev: number }>();
  const scores = new Map<string, { name: string; score: number }>();
  const state = { isDown: false };
  const reach = () => {
    if (state.isDown) throw new Error('down');
  };
  const api: CloudApi = {
    async putSave(code, save, baseRev) {
      reach();
      const rev = saves.get(code)?.rev ?? 0;
      if (baseRev !== null && baseRev !== rev) return { ok: false, rev };
      saves.set(code, { save, rev: rev + 1 });
      return { ok: true, rev: rev + 1 };
    },
    async getSave(code) {
      reach();
      return saves.get(code) ?? null;
    },
    async forget(code) {
      reach();
      saves.delete(code);
    },
    async putScore(code, name, { board, period, score }) {
      reach();
      const key = `${board}|${period}|${code}`;
      scores.set(key, { name, score: Math.max(score, scores.get(key)?.score ?? 0) });
    },
    async board(code, { board, period }) {
      reach();
      const rows = [...scores].filter(([key]) => key.startsWith(`${board}|${period}`)).sort(([, a], [, b]) => b.score - a.score);
      const list = rows.map(([key, { name, score }], i) => ({ rank: i + 1, name, score, isMe: key.endsWith(code) }));
      return { rows: list, mine: list.find(({ isMe }) => isMe) ?? null, total: list.length };
    },
  };
  return { api, saves, scores, state };
}

function memory(): StorageLike {
  const held = new Map<string, string>();
  return { getItem: (key) => held.get(key) ?? null, setItem: (key, value) => void held.set(key, value), removeItem: (key) => void held.delete(key) };
}

const withGold = (gold: number) => {
  const save = createDefaultSaveState();
  useGameStore.setState({ saveState: { ...save, commander: { ...save.commander, gold } }, toasts: [] });
};
const gold = () => useGameStore.getState().saveState.commander.gold;

describe('progress on the network', () => {
  beforeEach(() => withGold(100));

  it('is sent once turned on, and again after a change', async () => {
    const server = fakeServer();
    const cloud = createCloudStore(server.api, memory());
    await cloud.getState().sync();
    expect(server.saves.size).toBe(0);
    await cloud.getState().turnOn();
    const code = cloud.getState().code!;
    expect(decodeSave(server.saves.get(code)!.save, 1)!.commander.gold).toBe(100);
    withGold(250);
    cloud.getState().noteChange();
    await cloud.getState().sync();
    expect(decodeSave(server.saves.get(code)!.save, 1)!.commander.gold).toBe(250);
    await cloud.getState().sync();
    expect(server.saves.get(code)!.rev).toBe(2);
  });

  it('moves to another device with the code, after a look at it', async () => {
    const server = fakeServer();
    const old = createCloudStore(server.api, memory());
    await old.getState().turnOn();
    withGold(7);
    const storage = memory();
    const fresh = createCloudStore(server.api, storage);
    expect(await fresh.getState().find('AAAA-AAAA-AAAA-AAAA')).toBe(false);
    expect(await fresh.getState().find(old.getState().code!)).toBe(true);
    expect(gold()).toBe(7);
    fresh.getState().takeFound();
    expect(gold()).toBe(100);
    expect(createCloudStore(server.api, storage).getState()).toMatchObject({ code: old.getState().code, isOn: true, isDirty: false });
  });

  it('asks when another device went on in the meantime', async () => {
    const server = fakeServer();
    const one = createCloudStore(server.api, memory());
    await one.getState().turnOn();
    const two = createCloudStore(server.api, memory());
    await two.getState().find(one.getState().code!);
    two.getState().takeFound();
    withGold(500);
    two.getState().noteChange();
    await two.getState().sync();
    withGold(30);
    one.getState().noteChange();
    await one.getState().sync();
    expect(one.getState().found).not.toBeNull();
    expect(gold()).toBe(30);
    await one.getState().keepMine();
    expect(one.getState().found).toBeNull();
    expect(decodeSave(server.saves.get(one.getState().code!)!.save, 1)!.commander.gold).toBe(30);
  });

  it('keeps the change for later when the network is down', async () => {
    const server = fakeServer();
    const cloud = createCloudStore(server.api, memory());
    server.state.isDown = true;
    await cloud.getState().turnOn();
    expect(cloud.getState()).toMatchObject({ status: 'offline', isDirty: true });
    server.state.isDown = false;
    await cloud.getState().sync();
    expect(cloud.getState()).toMatchObject({ status: 'saved', isDirty: false });
  });

  it('can be wiped again', async () => {
    const server = fakeServer();
    const cloud = createCloudStore(server.api, memory());
    await cloud.getState().turnOn();
    await cloud.getState().turnOff();
    expect(server.saves.size).toBe(0);
    expect(cloud.getState()).toMatchObject({ isOn: false, rev: 0 });
  });
});

describe('the board of the day', () => {
  beforeEach(() => withGold(0));

  const withScores = () => {
    const { saveState } = useGameStore.getState();
    useGameStore.setState({ saveState: { ...saveState, towerBest: 12, challenge: { ...saveState.challenge, dayKey: getDayKey(Date.now()), best: 900 } } });
  };

  it('is only joined with a name', async () => {
    const server = fakeServer();
    const cloud = createCloudStore(server.api, memory());
    withScores();
    await cloud.getState().loadBoard('daily');
    expect(server.scores.size).toBe(0);
    expect(cloud.getState().board).toMatchObject({ total: 0, mine: null });
    cloud.getState().setName('Bé Na');
    await cloud.getState().loadBoard('daily');
    expect(cloud.getState().board?.mine).toEqual({ rank: 1, name: 'Bé Na', score: 900, isMe: true });
  });

  it('keeps the boards apart', async () => {
    const cloud = createCloudStore(fakeServer().api, memory());
    withScores();
    cloud.getState().setName('Bé Na');
    await cloud.getState().loadBoard('daily');
    await cloud.getState().loadBoard('tower');
    expect(cloud.getState().board).toMatchObject({ id: 'tower', total: 1, mine: { score: 12 } });
  });
});
