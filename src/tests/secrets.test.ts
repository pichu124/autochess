import { describe, expect, it } from 'vitest';
import { advanceSecret, recordSecret, secretSpot } from '../core/secrets';
import { rollLootDrop } from '../core/equipment';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { createSeededRng } from '../core/rng';
import type { SecretDefinition, SecretProgress } from '../core/types';
import { ENEMY_MAP, ITEM_RARITIES, ITEM_TEMPLATE_MAP, ITEM_TEMPLATES, STAGES, t } from '../data';
import { bakedUrl } from '../game/art/baked';

const def: SecretDefinition = { metric: 'flawlessCamps', goal: 4, bossId: 'b', itemId: 'i', goldReward: 1, expReward: 1, aggroRadius: 100 };

describe('advanceSecret', () => {
  it('stirs once half way and wakes at the goal', () => {
    let progress: SecretProgress | undefined;
    const news = [1, 2, 3, 4].map((count) => {
      const step = advanceSecret(progress, def, 'flawlessCamps', count);
      progress = step.progress;
      return step.news;
    });
    expect(news).toEqual([null, 'stirs', null, 'wakes']);
    expect(progress).toEqual({ count: 4, stirred: true });
  });

  it('does not stir again after starting over', () => {
    const { progress, news } = advanceSecret({ count: 0, stirred: true }, def, 'flawlessCamps', 2);
    expect(news).toBeNull();
    expect(progress.count).toBe(2);
  });

  it('ignores other deeds and a boss that is already awake', () => {
    expect(advanceSecret(undefined, def, 'goldHeld', 99)).toEqual({ progress: { count: 0 }, news: null });
    const awake = { count: 4, at: { x: 1, y: 2 } };
    expect(advanceSecret(awake, def, 'flawlessCamps', 9)).toEqual({ progress: awake, news: null });
  });
});

describe('secretSpot', () => {
  const map = { width: 1000, height: 1000 };

  it('keeps its distance, stays on the map and avoids what is there', () => {
    for (const from of [{ x: 80, y: 80 }, { x: 500, y: 500 }, { x: 940, y: 960 }]) {
      const spot = secretSpot(from, map, [{ x: 500, y: 200 }], { distance: 320, margin: 120 });
      expect(Math.hypot(spot.x - from.x, spot.y - from.y)).toBeGreaterThan(200);
      expect(Math.min(spot.x, spot.y, 1000 - spot.x, 1000 - spot.y)).toBeGreaterThanOrEqual(120);
    }
    const spot = secretSpot({ x: 500, y: 500 }, map, [{ x: 820, y: 500 }], { distance: 320, margin: 120 });
    expect(spot.x).toBeLessThan(500);
  });
});

describe('secret data', () => {
  it('gives every stage its own boss, deed and prize', () => {
    const secrets = STAGES.map((stage) => stage.secret!);
    for (const key of ['metric', 'bossId', 'itemId'] as const) expect(new Set(secrets.map((secret) => secret[key])).size).toBe(STAGES.length);
    for (const { id, secret: found } of STAGES) {
      const secret = found!;
      expect(ENEMY_MAP[secret.bossId]?.role, id).toBe('boss');
      expect(bakedUrl(`enemy_${secret.bossId}_1`), id).not.toBeNull();
      expect(ITEM_TEMPLATE_MAP[secret.itemId]?.secret, id).toBe(true);
      expect(t(`secret.${id}.riddle`)).not.toBe(`secret.${id}.riddle`);
    }
  });

  it('keeps the prizes out of ordinary loot', () => {
    const rng = createSeededRng(3);
    for (let i = 0; i < 400; i += 1) {
      const { templateId } = rollLootDrop(3, ITEM_TEMPLATES, ITEM_RARITIES, () => 'x', rng);
      expect(ITEM_TEMPLATE_MAP[templateId]!.secret).toBeUndefined();
    }
  });
});

describe('beaten secrets', () => {
  it('are remembered once each and survive a reload', () => {
    const save = recordSecret(recordSecret(createDefaultSaveState(), 'stage_2'), 'stage_2');
    expect(save.secretsBeaten).toEqual(['stage_2']);
    expect(migrateSaveState(JSON.parse(JSON.stringify(save))).secretsBeaten).toEqual(['stage_2']);
    const { secretsBeaten: _, ...old } = save;
    expect(migrateSaveState({ ...old }).secretsBeaten).toEqual([]);
    expect(migrateSaveState({ ...old, secretsBeaten: [3, 'stage_1'] }).secretsBeaten).toEqual(['stage_1']);
  });
});
