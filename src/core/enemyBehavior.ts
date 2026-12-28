interface Point {
  readonly x: number;
  readonly y: number;
}

/** How far to the side a blow may come from and still meet the shield; 0 would be exactly from the side. */
const SHIELD_ARC = 0.3;

/** Whether a shield bearer turned toward `facing` catches a blow that comes from `attacker`. */
export function blocksFromFront(bearer: Point, facing: Point, attacker: Point): boolean {
  const ahead = Math.hypot(facing.x - bearer.x, facing.y - bearer.y);
  const away = Math.hypot(attacker.x - bearer.x, attacker.y - bearer.y);
  if (ahead === 0 || away === 0) return true;
  const dot = (facing.x - bearer.x) * (attacker.x - bearer.x) + (facing.y - bearer.y) * (attacker.y - bearer.y);
  return dot / (ahead * away) > SHIELD_ARC;
}

/** The friend in reach that misses the largest share of its health; null when nobody needs help. Healers do not mend themselves. */
export function pickHealTarget<T extends Point & { hp: number; maxHp: number }>(
  healer: Point,
  friends: readonly T[],
  range: number,
): T | null {
  let best: T | null = null;
  for (const friend of friends) {
    const share = friend.hp / friend.maxHp;
    if (friend === healer || friend.hp <= 0 || share >= 1 || Math.hypot(friend.x - healer.x, friend.y - healer.y) > range) continue;
    if (!best || share < best.hp / best.maxHp) best = friend;
  }
  return best;
}
