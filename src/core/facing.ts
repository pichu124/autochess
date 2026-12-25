/** Which way a drawing looks: 1 = right (how all art is drawn), -1 = mirrored. */
export type Facing = 1 | -1;

/** Moves shorter than `deadZone` sideways keep the current side, so sprites do not flicker. */
export function turnToward(current: Facing, dx: number, deadZone: number): Facing {
  if (Math.abs(dx) <= deadZone) return current;
  return dx > 0 ? 1 : -1;
}
