import type Phaser from 'phaser';

/** Phaser reads its limit once, at the start. With one in place, the time it waits can change while the game runs. */
export const LIMITABLE: Phaser.Types.Core.FPSConfig = { limit: 1000 };

/** Sets the shortest time between two pictures. */
export function setFrameInterval(game: Phaser.Game, ms: number): void {
  (game.loop as unknown as { _limitRate: number })._limitRate = ms;
}
