import Phaser from 'phaser';
import { BALANCE, type Vector2 } from '@biologus/shared';
import type { Cell } from '../entities/Cell';
import { VirtualJoystick } from '../ui/VirtualJoystick';

interface ScreenPoint {
  x: number;
  y: number;
}

const ZERO: Vector2 = { x: 0, y: 0 };

export class InputController {
  private readonly canvas: HTMLCanvasElement;
  private readonly joystick = new VirtualJoystick();
  private mousePointerId: number | null = null;
  private touchPointerId: number | null = null;
  private mousePosition: ScreenPoint = { x: 0, y: 0 };
  private mouseTarget: Vector2 | null = null;
  private touchOrigin: ScreenPoint = { x: 0, y: 0 };
  private touchPosition: ScreenPoint = { x: 0, y: 0 };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly cell: Cell,
  ) {
    this.canvas = scene.game.canvas;
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerEnd);
    this.canvas.addEventListener('pointercancel', this.handlePointerEnd);
    this.canvas.addEventListener('lostpointercapture', this.handlePointerEnd);
    this.canvas.addEventListener('contextmenu', this.preventContextMenu);
    window.addEventListener('blur', this.reset);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
    scene.events.once(Phaser.Scenes.Events.DESTROY, this.destroy, this);
  }

  getDirection(deltaMs: number, speed: number): Vector2 {
    if (this.touchPointerId !== null) {
      return this.getTouchDirection();
    }
    if (this.mousePointerId !== null) {
      this.updateMouseTarget();
    }
    return this.getMouseDirection(deltaMs, speed);
  }

  private getTouchDirection(): Vector2 {
    const x = this.touchPosition.x - this.touchOrigin.x;
    const y = this.touchPosition.y - this.touchOrigin.y;
    const distance = Math.hypot(x, y);

    if (distance <= BALANCE.input.joystickDeadZonePx) {
      return ZERO;
    }
    return { x: x / distance, y: y / distance };
  }

  private getMouseDirection(deltaMs: number, speed: number): Vector2 {
    if (this.mouseTarget === null) {
      return ZERO;
    }

    const x = this.mouseTarget.x - this.cell.x;
    const y = this.mouseTarget.y - this.cell.y;
    const distance = Math.hypot(x, y);

    if (distance <= BALANCE.input.mouseStopDistance) {
      this.mouseTarget = null;
      return ZERO;
    }
    const frameDistance = speed * deltaMs / 1000;
    const arrivalScale = frameDistance > 0
      ? Math.min(1, distance / frameDistance)
      : 1;
    return { x: x / distance * arrivalScale, y: y / distance * arrivalScale };
  }

  private updateMouseTarget(): void {
    const point = this.toGamePoint(this.mousePosition);
    this.mouseTarget = this.scene.cameras.main.getWorldPoint(point.x, point.y);
  }

  private toGamePoint(position: ScreenPoint): ScreenPoint {
    const bounds = this.canvas.getBoundingClientRect();
    return {
      x: (position.x - bounds.left) * (this.scene.scale.gameSize.width / bounds.width),
      y: (position.y - bounds.top) * (this.scene.scale.gameSize.height / bounds.height),
    };
  }

  private eventPoint(event: PointerEvent): ScreenPoint {
    return { x: event.clientX, y: event.clientY };
  }

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse') {
      if (event.button !== 2 || this.touchPointerId !== null) {
        return;
      }
      this.mousePointerId = event.pointerId;
      this.mousePosition = this.eventPoint(event);
      this.updateMouseTarget();
    } else {
      if (this.touchPointerId !== null) {
        return;
      }
      this.mousePointerId = null;
      this.mouseTarget = null;
      this.touchPointerId = event.pointerId;
      this.touchOrigin = this.eventPoint(event);
      this.touchPosition = this.touchOrigin;
      this.joystick.show(this.touchOrigin.x, this.touchOrigin.y);
    }

    this.canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerId === this.touchPointerId) {
      this.touchPosition = this.eventPoint(event);
      this.joystick.move(
        this.touchOrigin.x,
        this.touchOrigin.y,
        this.touchPosition.x,
        this.touchPosition.y,
      );
      event.preventDefault();
    } else if (event.pointerId === this.mousePointerId) {
      this.mousePosition = this.eventPoint(event);
    }
  };

  private readonly handlePointerEnd = (event: PointerEvent): void => {
    if (event.pointerId === this.touchPointerId) {
      this.touchPointerId = null;
      this.joystick.hide();
      this.cell.move(ZERO);
    }
    if (event.pointerId === this.mousePointerId) {
      this.updateMouseTarget();
      this.mousePointerId = null;
    }
  };

  private readonly preventContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private readonly handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.reset();
    }
  };

  private readonly reset = (): void => {
    this.mousePointerId = null;
    this.mouseTarget = null;
    this.touchPointerId = null;
    this.joystick.hide();
    this.cell.move(ZERO);
  };

  private destroy(): void {
    this.reset();
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerEnd);
    this.canvas.removeEventListener('pointercancel', this.handlePointerEnd);
    this.canvas.removeEventListener('lostpointercapture', this.handlePointerEnd);
    this.canvas.removeEventListener('contextmenu', this.preventContextMenu);
    window.removeEventListener('blur', this.reset);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }
}
