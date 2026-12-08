import Phaser from 'phaser';
import { BALANCE } from '@biologus/shared';
import { Food } from '../entities/Food';

export class FoodSpawner {
  readonly group: Phaser.Physics.Arcade.StaticGroup;

  constructor(private readonly scene: Phaser.Scene) {
    this.group = scene.physics.add.staticGroup();

    for (let index = 0; index < BALANCE.food.initialCount; index += 1) {
      this.spawnOne();
    }

    scene.time.addEvent({
      delay: BALANCE.food.spawnIntervalMs,
      loop: true,
      callback: () => {
        if (this.group.countActive(true) < BALANCE.food.maxActive) {
          this.spawnOne();
        }
      },
    });
  }

  collect(food: Food): void {
    this.group.remove(food, true, true);
  }

  private spawnOne(): void {
    const margin = BALANCE.world.edgeRepulsionDistance + BALANCE.food.radius;
    const x = Phaser.Math.Between(margin, BALANCE.world.width - margin);
    const y = Phaser.Math.Between(margin, BALANCE.world.height - margin);
    const food = new Food(this.scene, x, y);
    this.group.add(food);
  }
}
