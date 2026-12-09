import Phaser from 'phaser';
import { BALANCE } from '@biologus/shared';

const TEXTURE_KEY = 'food-bit';

export class Food extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, TEXTURE_KEY);
    this.setDisplaySize(BALANCE.food.radius * 2, BALANCE.food.radius * 2);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setCircle(BALANCE.food.radius);
  }
}
