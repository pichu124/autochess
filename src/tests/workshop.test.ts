import { describe, expect, it } from 'vitest';
import { createDefaultSaveState, migrateSaveState } from '../core/saveManager';
import { cellsOf, clearCell, decodeMap, encodeMap, isPlayable, mapStage, newMap, placePiece, recordMap } from '../core/workshop';
import type { WorkshopMap } from '../core/types';
import { ENEMY_MAP, STAGE_MAP, WORKSHOP_CONFIG as config } from '../data';

const at = (col: number, row: number) => row * config.cols + col;
const build = (...pieces: Array<[string, number]>): WorkshopMap =>
  pieces.reduce<WorkshopMap>((map, [piece, cell]) => placePiece(map, piece, cell, config) ?? map, newMap(config));
const full = build(['slimes', at(0, 6)], ['golems', at(3, 6)], ['wolves', at(0, 3)], ['chest', at(5, 5)], ['shrine', at(5, 2)]);

describe('placing', () => {
  it('starts with only a boss, which is not enough to play', () => {
    const map = newMap(config);
    expect(cellsOf(map)).toEqual({ [map.bossCell]: 'boss' });
    expect(isPlayable(map)).toBe(false);
    expect(isPlayable(full)).toBe(true);
  });

  it('keeps fights apart, and out of the row where the player starts', () => {
    expect(placePiece(full, 'crabs', at(1, 5), config)).toBeNull();
    expect(placePiece(full, 'crabs', at(3, 4), config)).not.toBeNull();
    expect(placePiece(full, 'crabs', at(5, 7), config)).toBeNull();
    expect(placePiece(full, 'boss', at(1, 4), config)).toBeNull();
  });

  it('puts nothing on a taken place', () => {
    expect(placePiece(full, 'shrine', at(5, 5), config)).toBeNull();
    expect(placePiece(full, 'chest', full.bossCell, config)).toBeNull();
  });

  it('moves the only boss there is', () => {
    const moved = placePiece(full, 'boss', at(4, 0), config)!;
    expect(cellsOf(moved)[at(4, 0)]).toBe('boss');
    expect(Object.values(cellsOf(moved)).filter((piece) => piece === 'boss')).toHaveLength(1);
  });

  it('stops at the most a map may hold', () => {
    const chests = build(...Array.from({ length: config.maxChests }, (_, col): [string, number] => ['chest', at(col, 7)]));
    expect(placePiece(chests, 'chest', at(5, 7), config)).toBeNull();
  });

  it('clears a place, but never the boss', () => {
    expect(cellsOf(clearCell(full, at(5, 5)))[at(5, 5)]).toBeUndefined();
    expect(clearCell(full, full.bossCell)).toEqual(full);
  });
});

describe('codes', () => {
  it('bring the same map back, even out of a message', () => {
    const styled = { ...full, place: 3, strength: 2, boss: 4 };
    const code = encodeMap(styled, config);
    expect(decodeMap(`Chơi thử màn này nhé: ${code.toLowerCase()}!`, config)).toEqual(styled);
  });

  it('are refused with a wrong letter', () => {
    const code = encodeMap(full, config);
    expect(decodeMap(code.replace(/.$/, (last) => (last === '3' ? '4' : '3')), config)).toBeNull();
  });

  it('are refused when the map breaks the rules', () => {
    const crowded = { ...full, items: [...full.items, { piece: 'crabs', cell: at(1, 5) }] };
    expect(decodeMap(encodeMap(crowded, config), config)).toBeNull();
  });
});

describe('mapStage', () => {
  const stage = mapStage(full, config, STAGE_MAP);

  it('puts the weaker camps near the start', () => {
    expect(stage.camps.map(({ y }) => y)).toEqual([...stage.camps.map(({ y }) => y)].sort((a, b) => b - a));
    expect(new Set(stage.camps.map(({ id }) => id)).size).toBe(3);
  });

  it('gives nothing that could be collected again and again', () => {
    expect(stage.camps.every(({ lootChance }) => lootChance === 0)).toBe(true);
    expect(stage.chests.every(({ guaranteedItem }) => !guaranteedItem)).toBe(true);
    expect(config.packs.flatMap(({ enemies }) => enemies).every(({ archetypeId }) => !ENEMY_MAP[archetypeId]!.dropMinRarity)).toBe(true);
  });

  it('leaves the special ground of the place behind', () => {
    for (let place = 0; place < config.places.length; place += 1) {
      const made = mapStage({ ...full, place }, config, STAGE_MAP);
      expect([made.siege, made.islands, made.tide, made.secret, made.wind]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    }
  });

  it('never starts the player inside a fight', () => {
    const near = mapStage(build(['slimes', at(2, 6)], ['wolves', at(4, 6)]), config, STAGE_MAP);
    for (const camp of [...near.camps, near.boss]) {
      expect(Math.hypot(camp.x - near.spawnPoint.x, camp.y - near.spawnPoint.y)).toBeGreaterThan(camp.aggroRadius + 60);
    }
  });

  it('knows every foe and boss', () => {
    for (const id of [...config.bosses, ...config.packs.flatMap(({ enemies }) => enemies.map((enemy) => enemy.archetypeId))]) expect(ENEMY_MAP[id]).toBeDefined();
  });
});

describe('recordMap', () => {
  const code = encodeMap(full, config);
  const save = createDefaultSaveState();

  it('counts tries and wins, the last played first', () => {
    const other = encodeMap({ ...full, boss: 2 }, config);
    const next = recordMap(recordMap(recordMap(save, code, false, config), other, false, config), code, true, config);
    expect(next.workshop.maps).toEqual([{ code, tries: 2, wins: 1 }, { code: other, tries: 1, wins: 0 }]);
  });

  it('survives saving', () => {
    const next = recordMap({ ...save, workshop: { ...save.workshop, draft: code } }, code, true, config);
    expect(migrateSaveState(JSON.parse(JSON.stringify(next))).workshop).toEqual({ draft: code, maps: [{ code, tries: 1, wins: 1 }] });
    expect(migrateSaveState({ workshop: { draft: 5, maps: [{}, 3] } }).workshop).toEqual({ draft: null, maps: [] });
  });
});
