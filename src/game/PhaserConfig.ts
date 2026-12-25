import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, chooseRenderScale } from './renderScale';
import { BootScene } from './scenes/BootScene';
import { ExploreCombatScene } from './scenes/ExploreCombatScene';

export function createPhaserGame(parent: HTMLElement, sharp: boolean): Phaser.Game {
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
    // All sound comes from SoundSystem.
    audio: { noAudio: true },
    input: {
      activePointers: 2,
    },
    scene: [BootScene, ExploreCombatScene],
  };

  return new Phaser.Game(config);
}
