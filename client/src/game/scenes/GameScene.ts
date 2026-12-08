import Phaser from 'phaser';
import { BALANCE } from '@biologus/shared';
import { Cell } from '../entities/Cell';
import type { Food } from '../entities/Food';
import { InputController } from '../input/InputController';
import { RunState } from '../state/RunState';
import { FoodSpawner } from '../systems/FoodSpawner';
import { Hud } from '../ui/Hud';

export class GameScene extends Phaser.Scene {
  private cell!: Cell;
  private inputController!: InputController;
  private foodSpawner!: FoodSpawner;
  private hud!: Hud;
  private readonly runState = new RunState();

  constructor() {
    super('GameScene');
  }

  preload(): void {
    this.load.image('cell-base', '/assets/cell/cell_base.png');
  }

  create(): void {
    this.hud = new Hud();
    this.hud.render(this.runState);
    this.physics.world.setBounds(0, 0, BALANCE.world.width, BALANCE.world.height);
    this.drawWorldBounds();

    this.cell = new Cell(this, BALANCE.world.width / 2, BALANCE.world.height / 2);
    this.inputController = new InputController(this, this.cell);
    this.foodSpawner = new FoodSpawner(this);
    this.physics.add.overlap(this.cell, this.foodSpawner.group, (_, object) => {
      const food = object as Food;
      if (!food.active) {
        return;
      }
      this.foodSpawner.collect(food);
      this.runState.collectFood();
      this.hud.render(this.runState);
    });

    this.cameras.main.startFollow(this.cell, true, 1, 1);
    this.cameras.main.setRoundPixels(false);
    this.updateCameraZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.updateCameraZoom, this);

    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.updateCameraZoom, this);
    });

  }

  update(_time: number, delta: number): void {
    this.cell.move(this.inputController.getDirection());
    this.cell.update(delta);
  }

  private updateCameraZoom(): void {
    this.cameras.main.setZoom(this.scale.gameSize.height / BALANCE.camera.visibleHeight);
  }

  private drawWorldBounds(): void {
    const graphics = this.add.graphics();
    graphics.lineStyle(2, 0x4a8f8f, 0.45);
    graphics.strokeRect(0, 0, BALANCE.world.width, BALANCE.world.height);
  }
}
