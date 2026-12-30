import { afterEach, beforeEach, describe, expect, it, vi as mock } from 'vitest';
import { encodeArmy } from '../core/army';
import { afterPulse, cleanRoom, coopHp, halfOf, isGone, isJointWin, NO_MATE, newRoom, onSide, readCoopMessage, type CoopMessage, type CoopPulse } from '../core/coop';
import { ARMY_LISTS, COMMANDERS, COOP_CONFIG as C, HUNT_CONFIG } from '../data';
import { openOnlineLink } from '../ui/cloud/coopLink';
import type { CoopLink } from '../ui/cloud/coopLink';
import { createCoopStore, type CoopStart } from '../ui/cloud/coopStore';

const army = HUNT_CONFIG.beginners;
const code = encodeArmy(army.slice(0, 4), ARMY_LISTS);
const lists = { armies: ARMY_LISTS, commanders: COMMANDERS.map(({ id }) => id), bosses: C.bosses };
const pulse = (over: Partial<CoopPulse> = {}): CoopPulse => ({ kind: 'pulse', n: 1, x: 10, y: 20, hpPct: 80, dealt: 500, boss: [5, 6], units: [[1, 2, 1], [3, 4, 0]], done: false, ...over });

describe('a room for two', () => {
  it('has a name that is easy to read out and to type', () => {
    const room = newRoom(Math.random);
    expect(cleanRoom(room)).toBe(room);
    expect(cleanRoom(` ${room.toLowerCase()} `)).toBe(room);
    expect(cleanRoom(room.slice(1))).toBeNull();
    expect(cleanRoom('hello')).toBeNull();
  });
});

describe('what comes from the other phone', () => {
  it('is taken only when it makes sense', () => {
    const read = (raw: unknown) => readCoopMessage(raw, lists);
    expect(read(pulse())).toEqual(pulse());
    const hello: CoopMessage = { kind: 'hello', from: 'abc', commander: COMMANDERS[0]!.id, army: code };
    expect(read(JSON.parse(JSON.stringify(hello)))).toEqual(hello);
    for (const bad of [null, 'x', {}, { ...hello, army: 'D12' }, { ...hello, commander: 'nobody' }, pulse({ dealt: Number.NaN }), pulse({ dealt: -5 }), pulse({ x: Infinity }), { ...pulse(), units: 'many' }, { ...pulse(), boss: [1] }]) expect(read(bad)).toBeNull();
    const start: CoopMessage = { ...hello, kind: 'start', to: 'xyz', bossId: C.bosses[0]!, hp: 5000, stages: 3 };
    expect(read(start)).toEqual(start);
    expect(read({ ...start, bossId: 'boss_none' })).toBeNull();
    expect(read({ ...start, hp: 0 })).toBeNull();
  });
});

describe('one boss on two phones', () => {
  it('never gets back what the friend has taken, however late the news come', () => {
    const later = afterPulse(afterPulse(NO_MATE, pulse({ n: 5, dealt: 900 }), 1000), pulse({ n: 4, dealt: 700 }), 1100);
    expect(later.pulse).toMatchObject({ n: 5, dealt: 900 });
    expect(later.at).toBe(1100);
    expect(afterPulse(later, pulse({ n: 6, dealt: 100 }), 1200).pulse!.dealt).toBe(900);
  });

  it('knows when the friend is away', () => {
    const mate = afterPulse(NO_MATE, pulse(), 1000);
    expect(isGone(mate, 1000 + C.goneAfterMs - 1, C)).toBe(false);
    expect(isGone(mate, 1000 + C.goneAfterMs + 1, C)).toBe(true);
    expect(isGone(afterPulse(mate, pulse({ n: 2, done: true }), 1100), 99_999, C)).toBe(false);
  });

  it('is beaten by both together', () => {
    expect(isJointWin(400, 600, 1000)).toBe(true);
    expect(isJointWin(400, 599, 1000)).toBe(false);
  });

  it('is as strong as the squads that come, each at most half a field', () => {
    const half = halfOf([...army].map((unit, i) => (i === 4 ? { ...unit, star: 3 as const } : unit)), C);
    expect(half).toHaveLength(C.unitsEach);
    expect(half.map(({ id }) => id)).toContain(army[4]!.id);
    expect(coopHp([half, half], C)).toBeGreaterThan(coopHp([half, half.slice(1)], C));
  });
});

describe('one field for two', () => {
  it('gives each side its own columns, front rows first', () => {
    const half = halfOf(army, C);
    const cells = (['host', 'guest'] as const).flatMap((side) => onSide(half, side).map(({ col, row }) => `${col},${row}`));
    expect(new Set(cells).size).toBe(half.length * 2);
    expect(onSide(half, 'host').every(({ col }) => col < 2)).toBe(true);
    expect(onSide(half, 'guest').every(({ col }) => col >= 2 && col < 4)).toBe(true);
    const placed = onSide(half, 'host');
    const front = Math.min(...half.map(({ row }) => row));
    expect(placed.find(({ id }) => id === half.find(({ row }) => row === front)!.id)!.row).toBe(0);
  });
});

