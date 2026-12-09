import Phaser from 'phaser';
import {
  BALANCE,
  ORGANELLES,
  type InstalledOrganelle,
  type Vector2,
} from '@biologus/shared';
import type { CellBuild } from '../state/CellBuild';
import { CellDeformation } from './CellDeformation';

const TEXTURE_KEY = 'cell-base';

interface OrganelleVisual {
  item: InstalledOrganelle;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  baseScale: number;
}

export class Cell extends Phaser.GameObjects.Container {
  private readonly mesh: Phaser.GameObjects.Mesh;
  private readonly meshPoints: Vector2[] = [];
  private readonly deformation = new CellDeformation();
  private readonly shapeWidth: number;
  private readonly shapeHeight: number;
  private readonly organelles: OrganelleVisual[] = [];
  private buildVersion = 0;
  private animationTime = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly build: CellBuild,
  ) {
    super(scene, x, y);
    const { width, height } = BALANCE.cell;
    const frame = scene.textures.getFrame(TEXTURE_KEY);
    const baseScale = Math.min(width / frame.width, height / frame.height);
    this.shapeWidth = frame.width * baseScale;
    this.shapeHeight = frame.height * baseScale;
    this.mesh = this.createMesh(scene);
    this.add(this.mesh);
    this.mesh.removeFromUpdateList();
    this.setSize(this.shapeWidth, this.shapeHeight);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(this.shapeWidth, this.shapeHeight);
    body.setCollideWorldBounds(true);
    this.syncBuild();
  }

  syncBuild(): void {
    if (this.buildVersion === this.build.version) {
      return;
    }
    this.buildVersion = this.build.version;
    for (const organelle of this.organelles) {
      organelle.container.destroy(true);
    }
    this.organelles.length = 0;

    for (const item of this.build.installed) {
      const definition = ORGANELLES[item.type];
      const container = new Phaser.GameObjects.Container(this.scene, 0, 0);
      const sprite = new Phaser.GameObjects.Sprite(this.scene, 0, 0, `organelle-${item.type}`);
      const baseScale = Math.min(
        definition.width / sprite.width,
        definition.height / sprite.height,
      );
      sprite.setScale(baseScale);
      if (definition.placement === 'external') {
        const anchor = definition.externalMount!.assetAnchor;
        sprite.setOrigin(anchor.x, anchor.y);
        sprite.scaleY = item.anchor.x < 0 ? -baseScale : baseScale;
        sprite.rotation = Math.PI / 2;
      }
      container.add(sprite);
      this.add(container);
      this.organelles.push({ item, container, sprite, baseScale });
    }
  }

  move(direction: Vector2, deltaMs = 0): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if ((direction.x !== 0 || direction.y !== 0) && deltaMs > 0) {
      const targetRotation = Math.atan2(direction.y, direction.x) + Math.PI / 2;
      const angle = Phaser.Math.Angle.Wrap(targetRotation - this.rotation);
      const maxTurn = this.build.stats.turnSpeed * deltaMs / 1000;
      const turn = Phaser.Math.Clamp(angle, -maxTurn, maxTurn);
      if (turn !== 0) {
        this.rotation += turn;
        this.updateHitbox();
      }
    }

    const repulsionLeft = this.getEdgeRepulsion(this.x - body.halfWidth);
    const repulsionRight = this.getEdgeRepulsion(BALANCE.world.width - this.x - body.halfWidth);
    const repulsionTop = this.getEdgeRepulsion(this.y - body.halfHeight);
    const repulsionBottom = this.getEdgeRepulsion(BALANCE.world.height - this.y - body.halfHeight);
    const inputStrength = Math.min(1, Math.hypot(direction.x, direction.y));
    const speed = this.build.stats.speed * inputStrength;
    body.setVelocity(
      Math.sin(this.rotation) * speed + repulsionLeft - repulsionRight,
      -Math.cos(this.rotation) * speed + repulsionTop - repulsionBottom,
    );
  }

  update(deltaMs: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const speed = this.build.stats.speed;
    this.animationTime += deltaMs / 1000;
    this.deformation.update(deltaMs, body.velocity.length(), speed);

    for (let index = 0; index < this.meshPoints.length; index += 1) {
      const point = this.deformation.deformPoint(
        this.meshPoints[index],
        this.shapeWidth,
        this.shapeHeight,
      );
      this.mesh.vertices[index].vx = point.x;
      this.mesh.vertices[index].vy = point.y;
      this.mesh.vertices[index].vz = 0;
    }
    this.updateOrganelles();
  }

  private createMesh(scene: Phaser.Scene): Phaser.GameObjects.Mesh {
    const mesh = new Phaser.GameObjects.Mesh(scene, 0, 0, TEXTURE_KEY);
    const columns = BALANCE.cell.deformation.meshColumns;
    const rows = BALANCE.cell.deformation.meshRows;
    const vertices: number[] = [];
    const uvs: number[] = [];
    const gridPoints: Vector2[] = [];
    const gridUvs: Vector2[] = [];

    for (let row = 0; row <= rows; row += 1) {
      for (let column = 0; column <= columns; column += 1) {
        gridPoints.push({ x: column / columns - 0.5, y: row / rows - 0.5 });
        gridUvs.push({ x: column / columns, y: row / rows });
      }
    }
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const topLeft = row * (columns + 1) + column;
        const topRight = topLeft + 1;
        const bottomLeft = topLeft + columns + 1;
        const bottomRight = bottomLeft + 1;
        const triangle = [topLeft, bottomLeft, topRight, topRight, bottomLeft, bottomRight];
        for (const index of triangle) {
          const point = gridPoints[index];
          const uv = gridUvs[index];
          this.meshPoints.push(point);
          vertices.push(point.x * this.shapeWidth, point.y * this.shapeHeight);
          uvs.push(uv.x, uv.y);
        }
      }
    }

    mesh.addVertices(vertices, uvs);
    for (let index = 0; index < mesh.vertices.length; index += 1) {
      mesh.vertices[index].vx = vertices[index * 2];
      mesh.vertices[index].vy = vertices[index * 2 + 1];
      mesh.vertices[index].vz = 0;
    }
    mesh.setSize(this.shapeWidth, this.shapeHeight);
    mesh.hideCCW = false;
    scene.add.existing(mesh);
    return mesh;
  }

  private updateOrganelles(): void {
    for (const organelle of this.organelles) {
      const point = this.deformation.deformPoint(
        organelle.item.anchor,
        this.shapeWidth,
        this.shapeHeight,
      );
      organelle.container.setPosition(point.x, point.y);
      if (ORGANELLES[organelle.item.type].placement === 'external') {
        const wave = Math.sin(
          this.animationTime * BALANCE.cell.deformation.flagellumWaveFrequency + organelle.item.id,
        );
        const amplitude = BALANCE.cell.deformation.flagellumWaveAmplitude
          * (0.3 + this.deformation.intensityValue * 0.7);
        organelle.container.rotation = 0;
        organelle.sprite.rotation = Math.PI / 2 + wave * amplitude;
      } else {
        const scale = this.deformation.scale;
        organelle.container.rotation = organelle.item.rotation;
        organelle.sprite.setScale(
          organelle.baseScale / scale,
          organelle.baseScale * scale,
        );
      }
    }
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
