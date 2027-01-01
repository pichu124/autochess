import { describe, expect, it } from 'vitest';
import { bossHold, stayOutside } from '../core/bossHold';
import { NEWCOMER_CONFIG, STAGE_MAP } from '../data';

const config = NEWCOMER_CONFIG.bossHold;

describe('the boss of an early stage', () => {
  it('waits until enough camps are cleared', () => {
    expect(bossHold('stage_1', 0, false, config)).toEqual({ done: 0, need: config.camps });
    expect(bossHold('stage_1', config.camps - 1, false, config)).toEqual({ done: config.camps - 1, need: config.camps });
    expect(bossHold('stage_1', config.camps, false, config)).toBeNull();
  });

  it('is open to somebody who beat it before, and on later stages', () => {
    expect(bossHold('stage_1', 0, true, config)).toBeNull();
    expect(bossHold('stage_5', 0, false, config)).toBeNull();
  });

  it('asks for no more camps than there are', () => {
    for (const id of config.stages) expect(STAGE_MAP[id]!.camps.length).toBeGreaterThanOrEqual(config.camps);
  });

  it('keeps the Commander at the edge of the ring', () => {
    const ring = { x: 100, y: 100, radius: 50 };
    expect(stayOutside({ x: 100, y: 160 }, ring)).toEqual({ x: 100, y: 160 });
    expect(stayOutside({ x: 100, y: 140 }, ring)).toEqual({ x: 100, y: 151 });
    expect(stayOutside({ x: 100, y: 100 }, ring).y).toBeGreaterThan(150);
  });
});
