import Phaser from 'phaser';
import { BALANCE, type Vector2 } from '@biologus/shared';

export class CellDeformation {
  private intensity = 0;
  private phase = 0;
  private longitudinalScale = 1;

  get scale(): number {
    return this.longitudinalScale;
  }

  get intensityValue(): number {
    return this.intensity;
  }

  update(deltaMs: number, speed: number, maxSpeed: number): void {
    const settings = BALANCE.cell.deformation;
    const targetIntensity = Math.min(speed / maxSpeed, 1);
    const response = 1 - Math.exp(-settings.responsePerSecond * deltaMs / 1000);
    this.intensity = Phaser.Math.Linear(this.intensity, targetIntensity, response);
    this.phase = (
      this.phase
      + deltaMs / 1000 * Math.PI * 2 * settings.idleFrequency * (1 + this.intensity)
    ) % (Math.PI * 2);
    this.longitudinalScale = 1
      + settings.maxStretch * this.intensity
      + Math.sin(this.phase) * settings.idleAmplitude;
  }

  deformPoint(point: Vector2, width: number, height: number): Vector2 {
    const settings = BALANCE.cell.deformation;
    const verticalPosition = point.y + 0.5;
    const widthProfile = 1 + this.intensity * (
      settings.noseNarrowing * (verticalPosition - 1)
      + settings.rearBulge * verticalPosition
    );
    const averageWidthProfile = 1 + this.intensity * (
      settings.rearBulge - settings.noseNarrowing
    ) / 2;
    const cytoplasmShift = settings.cytoplasmShift * this.intensity
      * Math.sin(Math.PI * verticalPosition);

    return {
      x: point.x * width * widthProfile / averageWidthProfile / this.longitudinalScale,
      y: point.y * height * this.longitudinalScale + cytoplasmShift,
    };
  }
}
