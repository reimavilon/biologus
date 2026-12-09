import Phaser from 'phaser';
import { BALANCE } from '@biologus/shared';

interface PlanktonItem {
  image: Phaser.GameObjects.Image;
  velocityX: number;
  velocityY: number;
}

export class PlanktonField {
  private readonly items: PlanktonItem[][] = BALANCE.background.plankton.layers.map(() => []);
  private readonly activeCounts: number[] = BALANCE.background.plankton.layers.map(() => 0);

  constructor(private readonly scene: Phaser.Scene) {
    this.resize();
  }

  resize(): void {
    const camera = this.scene.cameras.main;
    const viewArea = camera.width / camera.zoom * (camera.height / camera.zoom);
    const layers = BALANCE.background.plankton.layers;

    for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
      const layer = layers[layerIndex];
      const items = this.items[layerIndex];
      const previousCount = this.activeCounts[layerIndex];
      const nextCount = Math.ceil(viewArea * layer.densityPerMillion / 1_000_000);

      while (items.length < nextCount) {
        const image = this.scene.add.image(0, 0, 'decor-0')
          .setScrollFactor(layer.parallax)
          .setDepth(layer.depth);
        items.push({ image, velocityX: 0, velocityY: 0 });
      }

      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        const active = index < nextCount;
        item.image.setActive(active).setVisible(active);
        if (active && index >= previousCount) {
          this.reset(item, layerIndex);
        }
      }
      this.activeCounts[layerIndex] = nextCount;
    }
  }

  update(deltaMs: number): void {
    const deltaSeconds = deltaMs / 1000;
    const camera = this.scene.cameras.main;
    const layers = BALANCE.background.plankton.layers;
    const padding = BALANCE.background.plankton.wrapPadding;

    for (let layerIndex = 0; layerIndex < layers.length; layerIndex += 1) {
      const layer = layers[layerIndex];
      const items = this.items[layerIndex];
      const count = this.activeCounts[layerIndex];
      const left = camera.scrollX * layer.parallax - padding;
      const top = camera.scrollY * layer.parallax - padding;
      const width = camera.width / camera.zoom + padding * 2;
      const height = camera.height / camera.zoom + padding * 2;
      const right = left + width;
      const bottom = top + height;

      for (let index = 0; index < count; index += 1) {
        const item = items[index];
        const image = item.image;
        image.x += item.velocityX * deltaSeconds;
        image.y += item.velocityY * deltaSeconds;
        if (image.x < left) {
          image.x = left + Phaser.Math.Wrap(image.x - left, 0, width);
        } else if (image.x > right) {
          image.x = left + Phaser.Math.Wrap(image.x - left, 0, width);
        }
        if (image.y < top) {
          image.y = top + Phaser.Math.Wrap(image.y - top, 0, height);
        } else if (image.y > bottom) {
          image.y = top + Phaser.Math.Wrap(image.y - top, 0, height);
        }
      }
    }
  }

  private reset(item: PlanktonItem, layerIndex: number): void {
    const layer = BALANCE.background.plankton.layers[layerIndex];
    const assets = BALANCE.background.plankton.assets;
    const assetIndex = Math.floor(Math.random() * assets.length);
    const image = item.image;
    image.setTexture(`decor-${assetIndex}`);
    const size = layer.minSize + Math.random() * (layer.maxSize - layer.minSize);
    image.setScale(size / Math.max(image.width, image.height));
    image.setRotation(Math.random() * Math.PI * 2);
    image.setAlpha(layer.minAlpha + Math.random() * (layer.maxAlpha - layer.minAlpha));

    const camera = this.scene.cameras.main;
    const padding = BALANCE.background.plankton.wrapPadding;
    const left = camera.scrollX * layer.parallax - padding;
    const top = camera.scrollY * layer.parallax - padding;
    const width = camera.width / camera.zoom + padding * 2;
    const height = camera.height / camera.zoom + padding * 2;
    image.setPosition(left + Math.random() * width, top + Math.random() * height);

    const direction = Math.random() * Math.PI * 2;
    const speed = layer.driftMin + Math.random() * (layer.driftMax - layer.driftMin);
    item.velocityX = Math.cos(direction) * speed;
    item.velocityY = Math.sin(direction) * speed;
  }
}
