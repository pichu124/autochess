import Phaser from 'phaser';
import { createArtTextures } from '../textures/artTextures';
import { ASSET_MANIFEST } from '../textures/assetManifest';
import { generateProceduralTextures } from '../textures/ProceduralTextureGenerator';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    for (const entry of ASSET_MANIFEST) {
      if (!entry.externalPath) continue;
      if (entry.frameWidth && entry.frameHeight) {
        this.load.spritesheet(entry.key, entry.externalPath, {
          frameWidth: entry.frameWidth,
          frameHeight: entry.frameHeight,
        });
      } else {
        this.load.image(entry.key, entry.externalPath);
      }
    }
  }

  create(): void {
    void this.prepareTextures();
  }

  private async prepareTextures(): Promise<void> {
    await createArtTextures(this);
    // The game may have been torn down while the drawings were decoding.
    if (!this.sys.isActive()) return;
    generateProceduralTextures(this);
    this.scene.start('ExploreCombatScene', { stageId: 'stage_1' });
  }
}
