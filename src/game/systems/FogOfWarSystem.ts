import Phaser from 'phaser';
import {
  createFogGrid,
  getFogExploredPercent,
  getFogTileStateAtWorldPos,
  lightFogArea,
  packFog,
  unpackFog,
  revealFogAtWorldPos,
  type FogGrid,
} from '../../core/fog';

const FOG_TEXTURE_KEY = 'fog_of_war_overlay';

export class FogOfWarSystem {
  private readonly scene: Phaser.Scene;
  private readonly grid: FogGrid;
  private readonly visionRadiusTiles: number;
  private readonly canvasTexture: Phaser.Textures.CanvasTexture;
  private readonly overlayImage: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    mapWidth: number,
    mapHeight: number,
    tileSize: number,
    visionRadiusTiles = 4.6,
  ) {
    this.scene = scene;
    this.grid = createFogGrid(mapWidth, mapHeight, tileSize);
    this.visionRadiusTiles = visionRadiusTiles;

    if (scene.textures.exists(FOG_TEXTURE_KEY)) {
      scene.textures.remove(FOG_TEXTURE_KEY);
    }

    const created = scene.textures.createCanvas(FOG_TEXTURE_KEY, this.grid.cols, this.grid.rows);
    if (!created) {
      throw new Error('Failed to create FogOfWar CanvasTexture');
    }
    this.canvasTexture = created;
    this.canvasTexture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    this.overlayImage = scene.add
      .image(0, 0, FOG_TEXTURE_KEY)
      .setOrigin(0, 0)
      .setDisplaySize(mapWidth, mapHeight)
      .setDepth(60);

    this.redraw();
  }

  private redraw(): void {
    const ctx = this.canvasTexture.getContext();
    const { cols, rows, tiles } = this.grid;
    ctx.clearRect(0, 0, cols, rows);

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const state = tiles[row * cols + col];
        if (state === 2) continue;
        if (state === 1) {
          ctx.fillStyle = 'rgba(24, 38, 66, 0.26)';
        } else {
          ctx.fillStyle = 'rgba(24, 36, 62, 0.93)';
        }
        ctx.fillRect(col, row, 1, 1);
      }
    }

    this.canvasTexture.refresh();
  }

  update(worldX: number, worldY: number): number {
    const changed = revealFogAtWorldPos(this.grid, worldX, worldY, this.visionRadiusTiles);
    if (changed) {
      this.redraw();
    }
    return getFogExploredPercent(this.grid);
  }

  pack(): string {
    return packFog(this.grid);
  }

  unpack(packed: string): void {
    unpackFog(this.grid, packed);
    this.redraw();
  }

  /** Keeps a battlefield in sight, even where the Commander does not stand. */
  lightArea(worldX: number, worldY: number, radius: number): void {
    lightFogArea(this.grid, worldX, worldY, radius);
    this.redraw();
  }

  isVisible(worldX: number, worldY: number): boolean {
    return getFogTileStateAtWorldPos(this.grid, worldX, worldY) === 2;
  }

  isExplored(worldX: number, worldY: number): boolean {
    return getFogTileStateAtWorldPos(this.grid, worldX, worldY) >= 1;
  }

  getExploredPercent(): number {
    return getFogExploredPercent(this.grid);
  }

  destroy(): void {
    this.overlayImage.destroy();
    if (this.scene.textures.exists(FOG_TEXTURE_KEY)) {
      this.scene.textures.remove(FOG_TEXTURE_KEY);
    }
  }
}
