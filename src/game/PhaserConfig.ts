import Phaser from 'phaser';
import type { RunSnapshot } from '../core/types';
import { GAME_HEIGHT, GAME_WIDTH, chooseRenderScale } from './renderScale';
import { LIMITABLE } from './framePace';
import { BootScene } from './scenes/BootScene';
import { ExploreCombatScene } from './scenes/ExploreCombatScene';
import { MomentRecorder } from './systems/MomentRecorder';
import { PerfMeter } from './systems/PerfMeter';

export function createPhaserGame(parent: HTMLElement, sharp: boolean, resume: RunSnapshot | null = null, place?: string): Phaser.Game {
  const scale = chooseRenderScale(parent, sharp);
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH * scale,
    height: GAME_HEIGHT * scale,
    backgroundColor: '#070d16',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH * scale,
      height: GAME_HEIGHT * scale,
    },
    // The drawings are larger than they appear; mipmaps keep them smooth.
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    fps: LIMITABLE,
    // All sound comes from SoundSystem.
    audio: { noAudio: true },
    input: {
      activePointers: 3,
    },
    callbacks: { preBoot: (game) => game.registry.set({ resume, place }) },
    scene: [BootScene, ExploreCombatScene],
  };

  const game = new Phaser.Game(config);
  // The balance lab (tools/balance) steps the game by hand.
  if (import.meta.env.DEV) Object.assign(window, { __g: game });
  const meter = new PerfMeter(game);
  const moments = new MomentRecorder(game);
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    meter.destroy();
    moments.destroy();
  });
  return game;
}
