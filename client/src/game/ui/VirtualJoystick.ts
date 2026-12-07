import { BALANCE } from '@biologus/shared';

export class VirtualJoystick {
  private readonly root: HTMLElement;
  private readonly thumb: HTMLElement;

  constructor() {
    this.root = this.getElement('joystick');
    this.thumb = this.getElement('joystick-thumb');

    const diameter = BALANCE.input.joystickRadiusPx * 2;
    this.root.style.width = `${diameter}px`;
    this.root.style.height = `${diameter}px`;
  }

  show(x: number, y: number): void {
    this.root.style.left = `${x}px`;
    this.root.style.top = `${y}px`;
    this.move(x, y);
    this.root.classList.add('visible');
  }

  move(originX: number, originY: number, currentX = originX, currentY = originY): void {
    let x = currentX - originX;
    let y = currentY - originY;
    const distance = Math.hypot(x, y);

    if (distance > BALANCE.input.joystickRadiusPx) {
      const scale = BALANCE.input.joystickRadiusPx / distance;
      x *= scale;
      y *= scale;
    }

    this.thumb.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
  }

  hide(): void {
    this.root.classList.remove('visible');
    this.thumb.style.transform = 'translate(-50%, -50%)';
  }

  private getElement(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
      throw new Error(`Missing joystick element: ${id}`);
    }
    return element;
  }
}
