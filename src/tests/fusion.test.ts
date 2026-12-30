import { describe, expect, it } from 'vitest';
import { canFuse, fuse, fusionMates, fusionModifiers } from '../core/fusion';
import { resolveStarUpMerges } from '../core/shop';
import { calculateSynergies } from '../core/synergy';
import type { StarLevel, UnitInstance } from '../core/types';
import { UNION_CONFIG as C, SYNERGIES, UNIT_MAP } from '../data';

const unit = (instanceId: string, definitionId: string, star: StarLevel = 2, more: Partial<UnitInstance> = {}): UnitInstance => ({ instanceId, definitionId, star, deployed: true, ...more });
const roster = [unit('a', 'frost_oracle', 2, { gridCol: 1, gridRow: 2, gear: ['g1'] }), unit('b', 'forge_smith', 2, { gear: ['g2', 'g3'] }), unit('c', 'frost_oracle'), unit('d', 'steel_gunner', 1)];

describe('fusing two heroes', () => {
  it('takes two different ones of two stars', () => {
    expect(canFuse(roster[0]!, roster[1]!, C)).toBe(true);
    expect(canFuse(roster[0]!, roster[2]!, C)).toBe(false);
    expect(canFuse(roster[0]!, roster[3]!, C)).toBe(false);
    expect(canFuse({ ...roster[0]!, fused: 'steel_gunner' }, roster[1]!, C)).toBe(false);
    expect(fusionMates(roster, 'a', C).map(({ instanceId }) => instanceId)).toEqual(['b']);
  });

  it('keeps the place of the first and the skill of the second, and gives back gear that does not fit', () => {
    const done = fuse(roster, 'a', 'b', 2, C)!;
    expect(done.roster.map(({ instanceId }) => instanceId)).toEqual(['a', 'c', 'd']);
    expect(done.roster[0]).toMatchObject({ definitionId: 'frost_oracle', fused: 'forge_smith', gridCol: 1, gridRow: 2, star: 2, gear: ['g1', 'g2'] });
    expect(done.spareGear).toEqual(['g3']);
    expect(fuse(roster, 'a', 'c', 2, C)).toBeNull();
    expect(fuse(roster, 'a', 'nobody', 2, C)).toBeNull();
  });

  it('stands on the field when one of the two did', () => {
    const mixed = [unit('a', 'frost_oracle', 2, { deployed: false }), unit('b', 'forge_smith', 2, { gridCol: 3, gridRow: 0 })];
    expect(fuse(mixed, 'a', 'b', 2, C)!.roster[0]).toMatchObject({ deployed: true, gridCol: 3, gridRow: 0 });
  });

  it('counts for the families of both', () => {
    const [one] = fuse(roster, 'a', 'b', 2, C)!.roster;
    const present = calculateSynergies([one!], UNIT_MAP, SYNERGIES).filter(({ count }) => count > 0).map(({ id }) => id);
    for (const id of ['frost_oracle', 'forge_smith']) for (const trait of [...UNIT_MAP[id]!.origins, ...UNIT_MAP[id]!.classes]) expect(present).toContain(trait);
  });

  it('is stronger than one hero, and stays fused at three stars', () => {
    expect(fusionModifiers({ ...roster[0]!, fused: 'forge_smith' }, C)).toEqual(C.modifiers);
    expect(fusionModifiers(roster[0]!, C)).toEqual({});
    const three = [unit('x', 'frost_oracle'), unit('y', 'frost_oracle', 2, { deployed: false, fused: 'forge_smith' }), unit('z', 'frost_oracle')];
    expect(resolveStarUpMerges(three).roster).toMatchObject([{ star: 3, fused: 'forge_smith' }]);
  });
});
