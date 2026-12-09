import Phaser from 'phaser';
import { BALANCE, ORGANELLES } from '@biologus/shared';
import { PlanktonField } from '../background/PlanktonField';
import { SeabedBackground } from '../background/SeabedBackground';
import { Cell } from '../entities/Cell';
import type { Food } from '../entities/Food';
import { InputController } from '../input/InputController';
import { cellBuild } from '../state/CellBuild';
import { RunState } from '../state/RunState';
import { FoodSpawner } from '../systems/FoodSpawner';
import { Hud } from '../ui/Hud';

export class GameScene extends Phaser.Scene {
  private cell!: Cell;
  private inputController!: InputController;
  private foodSpawner!: FoodSpawner;
  private seabed!: SeabedBackground;
  private plankton!: PlanktonField;
  private hud!: Hud;
  private readonly runState = new RunState(cellBuild.stats);
  private buildVersion = 0;

  constructor() {
    super('GameScene');
  }

  preload(): void {
    this.load.image('cell-base', `${import.meta.env.BASE_URL}assets/cell/cell_base.png`);
    this.load.image('food-bit', `${import.meta.env.BASE_URL}assets/map/food_bit.png`);
    for (const [type, definition] of Object.entries(ORGANELLES)) {
      this.load.image(`organelle-${type}`, `${import.meta.env.BASE_URL}assets/organelles/tier1/${definition.asset}`);
    }
    for (let index = 0; index < BALANCE.background.plankton.assets.length; index += 1) {
      this.load.image(`decor-${index}`, `${import.meta.env.BASE_URL}assets/decor/${BALANCE.background.plankton.assets[index]}`);
    }
  }

  create(): void {
    this.hud = new Hud();
    this.hud.render(this.runState);
    this.physics.world.setBounds(0, 0, BALANCE.world.width, BALANCE.world.height);
    this.drawWorldBounds();

    this.cell = new Cell(this, BALANCE.world.width / 2, BALANCE.world.height / 2, cellBuild);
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
    this.seabed = new SeabedBackground(this);
    this.plankton = new PlanktonField(this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);

    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    });

  }

  update(_time: number, delta: number): void {
    if (this.buildVersion !== cellBuild.version) {
      this.buildVersion = cellBuild.version;
      this.cell.syncBuild();
      this.runState.applyBuild(cellBuild.stats);
      this.hud.render(this.runState);
    }
    this.cell.move(this.inputController.getDirection(delta, cellBuild.stats.speed), delta);
    this.cell.update(delta);
    this.seabed.update();
    this.plankton.update(delta);
  }

  private handleResize(): void {
    this.updateCameraZoom();
    this.seabed.resize();
    this.plankton.resize();
  }

  private updateCameraZoom(): void {
    const { width, height } = this.scale.gameSize;
    if (width <= 0 || height <= 0) {
      return;
    }
    const aspect = width / height;
    const referenceDiagonal = BALANCE.camera.desktopVisibleHeight
      * Math.hypot(1, BALANCE.camera.referenceAspect);
    const visibleHeight = this.sys.game.device.os.desktop
      ? BALANCE.camera.desktopVisibleHeight
      : referenceDiagonal / Math.hypot(1, aspect);
    this.cameras.main.setSize(width, height);
    this.cameras.main.setZoom(height / visibleHeight);
  }

  private drawWorldBounds(): void {
    const graphics = this.add.graphics();
    graphics.lineStyle(2, 0x4a8f8f, 0.45);
    graphics.strokeRect(0, 0, BALANCE.world.width, BALANCE.world.height);
  }
}
