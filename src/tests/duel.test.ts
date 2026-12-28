import { describe, expect, it } from 'vitest';
import { createDuel, decodeDuel, duelRecord, encodeDuel, recordDuel } from '../core/duel';
import { createSeededRng } from '../core/rng';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { CHALLENGE_CONFIG } from '../data';

const duel = { seed: 4_294_967_294, stageId: 'stage_3', ruleId: 'horde', target: 1234 };
const code = encodeDuel(duel, CHALLENGE_CONFIG);

describe('duels between friends', () => {
  it('fit in a short code', () => {
    expect(code).toMatch(/^[0-9A-Z]{4,5}(-[0-9A-Z]{4,5})+$/);
    expect(code.length).toBeLessThanOrEqual(18);
    expect(decodeDuel(code, CHALLENGE_CONFIG)).toEqual(duel);
  });

  it('go through every stage and rule', () => {
    for (const { id: stageId } of CHALLENGE_CONFIG.stages) {
      for (const { id: ruleId } of CHALLENGE_CONFIG.rules) {
        const each = { seed: 7, stageId, ruleId, target: 0 };
        expect(decodeDuel(encodeDuel(each, CHALLENGE_CONFIG), CHALLENGE_CONFIG)).toEqual(each);
      }
    }
  });

  it('are found in a whole message, in small letters and with look-alike letters', () => {
    expect(decodeDuel(`Đấu với tôi nhé! Mã: ${code.toLowerCase()} https://example.com/#thi=${code}`, CHALLENGE_CONFIG)).toEqual(duel);
    expect(decodeDuel(code.replace(/0/g, 'O').replace(/1/g, 'l'), CHALLENGE_CONFIG)).toEqual(duel);
    expect(decodeDuel(code.replace(/-/g, ''), CHALLENGE_CONFIG)).toEqual(duel);
  });

  it('can leave out what each player owns, which makes it another duel', () => {
    const fair = { ...duel, fair: true };
    const fairCode = encodeDuel(fair, CHALLENGE_CONFIG);
    expect(fairCode).not.toBe(code);
    expect(decodeDuel(fairCode, CHALLENGE_CONFIG)).toEqual(fair);
    const save = recordDuel(createDefaultSaveState(), fair, 900, CHALLENGE_CONFIG);
    expect(duelRecord(save, duel)).toBeNull();
    expect(duelRecord(migrateSaveState(JSON.parse(JSON.stringify(save))), fair)).toMatchObject({ best: 900, fair: true });
  });

  it('refuse a mistyped code', () => {
    const plain = code.replace(/-/g, '');
    for (let i = 0; i < plain.length; i++) {
      const wrong = plain.slice(0, i) + (plain[i] === 'A' ? 'B' : 'A') + plain.slice(i + 1);
      expect(decodeDuel(wrong, CHALLENGE_CONFIG), wrong).toBeNull();
    }
    expect(decodeDuel('', CHALLENGE_CONFIG)).toBeNull();
    expect(decodeDuel('xin chào các bạn', CHALLENGE_CONFIG)).toBeNull();
  });

  it('keep a score within what the code can hold', () => {
    const read = (target: number) => decodeDuel(encodeDuel({ ...duel, target }, CHALLENGE_CONFIG), CHALLENGE_CONFIG)?.target;
    expect(read(99_999)).toBe(32_767);
    expect(read(-5)).toBe(0);
  });

  it('are made at random from the stages and rules', () => {
    const made = createDuel(createSeededRng(3), CHALLENGE_CONFIG);
    expect(made.target).toBe(0);
    expect(decodeDuel(encodeDuel(made, CHALLENGE_CONFIG), CHALLENGE_CONFIG)).toEqual(made);
    expect(createDuel(createSeededRng(3), CHALLENGE_CONFIG, 'glass').ruleId).toBe('glass');
  });

  it('remember my best and the best friend, whichever code they came with', () => {
    let save = recordDuel(createDefaultSaveState(), duel, 900, CHALLENGE_CONFIG);
    save = recordDuel(save, { ...duel, target: 1100 }, 1300, CHALLENGE_CONFIG);
    save = recordDuel(save, duel, 500, CHALLENGE_CONFIG);
    expect(save.duels).toHaveLength(1);
    expect(duelRecord(save, duel)).toMatchObject({ best: 1300, target: 1234, tries: 3 });
    expect(duelRecord(save, { ...duel, seed: 1 })).toBeNull();
  });

  it('keep only the newest', () => {
    let save = createDefaultSaveState();
    for (let seed = 0; seed < 30; seed++) save = recordDuel(save, { ...duel, seed }, 1, CHALLENGE_CONFIG);
    expect(save.duels.map((entry) => entry.seed)).toEqual(Array.from({ length: CHALLENGE_CONFIG.duelsKept }, (_, i) => 29 - i));
  });

  it('survive a reload', () => {
    const save = recordDuel(createDefaultSaveState(), duel, 900, CHALLENGE_CONFIG);
    expect(migrateSaveState(JSON.parse(JSON.stringify(save))).duels).toEqual(save.duels);
    expect(migrateSaveState({ duels: [null, { seed: 'x' }] }).duels).toEqual([]);
    expect(migrateSaveState({}).duels).toEqual([]);
  });
});
