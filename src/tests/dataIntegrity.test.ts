import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  ACTIVE_SKILLS,
  COMMANDERS,
  ENEMY_ARCHETYPES,
  ENEMY_MAP,
  ITEM_RARITIES,
  ITEM_TEMPLATES,
  PASSIVE_TALENTS,
  PROGRESSION_CONFIG,
  RARITY_LIST,
  STAGES,
  SUMMON_MAP,
  SYNERGIES,
  SYNERGY_MAP,
  UNITS,
  vi,
} from '../data';
import { ASSET_MANIFEST } from '../game/textures/assetManifest';

function assertHasI18nKey(key: string): void {
  expect(vi as Record<string, string>, `Missing i18n key: ${key}`).toHaveProperty(key);
}

describe('data integrity & architectural rules', () => {
  it('defines 28 units of every cost, and enough of each trait to reach its last threshold', () => {
    expect(UNITS).toHaveLength(28);
    expect(new Set(UNITS.map((u) => u.id)).size).toBe(28);
    for (const cost of [1, 2, 3]) expect(UNITS.filter((u) => u.cost === cost).length).toBeGreaterThanOrEqual(4);
    expect(UNITS.filter((u) => u.cost === 4)).toHaveLength(4);
    expect(UNITS.filter((u) => u.cost === 5)).toHaveLength(4);

    for (const { id, thresholds } of SYNERGIES) {
      const count = UNITS.filter((u) => ([...u.origins, ...u.classes] as string[]).includes(id)).length;
      expect(count, id).toBeGreaterThanOrEqual(thresholds.at(-1)!.count);
    }

    for (const unit of UNITS) {
      for (const trait of [...unit.origins, ...unit.classes]) expect(SYNERGY_MAP[trait], trait).toBeDefined();
      assertHasI18nKey(unit.nameKey);
      assertHasI18nKey(unit.ultimate.nameKey);
      assertHasI18nKey(unit.ultimate.descriptionKey);
      if (unit.ultimate.effect === 'summon') {
        const summon = SUMMON_MAP[unit.ultimate.summonId!];
        expect(summon, unit.id).toBeDefined();
        assertHasI18nKey(summon!.nameKey);
      }
    }
  });

  it('defines 5 origins and 5 classes whose thresholds start at 2', () => {
    expect(SYNERGIES.filter((s) => s.kind === 'origin')).toHaveLength(5);
    expect(SYNERGIES.filter((s) => s.kind === 'class')).toHaveLength(5);

    for (const syn of SYNERGIES) {
      const counts = syn.thresholds.map((th) => th.count);
      expect(counts[0]).toBe(2);
      expect(counts).toEqual([...counts].sort((x, y) => x - y));
      assertHasI18nKey(syn.nameKey);
      assertHasI18nKey(syn.descriptionKey);
      for (const th of syn.thresholds) {
        assertHasI18nKey(th.labelKey);
      }
    }
  });

  it('defines active skills of the first Commander and passive talents with valid i18n keys', () => {
    expect(COMMANDERS[0]!.skills).toEqual([
      'rally_heal',
      'attack_order',
      'loot_vortex',
      'meteor_strike',
    ]);
    for (const skill of ACTIVE_SKILLS) {
      assertHasI18nKey(skill.nameKey);
      assertHasI18nKey(skill.descriptionKey);
    }
    expect(PASSIVE_TALENTS.length).toBeGreaterThanOrEqual(4);
    for (const talent of PASSIVE_TALENTS) {
      assertHasI18nKey(talent.nameKey);
      assertHasI18nKey(talent.descriptionKey);
    }
  });

  it('defines 12 base equipment templates (4 weapon, 4 armor, 4 accessory) and 6 rarities', () => {
    const common = ITEM_TEMPLATES.filter((t) => !t.secret);
    expect(common).toHaveLength(12);
    expect(common.filter((t) => t.slot === 'weapon')).toHaveLength(4);
    expect(common.filter((t) => t.slot === 'armor')).toHaveLength(4);
    expect(common.filter((t) => t.slot === 'accessory')).toHaveLength(4);
    for (const tpl of ITEM_TEMPLATES) {
      assertHasI18nKey(tpl.nameKey);
    }

    expect(RARITY_LIST).toHaveLength(6);
    for (const rarity of RARITY_LIST) {
      assertHasI18nKey(ITEM_RARITIES[rarity].nameKey);
    }
  });

  it('defines 8 playable stages with exact camp, chest, and boss counts', () => {
    expect(STAGES).toHaveLength(8);

    const stage1 = STAGES[0]!;
    expect(stage1.id).toBe('stage_1');
    expect(stage1.camps).toHaveLength(4);
    expect(stage1.chests).toHaveLength(3);
    expect(stage1.boss.archetypeId).toBe('boss_mist_treant');

    const stage2 = STAGES[1]!;
    expect(stage2.id).toBe('stage_2');
    expect(stage2.camps).toHaveLength(5);
    expect(stage2.chests).toHaveLength(4);
    expect(stage2.boss.archetypeId).toBe('boss_ruin_warden');
    expect(ENEMY_MAP[stage2.boss.archetypeId]?.bossConfig?.slamRadius).toBeGreaterThan(0);

    const stage3 = STAGES[2]!;
    expect(stage3.id).toBe('stage_3');
    expect(stage3.camps).toHaveLength(6);
    expect(stage3.chests).toHaveLength(5);
    expect(stage3.boss.archetypeId).toBe('boss_crystal_dragon');

    const stage4 = STAGES[3]!;
    expect(stage4.siege).toBeDefined();
    expect(stage4.camps).toHaveLength(6);
    expect(stage4.boss.archetypeId).toBe('boss_frost_giant');

    const stage5 = STAGES[4]!;
    expect(stage5.islands).toBeDefined();
    expect(stage5.camps).toHaveLength(6);
    expect(stage5.chests).toHaveLength(7);
    expect(stage5.boss.archetypeId).toBe('boss_storm_lord');

    for (const stage of STAGES) {
      assertHasI18nKey(stage.nameKey);
      assertHasI18nKey(stage.descriptionKey);
      expect(ENEMY_MAP[stage.boss.archetypeId]).toBeDefined();
      for (const camp of stage.camps) {
        for (const spawn of camp.enemies) {
          expect(ENEMY_MAP[spawn.archetypeId]).toBeDefined();
        }
      }
    }

    for (const enemy of ENEMY_ARCHETYPES) {
      assertHasI18nKey(enemy.nameKey);
    }
    for (const draft of PROGRESSION_CONFIG.draftUpgrades) {
      assertHasI18nKey(draft.nameKey);
      assertHasI18nKey(draft.descriptionKey);
    }
  });

  it('registers unique texture keys in the asset manifest', () => {
    const keys = ASSET_MANIFEST.map((entry) => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('enforces zero Phaser imports inside src/core/', () => {
    const coreDir = resolve(process.cwd(), 'src/core');
    const files = readdirSync(coreDir).filter((file) => file.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const content = readFileSync(join(coreDir, file), 'utf-8');
      expect(content, `${file} must not import phaser`).not.toMatch(/from\s+['"]phaser['"]/i);
      expect(content, `${file} must not require phaser`).not.toMatch(/require\(['"]phaser['"]\)/i);
    }
  });
});
