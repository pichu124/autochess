import { describe, expect, it } from 'vitest';
import { bodiesFor, decodeBoss, encodeBoss, forgedArchetype, keyOfBoss, recordForge, toggleMove, type BossDesign } from '../core/forge';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { ENEMY_MAP, FORGE_CONFIG as C, STAGES, t } from '../data';

const design: BossDesign = { body: 'boss_crystal_dragon', moves: ['sweep', 'charge', 'mend'], weak: 'heart', power: 3 };

describe('the code of a boss somebody built', () => {
  it('brings the same boss back, with the time to beat', () => {
    for (const body of C.bodies) expect(decodeBoss(encodeBoss({ ...design, body }, 0, C), C)).toEqual({ design: { ...design, body }, seconds: 0 });
    expect(decodeBoss(`Thử đi! Mã: ${encodeBoss(design, 47, C).toLowerCase()} nhé`, C)).toEqual({ design, seconds: 47 });
  });

  it('refuses codes with a wrong letter and texts without one', () => {
    const code = encodeBoss(design, 47, C);
    const broken = code.slice(0, 2) + (code[2] === '3' ? '4' : '3') + code.slice(3);
    expect(decodeBoss(broken, C)).toBeNull();
    expect(decodeBoss('xin chào', C)).toBeNull();
    expect(decodeBoss('', C)).toBeNull();
  });

  it('does not mind the order of the moves when telling bosses apart', () => {
    expect(keyOfBoss({ ...design, moves: ['mend', 'sweep', 'charge'] }, C)).toBe(keyOfBoss(design, C));
    expect(keyOfBoss({ ...design, weak: 'arm', moves: ['mend', 'sweep', 'charge'] }, C)).not.toBe(keyOfBoss({ ...design, weak: 'arm' }, C));
    expect(keyOfBoss({ ...design, power: 4 }, C)).not.toBe(keyOfBoss(design, C));
  });
});

describe('building', () => {
  it('always holds three different moves: a fourth takes the place of the first', () => {
    expect(toggleMove(['sweep', 'charge', 'mend'], 'mimic', C)).toEqual(['charge', 'mend', 'mimic']);
    expect(toggleMove(['sweep', 'charge', 'mend'], 'charge', C)).toEqual(['sweep', 'mend']);
    expect(toggleMove(['sweep'], 'charge', C)).toEqual(['sweep', 'charge']);
  });

  it('offers the bodies of beaten bosses, and one to begin with', () => {
    expect(bodiesFor(0, STAGES, C)).toEqual([C.bodies[0]]);
    expect(bodiesFor(3, STAGES, C)).toHaveLength(3);
    for (const { boss } of STAGES) expect(C.bodies).toContain(boss.archetypeId);
  });

  it('makes a boss with exactly these moves, and stronger with more power', () => {
    const boss = forgedArchetype(design, ENEMY_MAP, C);
    expect(boss.bossConfig!.phases!.flatMap(({ abilities }) => abilities.map(({ kind }) => kind))).toEqual(design.moves.map((id) => C.moves[id]!.kind));
    expect(boss.id).toBe(design.body);
    const strongest = forgedArchetype({ ...design, power: C.powers.length }, ENEMY_MAP, C);
    expect(strongest.hp).toBeGreaterThan(boss.hp);
    expect(strongest.atk).toBeGreaterThan(boss.atk);
  });

  it('has one weak point, on its own body', () => {
    for (const body of C.bodies) for (const weak of Object.keys(C.weaks)) {
      const { parts = [] } = forgedArchetype({ ...design, body, weak }, ENEMY_MAP, C);
      expect(parts).toHaveLength(1);
      expect((parts[0]!.weakPct ?? 0) > 0 || (parts[0]!.stops ?? []).length > 0).toBe(true);
    }
    expect(forgedArchetype({ ...design, weak: 'arm' }, ENEMY_MAP, C).parts![0]!.stops).toEqual([C.moves['sweep']!.kind]);
  });

  it('has words for all it offers', () => {
    for (const id of Object.keys(C.moves)) expect(t(`forge.move.${id}`)).not.toBe(`forge.move.${id}`);
    for (const id of Object.keys(C.weaks)) expect(t(`forge.weak.${id}`)).not.toBe(`forge.weak.${id}`);
  });
});

describe('beating a built boss', () => {
  const save = createDefaultSaveState(0);

  it('keeps the best time and pays once a day', () => {
    const first = recordForge(save, design, 40, 'd1', C);
    expect(first).toMatchObject({ gems: C.gemsPerPower * 3, best: 40 });
    const again = recordForge(first.saveState, design, 55, 'd1', C);
    expect(again).toMatchObject({ gems: 0, best: 40 });
    expect(recordForge(again.saveState, design, 30, 'd2', C)).toMatchObject({ gems: C.gemsPerPower * 3, best: 30 });
  });

  it('remembers only the last ones', () => {
    let now = save;
    for (const body of C.bodies) for (let power = 1; power <= C.powers.length; power += 1) now = recordForge(now, { ...design, body, power }, 40, 'd1', C).saveState;
    expect(Object.keys(now.forge.beaten)).toHaveLength(C.kept);
    expect(now.forge.beaten[keyOfBoss({ ...design, body: C.bodies.at(-1)!, power: C.powers.length }, C)]).toBe(40);
  });

  it('survives the storage', () => {
    const { saveState } = recordForge({ ...save, forge: { ...save.forge, draft: design } }, design, 40, 'd1', C);
    expect(migrateSaveState(JSON.parse(JSON.stringify(saveState))).forge).toEqual(saveState.forge);
    expect(migrateSaveState({ ...save, forge: { draft: { body: 4 }, beaten: 'x' } }).forge).toEqual({ draft: null, beaten: {}, paidDay: '' });
  });
});
