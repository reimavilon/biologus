import Phaser from 'phaser';
import { BALANCE, type Vector2 } from '@biologus/shared';

const TEXTURE_KEY = 'cell-base';

export class Cell extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    Cell.createTexture(scene);
    super(scene, x, y);
    this.add(new Phaser.GameObjects.Sprite(scene, 0, 0, TEXTURE_KEY));
    this.setSize(BALANCE.cell.radius * 2, BALANCE.cell.radius * 2);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(BALANCE.cell.radius);
    body.setCollideWorldBounds(true);
  }

  move(direction: Vector2): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(
      direction.x * BALANCE.cell.speed,
      direction.y * BALANCE.cell.speed,
    );
    if (direction.x !== 0 || direction.y !== 0) {
      this.rotation = Math.atan2(direction.y, direction.x);
    }
  }

  private static createTexture(scene: Phaser.Scene): void {
    if (scene.textures.exists(TEXTURE_KEY)) {
      return;
    }

    const radius = BALANCE.cell.radius;
    const diameter = radius * 2;
    const graphics = scene.add.graphics();
    graphics.fillStyle(0xf6c9a0, 0.95);
    graphics.fillCircle(radius, radius, radius);
    graphics.lineStyle(4, 0xff8f9f, 0.85);
    graphics.strokeCircle(radius, radius, radius - 2);
    graphics.fillStyle(0xff9f68, 0.65);
    graphics.fillCircle(radius * 0.9, radius * 0.9, radius * 0.45);
    graphics.fillStyle(0xffe2ad, 0.55);
    graphics.fillCircle(radius * 1.35, radius * 0.7, radius * 0.18);
    graphics.generateTexture(TEXTURE_KEY, diameter, diameter);
    graphics.destroy();
  }
}
