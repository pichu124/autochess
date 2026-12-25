import { describe, expect, it } from 'vitest';
import { applyDraftOption, generateDraftOptions } from '../core/progression';
import { NO_RUN_EFFECTS, collectRunEffects } from '../core/runEffects';
import { calculateSynergies } from '../core/synergy';
import type { RunState, UnitInstance } from '../core/types';
import { ACTIVE_SKILLS, PROGRESSION_CONFIG, SYNERGIES, UNITS, UNIT_MAP, vi } from '../data';

const UPGRADES = PROGRESSION_CONFIG.draftUpgrades;
const CARDS = UPGRADES.filter((upgrade) => upgrade.kind === 'run_effect');

function squadOf(trait: string, count: number): UnitInstance[] {
  return UNITS.filter((unit) => (unit.origins as string[]).includes(trait))
    .slice(0, count)
    .map((unit) => ({ instanceId: unit.id, definitionId: unit.id, star: 1, deployed: true }));
}

const statuses = (roster: UnitInstance[]) => calculateSynergies(roster, UNIT_MAP, SYNERGIES);

describe('collectRunEffects', () => {
  it('has no effects without cards or synergies', () => {
    expect(collectRunEffects({}, UPGRADES, statuses([]), SYNERGIES)).toEqual(NO_RUN_EFFECTS);
  });

  it('adds up repeated picks of one card', () => {
    const card = CARDS.find((entry) => entry.effects?.meteorBurnPct)!;
    const once = collectRunEffects({ [card.id]: 1 }, UPGRADES, [], SYNERGIES).meteorBurnPct;
    const twice = collectRunEffects({ [card.id]: 2 }, UPGRADES, [], SYNERGIES).meteorBurnPct;
    expect(once).toBeGreaterThan(0);
    expect(twice).toBe(once * 2);
  });

  it('makes crits bounce with four Hư Không units, not with two', () => {
    const bounce = (count: number) =>
      collectRunEffects({}, UPGRADES, statuses(squadOf('hu_khong', count)), SYNERGIES).critBouncePct;
    expect(squadOf('hu_khong', 4)).toHaveLength(4);
    expect(bounce(2)).toBe(0);
    expect(bounce(4)).toBeGreaterThan(0);
  });
});

describe('play-changing draft cards', () => {
  it('are all described and stop appearing once maxed', () => {
    expect(CARDS.length).toBeGreaterThanOrEqual(6);
    const texts = vi as Record<string, string>;
    for (const card of CARDS) {
      expect(texts[card.nameKey], card.nameKey).toBeTruthy();
      expect(texts[card.descriptionKey], card.descriptionKey).toBeTruthy();
      expect(Object.keys(card.effects ?? {}).every((key) => key in NO_RUN_EFFECTS)).toBe(true);
    }
    expect(texts['draft.kind.run_effect']).toBeTruthy();

    const only = { ...PROGRESSION_CONFIG, draftUpgrades: [CARDS[0]!] };
    let run = { draftPickCounts: {}, maxSquadSlots: 3 } as unknown as RunState;
    for (let i = 0; i < CARDS[0]!.maxPicks; i += 1) {
      const [option] = generateDraftOptions(run, ACTIVE_SKILLS, only);
      expect(option?.upgradeId).toBe(CARDS[0]!.id);
      run = applyDraftOption(run, option!);
    }
    expect(generateDraftOptions(run, ACTIVE_SKILLS, only)).toEqual([]);
  });
});
