import Phaser from 'phaser';
import type { RunSnapshot } from '../../core/types';
import { STAGE_MAP } from '../../data';
import { createArtTextures, createRestOfArt } from '../textures/artTextures';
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
    const resume = this.registry.get('resume') as RunSnapshot | null;
    const place = this.registry.get('place') as string | undefined;
    const { stageId = place ?? 'stage_1', tier = 0 } = resume?.runState ?? {};
    await createArtTextures(this, STAGE_MAP[stageId] ?? STAGE_MAP['stage_1']!);
    // The game may have been torn down while the drawings were decoding.
    if (!this.sys.isActive()) return;
    generateProceduralTextures(this);
    this.scene.start('ExploreCombatScene', { stageId, tier, resume });
    await createRestOfArt(this);
    if (this.game.isRunning) generateProceduralTextures(this);
  }
}