describe('meeting in a room', () => {
  const links: Array<{ room: string; hear: (raw: unknown) => void }> = [];
  const open = (room: string, hear: (raw: unknown) => void): CoopLink => {
    const me = { room, hear };
    links.push(me);
    return {
      send: (message) => links.filter((other) => other !== me && other.room === room).forEach((other) => other.hear(JSON.parse(JSON.stringify(message)))),
      close: () => void links.splice(links.indexOf(me), 1),
    };
  };
  const phone = (started: CoopStart[]) => createCoopStore({ open, me: () => ({ commander: COMMANDERS[0]!.id, army: army.slice(0, 4), stages: 3 }), onStart: (run) => started.push(run) });

  beforeEach(() => void mock.useFakeTimers());
  afterEach(() => {
    mock.useRealTimers();
    links.length = 0;
  });

  it('starts the same fight on both phones, once', () => {
    const [a, b]: [CoopStart[], CoopStart[]] = [[], []];
    const host = phone(a);
    const guest = phone(b);
    host.getState().host();
    expect(host.getState().status).toBe('waiting');
    guest.getState().join(host.getState().room!);
    mock.advanceTimersByTime(C.helloMs * 4);
    expect(a).toHaveLength(1);
    expect(b).toHaveLength(1);
    expect(a[0]).toMatchObject({ side: 'host', bossId: b[0]!.bossId, hp: b[0]!.hp });
    expect(b[0]).toMatchObject({ side: 'guest' });
    expect(guest.getState().status).toBe('fighting');
  });

  it('lets the guest come first, and nobody third', () => {
    const [a, b, c]: [CoopStart[], CoopStart[], CoopStart[]] = [[], [], []];
    const host = phone(a);
    host.getState().host();
    const room = host.getState().room!;
    host.getState().leave();
    const guest = phone(b);
    guest.getState().join(room);
    host.getState().host(room);
    mock.advanceTimersByTime(C.helloMs * 2);
    expect(b).toHaveLength(1);
    const third = phone(c);
    third.getState().join(room);
    mock.advanceTimersByTime(C.helloMs * 4);
    expect(c).toHaveLength(0);
    expect(a).toHaveLength(1);
  });

  it('passes on how the fight goes, and tells when the friend leaves', () => {
    const host = phone([]);
    const guest = phone([]);
    host.getState().host();
    guest.getState().join(host.getState().room!);
    mock.advanceTimersByTime(C.helloMs);
    guest.getState().tell(pulse({ dealt: 321 }));
    expect(host.getState().mate.pulse!.dealt).toBe(321);
    guest.getState().leave();
    expect(host.getState().status).toBe('left');
    expect(links).toHaveLength(0);
  });

  it('refuses a room name with a mistake', () => {
    const guest = phone([]);
    guest.getState().join('nope');
    expect(guest.getState()).toMatchObject({ status: 'idle', isWrong: true });
    expect(links).toHaveLength(0);
  });
});

describe('the line over the server', () => {
  class FakeSocket {
    static last: FakeSocket;
    static made = 0;
    sent: Array<Record<string, unknown>> = [];
    readyState = 0;
    onopen: (() => void) | null = null;
    onmessage: ((event: { data: string }) => void) | null = null;
    onclose: (() => void) | null = null;
    constructor(readonly url: string) {
      FakeSocket.last = this;
      FakeSocket.made += 1;
    }
    open() {
      this.readyState = 1;
      this.onopen?.();
    }
    send(text: string) {
      this.sent.push(JSON.parse(text));
    }
    close() {
      this.readyState = 3;
      this.onclose?.();
    }
  }
  beforeEach(() => {
    mock.useFakeTimers();
    mock.stubGlobal('WebSocket', FakeSocket);
    FakeSocket.made = 0;
  });
  afterEach(() => {
    mock.useRealTimers();
    mock.unstubAllGlobals();
  });

  it('joins the room first, keeps the line open, and calls again when cut off', () => {
    const heard: unknown[] = [];
    const link = openOnlineLink('https://x.example', 'key', '0Y1J8J', (raw) => heard.push(raw));
    link.send({ kind: 'bye' });
    const first = FakeSocket.last;
    expect(first.url).toBe('wss://x.example/realtime/v1/websocket?apikey=key&vsn=1.0.0');
    first.open();
    expect(first.sent.map(({ event }) => event)).toEqual(['phx_join']);
    const { topic } = first.sent[0]!;
    first.onmessage!({ data: JSON.stringify({ topic, event: 'phx_reply', ref: '1', payload: { status: 'ok' } }) });
    link.send({ kind: 'bye' });
    expect(first.sent.at(-1)).toMatchObject({ topic, event: 'broadcast', payload: { type: 'broadcast', payload: { kind: 'bye' } } });
    first.onmessage!({ data: JSON.stringify({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'coop', payload: { kind: 'bye' } } }) });
    first.onmessage!({ data: 'junk' });
    expect(heard).toEqual([{ kind: 'bye' }]);
    mock.advanceTimersByTime(25_000);
    expect(first.sent.at(-1)).toMatchObject({ topic: 'phoenix', event: 'heartbeat' });
    first.close();
    mock.advanceTimersByTime(2000);
    expect(FakeSocket.made).toBe(2);
    link.close();
    mock.advanceTimersByTime(60_000);
    expect(FakeSocket.made).toBe(2);
  });
});
