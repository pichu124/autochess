import { describe, expect, it } from 'vitest';
import { SOUNDS } from '../data';

const files = import.meta.glob<string>('../{game,ui}/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true });

describe('the sounds the game asks for', () => {
  it('all exist', () => {
    const asked = Object.values(files).flatMap((text) => [...text.matchAll(/\bsfx\((?:[^()'\n]*\? )?'(\w+)'(?: : '(\w+)')?/g)].flatMap(([, a, b]) => [a, b]));
    const names = [...new Set(asked.filter((id): id is string => Boolean(id)))];
    expect(names.length).toBeGreaterThan(20);
    expect(names.filter((id) => !(id in SOUNDS))).toEqual([]);
  });
});
