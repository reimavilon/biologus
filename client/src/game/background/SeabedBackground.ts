import Phaser from 'phaser';
import { BALANCE } from '@biologus/shared';

const TEXTURE_KEY = 'procedural-seabed';
const TAU = Math.PI * 2;

function createNoiseGrid(size: number, random: Phaser.Math.RandomDataGenerator): Float32Array {
  const values = new Float32Array(size * size);
  for (let index = 0; index < values.length; index += 1) {
    values[index] = random.frac();
  }
  return values;
}

function sampleNoise(grid: Float32Array, gridSize: number, u: number, v: number): number {
  const x = u * gridSize;
  const y = v * gridSize;
  const left = Math.floor(x);
  const top = Math.floor(y);
  const fractionX = x - left;
  const fractionY = y - top;
  const smoothX = fractionX * fractionX * (3 - 2 * fractionX);
  const smoothY = fractionY * fractionY * (3 - 2 * fractionY);
  const x0 = left % gridSize;
  const x1 = (left + 1) % gridSize;
  const y0 = top % gridSize;
  const y1 = (top + 1) % gridSize;
  const topValue = grid[y0 * gridSize + x0]
    + (grid[y0 * gridSize + x1] - grid[y0 * gridSize + x0]) * smoothX;
  const bottomValue = grid[y1 * gridSize + x0]
    + (grid[y1 * gridSize + x1] - grid[y1 * gridSize + x0]) * smoothX;
  return topValue + (bottomValue - topValue) * smoothY;
}

export class SeabedBackground {
  private readonly tile: Phaser.GameObjects.TileSprite;

  constructor(private readonly scene: Phaser.Scene) {
    this.createTexture();
    this.tile = scene.add.tileSprite(0, 0, 1, 1, TEXTURE_KEY)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(BALANCE.background.seabed.depth);
    this.resize();
  }

  resize(): void {
    const { width, height } = this.scene.scale.gameSize;
    this.tile.setSize(width, height);
    this.tile.setTileScale(this.scene.cameras.main.zoom);
    this.update();
  }

  update(): void {
    const camera = this.scene.cameras.main;
    const { parallax } = BALANCE.background.seabed;
    this.tile.tilePositionX = camera.scrollX * camera.zoom * parallax;
    this.tile.tilePositionY = camera.scrollY * camera.zoom * parallax;
  }

  private createTexture(): void {
    const config = BALANCE.background.seabed;
    const size = config.textureSize;
    const texture = this.scene.textures.createCanvas(TEXTURE_KEY, size, size);
    if (!texture) {
      throw new Error('Unable to create procedural seabed texture.');
    }
    const context = texture.getContext();
    const random = new Phaser.Math.RandomDataGenerator(['biologus-seabed']);
    const coarseNoise = createNoiseGrid(config.coarseNoiseGrid, random);
    const fineNoise = createNoiseGrid(config.fineNoiseGrid, random);
    const heights = new Float32Array(size * size);

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const u = x / size;
        const v = y / size;
        const angleX = u * TAU;
        const angleY = v * TAU;
        const warp = Math.sin(angleY * 2 + Math.sin(angleX)) * 0.55
          + Math.cos(angleX * 3 - angleY) * 0.25;
        const dunes = Math.sin(angleX * 2 + angleY + warp) * 0.55
          + Math.sin(angleX * 5 - angleY * 3 + Math.sin(angleY * 2) * 0.4) * 0.22;
        const noise = (sampleNoise(coarseNoise, config.coarseNoiseGrid, u, v) - 0.5) * 0.7
          + (sampleNoise(fineNoise, config.fineNoiseGrid, u, v) - 0.5) * 0.25;
        heights[y * size + x] = dunes + noise;
      }
    }

    const image = context.createImageData(size, size);
    const [baseRed, baseGreen, baseBlue] = config.baseColor;
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const left = heights[y * size + (x + size - 1) % size];
        const right = heights[y * size + (x + 1) % size];
        const top = heights[((y + size - 1) % size) * size + x];
        const bottom = heights[((y + 1) % size) * size + x];
        const height = heights[y * size + x];
        const relief = ((left - right) * 0.9 + (top - bottom) * 1.1) * config.reliefStrength;
        const grain = (random.frac() - 0.5) * config.grainStrength;
        const shade = height * config.heightStrength + relief + grain;
        const offset = (y * size + x) * 4;
        image.data[offset] = Math.max(0, Math.min(255, baseRed + shade));
        image.data[offset + 1] = Math.max(0, Math.min(255, baseGreen + shade));
        image.data[offset + 2] = Math.max(0, Math.min(255, baseBlue + shade * 0.8));
        image.data[offset + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);

    for (let index = 0; index < config.pitCount; index += 1) {
      const radius = random.between(12, 30);
      const rotation = random.frac() * TAU;
      this.drawWrapped(context, random.frac() * size, random.frac() * size, radius, () => {
        context.filter = 'blur(1.5px)';
        const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius);
        gradient.addColorStop(0, 'rgba(31, 58, 53, 0.2)');
        gradient.addColorStop(0.58, 'rgba(58, 76, 61, 0.12)');
        gradient.addColorStop(0.82, 'rgba(177, 163, 111, 0.08)');
        gradient.addColorStop(1, 'rgba(177, 163, 111, 0)');
        context.fillStyle = gradient;
        context.beginPath();
        context.ellipse(0, 0, radius, radius * 0.62, rotation, 0, TAU);
        context.fill();
      });
    }

    for (let index = 0; index < config.stoneCount; index += 1) {
      const radius = config.minStoneRadius
        + random.frac() * (config.maxStoneRadius - config.minStoneRadius);
      const rotation = random.frac() * TAU;
      const radii = Array.from({ length: 9 }, () => 0.78 + random.frac() * 0.28);
      this.drawWrapped(context, random.frac() * size, random.frac() * size, radius * 2, () => {
        context.filter = 'blur(0.7px)';
        context.rotate(rotation);
        context.scale(1, 0.72);
        context.shadowColor = 'rgba(17, 42, 40, 0.38)';
        context.shadowBlur = radius * 0.55;
        context.shadowOffsetX = radius * 0.3;
        context.shadowOffsetY = radius * 0.45;
        const gradient = context.createRadialGradient(
          -radius * 0.35,
          -radius * 0.35,
          radius * 0.08,
          0,
          0,
          radius * 1.2,
        );
        gradient.addColorStop(0, 'rgba(174, 166, 128, 0.72)');
        gradient.addColorStop(0.48, 'rgba(112, 123, 96, 0.68)');
        gradient.addColorStop(1, 'rgba(47, 72, 65, 0.7)');
        context.fillStyle = gradient;
        context.beginPath();
        for (let point = 0; point < radii.length; point += 1) {
          const angle = point / radii.length * TAU;
          const pointRadius = radius * radii[point];
          const x = Math.cos(angle) * pointRadius;
          const y = Math.sin(angle) * pointRadius;
          if (point === 0) {
            context.moveTo(x, y);
          } else {
            context.lineTo(x, y);
          }
        }
        context.closePath();
        context.fill();
      });
    }
    texture.refresh();
  }

  private drawWrapped(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    padding: number,
    draw: () => void,
  ): void {
    const size = BALANCE.background.seabed.textureSize;
    for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        const wrappedX = x + offsetX * size;
        const wrappedY = y + offsetY * size;
        if (wrappedX < -padding || wrappedX > size + padding
          || wrappedY < -padding || wrappedY > size + padding) {
          continue;
        }
        context.save();
        context.translate(wrappedX, wrappedY);
        draw();
        context.restore();
      }
    }
  }
}
