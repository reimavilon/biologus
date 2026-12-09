import Phaser from 'phaser';
import { BALANCE } from '@biologus/shared';

interface PlanktonItem {
  image: Phaser.GameObjects.Image;
  velocityX: number;
  velocityY: number;
  baseScale: number;
}

export class PlanktonField {
  private readonly items: PlanktonItem[][] = BALANCE.background.plankton.layers.map(() => []);
  private readonly activeCounts: number[] = BALANCE.background.plankton.layers.map(() => 0);
  private cameraScrollX = 0;
  private cameraScrollY = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.resize();
    this.cameraScrollX = scene.cameras.main.scrollX;
    this.cameraScrollY = scene.cameras.main.scrollY;
  }

  resize(): void {
    const camera = this.scene.cameras.main;
    const viewArea = camera.width / camera.zoom * (camera.height / camera.zoom);
    const layers = BALANCE.background.plankton.layers;

    for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
      const items = this.items[layerIndex];
      const nextCount = Math.ceil(viewArea * layers[layerIndex].densityPerMillion / 1_000_000);
      while (items.length < nextCount) {
        const image = this.scene.add.image(0, 0, 'decor-0')
          .setScrollFactor(0)
          .setDepth(layers[layerIndex].depth);
        items.push({ image, velocityX: 0, velocityY: 0, baseScale: 1 });
      }
      for (let index = 0; index < items.length; index += 1) {
        const active = index < nextCount;
        items[index].image.setActive(active).setVisible(active);
        if (active) {
          this.reset(items[index], layerIndex);
        }
      }
      this.activeCounts[layerIndex] = nextCount;
    }
    this.cameraScrollX = camera.scrollX;
    this.cameraScrollY = camera.scrollY;
  }

  update(deltaMs: number): void {
    const deltaSeconds = deltaMs / 1000;
    const camera = this.scene.cameras.main;
    const cameraDeltaX = camera.scrollX - this.cameraScrollX;
    const cameraDeltaY = camera.scrollY - this.cameraScrollY;
    const padding = BALANCE.background.plankton.wrapPadding * camera.zoom;
    const wrapWidth = camera.width + padding * 2;
    const wrapHeight = camera.height + padding * 2;

    for (let layerIndex = 0; layerIndex < BALANCE.background.plankton.layers.length; layerIndex += 1) {
      const layer = BALANCE.background.plankton.layers[layerIndex];
      const items = this.items[layerIndex];
      for (let index = 0; index < this.activeCounts[layerIndex]; index += 1) {
        const item = items[index];
        const image = item.image;
        image.x += item.velocityX * camera.zoom * deltaSeconds - cameraDeltaX * layer.parallax * camera.zoom;
        image.y += item.velocityY * camera.zoom * deltaSeconds - cameraDeltaY * layer.parallax * camera.zoom;
        if (image.x < -padding || image.x > camera.width + padding) {
          image.x = Phaser.Math.Wrap(image.x + padding, 0, wrapWidth) - padding;
        }
        if (image.y < -padding || image.y > camera.height + padding) {
          image.y = Phaser.Math.Wrap(image.y + padding, 0, wrapHeight) - padding;
        }
      }
    }
    this.cameraScrollX = camera.scrollX;
    this.cameraScrollY = camera.scrollY;
  }

  private reset(item: PlanktonItem, layerIndex: number): void {
    const layer = BALANCE.background.plankton.layers[layerIndex];
    const assets = BALANCE.background.plankton.assets;
    const image = item.image;
    image.setTexture(`decor-${Math.floor(Math.random() * assets.length)}`);
    const size = layer.minSize + Math.random() * (layer.maxSize - layer.minSize);
    item.baseScale = size / Math.max(image.width, image.height);
    const camera = this.scene.cameras.main;
    image.setScale(item.baseScale * camera.zoom);
    image.setRotation(Math.random() * Math.PI * 2);
    image.setAlpha(layer.minAlpha + Math.random() * (layer.maxAlpha - layer.minAlpha));
    const padding = BALANCE.background.plankton.wrapPadding * camera.zoom;
    image.setPosition(
      -padding + Math.random() * (camera.width + padding * 2),
      -padding + Math.random() * (camera.height + padding * 2),
    );
    const direction = Math.random() * Math.PI * 2;
    const speed = layer.driftMin + Math.random() * (layer.driftMax - layer.driftMin);
    item.velocityX = Math.cos(direction) * speed;
    item.velocityY = Math.sin(direction) * speed;
  }
}
