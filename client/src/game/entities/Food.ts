import Phaser from 'phaser';
import { BALANCE } from '@biologus/shared';

const TEXTURE_KEY = 'food-bit';

export class Food extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    Food.createTexture(scene);
    super(scene, x, y, TEXTURE_KEY);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setCircle(BALANCE.food.radius);
  }

  private static createTexture(scene: Phaser.Scene): void {
    if (scene.textures.exists(TEXTURE_KEY)) {
      return;
    }

    const radius = BALANCE.food.radius;
    const diameter = radius * 2;
    const graphics = scene.add.graphics();
    graphics.fillStyle(0xffd37a, 0.18);
    graphics.fillCircle(radius, radius, radius);
    graphics.fillStyle(0xffd37a, 0.95);
    graphics.fillCircle(radius, radius, radius * 0.65);
    graphics.generateTexture(TEXTURE_KEY, diameter, diameter);
    graphics.destroy();
  }
}
