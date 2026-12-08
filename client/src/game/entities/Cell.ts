import Phaser from 'phaser';
import { BALANCE, type Vector2 } from '@biologus/shared';

const TEXTURE_KEY = 'cell-base';

export class Cell extends Phaser.GameObjects.Container {
  private readonly shapeWidth: number;
  private readonly shapeHeight: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    const { width, height } = BALANCE.cell;
    const sprite = new Phaser.GameObjects.Sprite(scene, 0, 0, TEXTURE_KEY);
    sprite.setScale(Math.min(width / sprite.width, height / sprite.height));
    this.shapeWidth = sprite.displayWidth;
    this.shapeHeight = sprite.displayHeight;
    this.add(sprite);
    this.setSize(this.shapeWidth, this.shapeHeight);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(this.shapeWidth, this.shapeHeight);
    body.setCollideWorldBounds(true);
  }

  move(direction: Vector2): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (direction.x !== 0 || direction.y !== 0) {
      this.rotation = Math.atan2(direction.y, direction.x) + Math.PI / 2;
      this.updateHitbox();
    }

    const repulsionLeft = this.getEdgeRepulsion(this.x - body.halfWidth);
    const repulsionRight = this.getEdgeRepulsion(BALANCE.world.width - this.x - body.halfWidth);
    const repulsionTop = this.getEdgeRepulsion(this.y - body.halfHeight);
    const repulsionBottom = this.getEdgeRepulsion(BALANCE.world.height - this.y - body.halfHeight);
    body.setVelocity(
      direction.x * BALANCE.cell.speed + repulsionLeft - repulsionRight,
      direction.y * BALANCE.cell.speed + repulsionTop - repulsionBottom,
    );
  }

  private updateHitbox(): void {
    const halfWidth = this.shapeWidth / 2;
    const halfHeight = this.shapeHeight / 2;
    const cosine = Math.cos(this.rotation);
    const sine = Math.sin(this.rotation);
    const width = Math.hypot(halfWidth * cosine, halfHeight * sine) * 2;
    const height = Math.hypot(halfWidth * sine, halfHeight * cosine) * 2;
    const body = this.body as Phaser.Physics.Arcade.Body;

    this.setSize(width, height);
    body.setSize(width, height);
  }

  private getEdgeRepulsion(distance: number): number {
    const { edgeRepulsionDistance, edgeRepulsionSpeed } = BALANCE.world;
    if (distance >= edgeRepulsionDistance) {
      return 0;
    }
    return edgeRepulsionSpeed * (1 - Math.max(distance, 0) / edgeRepulsionDistance);
  }
}
