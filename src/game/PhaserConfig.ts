import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { ExploreCombatScene } from './scenes/ExploreCombatScene';

export const GAME_WIDTH = 540;
export const GAME_HEIGHT = 960;

export function createPhaserGame(parent: HTMLElement): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#0b101d',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    // The drawings are larger than they appear; mipmaps keep them smooth.
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    // All sound comes from SoundSystem.
    audio: { noAudio: true },
    input: {
      activePointers: 2,
    },
    scene: [BootScene, ExploreCombatScene],
  };

  return new Phaser.Game(config);
}
