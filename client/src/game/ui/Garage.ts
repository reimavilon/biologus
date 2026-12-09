import {
  BALANCE,
  ORGANELLES,
  type InstalledOrganelle,
  type OrganelleType,
  type Vector2,
} from '@biologus/shared';
import type { CellBuild } from '../state/CellBuild';

const ORGANELLE_TYPES: OrganelleType[] = ['flagellum', 'mitochondrion', 'nucleus', 'lysosomes'];
const ORGANELLE_ASSETS_URL = `${import.meta.env.BASE_URL}assets/organelles/tier1/`;

interface ActiveDrag {
  pointerId: number;
  type: OrganelleType;
  id?: number;
  rotation: number;
  anchor: Vector2 | null;
  ghost: HTMLButtonElement;
  ghostPosition: Vector2;
  touchPoints: Map<number, Vector2>;
  gestureAngle: number | null;
  gestureRotation: number;
}

export class Garage {
  private readonly root = this.getElement('garage');
  private readonly assembly = this.getElement('garage-assembly');
  private readonly message = this.getElement('garage-message');
  private drag: ActiveDrag | null = null;

  constructor(private readonly build: CellBuild) {
    this.getElement('garage-start').addEventListener('click', () => {
      this.root.hidden = true;
      this.getElement('hud').hidden = false;
    });
    this.root.addEventListener('pointerdown', this.handleSecondPointer, true);
    this.root.addEventListener('wheel', this.handleWheel, { passive: false });
    document.addEventListener('pointermove', this.handlePointerMove);
    document.addEventListener('pointerup', this.handlePointerUp);
    document.addEventListener('pointercancel', this.handlePointerCancel);
    document.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('resize', this.refreshOrganellePositions);
    window.visualViewport?.addEventListener('resize', this.refreshOrganellePositions);
    this.assembly.querySelector<HTMLImageElement>('.garage-cell')!
      .addEventListener('load', this.refreshOrganellePositions);
    this.render();
  }

  private render(): void {
    const stats = this.build.stats;
    this.getElement('garage-capacity').textContent = `${stats.usedSlots} / ${stats.capacity}`;
    this.getElement('garage-hp').textContent = `${BALANCE.cell.maxHp}`;
    this.getElement('garage-speed').textContent = stats.speed.toFixed(1);
    this.getElement('garage-turn-speed').textContent = (stats.turnSpeed * 180 / Math.PI).toFixed(0);
    this.getElement('garage-atp').textContent = `${stats.maxAtp}`;
    this.getElement('garage-regen').textContent = stats.atpRegenPerSecond.toFixed(1);
    this.getElement('garage-healing').textContent = `×${stats.healingMultiplier.toFixed(1)}`;

    const inventory = this.getElement('garage-inventory');
    inventory.innerHTML = ORGANELLE_TYPES.map((type) => {
      const definition = ORGANELLES[type];
      const count = this.build.getInventoryCount(type);
      return `
        <article class="organelle-card" data-drag-type="${type}">
          <img src="${ORGANELLE_ASSETS_URL}${definition.asset}" alt="" draggable="false" />
          <div>
            <strong>${definition.name}</strong>
            <span>${definition.slots} слот(а) · в инвентаре: ${count}</span>
          </div>
        </article>`;
    }).join('');
    inventory.querySelectorAll<HTMLElement>('[data-drag-type]').forEach((card) => {
      card.addEventListener('pointerdown', (event) => {
        const type = card.dataset.dragType as OrganelleType;
        if (this.build.getInventoryCount(type) > 0) {
          this.startDrag(event, type, undefined, 0, card);
        }
      });
    });

    const installed = this.getElement('garage-installed');
    installed.innerHTML = this.build.installed.length === 0
      ? '<p class="garage-empty">Органеллы ещё не установлены.</p>'
      : this.build.installed.map((item) => `
        <div class="installed-row">
          <span>${ORGANELLES[item.type].name}</span>
          <button type="button" data-remove="${item.id}">Снять</button>
        </div>`).join('');
    installed.querySelectorAll<HTMLButtonElement>('[data-remove]').forEach((button) => {
      button.addEventListener('click', () => {
        const error = this.build.remove(Number(button.dataset.remove));
        this.message.textContent = error ?? 'Органелла снята и возвращена в инвентарь.';
        this.render();
      });
    });

    this.assembly.querySelectorAll('.installed-organelle').forEach((element) => element.remove());
    for (const item of this.build.installed) {
      const definition = ORGANELLES[item.type];
      const element = document.createElement('button');
      element.type = 'button';
      element.className = `installed-organelle ${definition.placement}`;
      element.dataset.organelle = `${item.id}`;
      element.title = item.type === 'flagellum'
        ? 'Перетащить вдоль задней мембраны'
        : 'Перетащить · колёсико или пробел — повернуть';
      element.innerHTML = `<img src="${ORGANELLE_ASSETS_URL}${definition.asset}" alt="${definition.name}" draggable="false" />`;
      this.assembly.append(element);
      this.positionOrganelle(element, item);
      element.querySelector<HTMLImageElement>('img')!.addEventListener('load', () => {
        this.positionOrganelle(element, item);
      });
      element.addEventListener('pointerdown', (event) => {
        this.startDrag(event, item.type, item.id, item.rotation, element);
      });
      element.addEventListener('wheel', (event) => {
        if (this.drag || definition.placement === 'external') {
          return;
        }
        event.preventDefault();
        this.build.rotate(item.id, item.rotation + Math.sign(event.deltaY) * BALANCE.garage.rotationStepRadians);
        this.positionOrganelle(element, item);
      }, { passive: false });
    }
  }

  private startDrag(
    event: PointerEvent,
    type: OrganelleType,
    id: number | undefined,
    rotation: number,
    source: HTMLElement,
  ): void {
    if (this.drag || (event.pointerType === 'mouse' && event.button !== 0)) {
      return;
    }
    event.preventDefault();
    const definition = ORGANELLES[type];
    const ghost = document.createElement('button');
    ghost.type = 'button';
    ghost.className = `drag-ghost is-dragging ${definition.placement}`;
    ghost.innerHTML = `<img src="${ORGANELLE_ASSETS_URL}${definition.asset}" alt="" draggable="false" />`;
    const cellBounds = this.getCellBounds();
    ghost.style.width = `${definition.width / BALANCE.cell.width * cellBounds.width}px`;
    ghost.style.height = `${definition.height / BALANCE.cell.height * cellBounds.height}px`;
    document.body.append(ghost);
    ghost.querySelector<HTMLImageElement>('img')!.addEventListener('load', () => {
      if (this.drag?.ghost === ghost) {
        this.updateGhostStyle();
      }
    });
    source.classList.add('drag-source');
    this.drag = {
      pointerId: event.pointerId,
      type,
      id,
      rotation,
      anchor: id === undefined ? null : { ...this.build.installed.find((item) => item.id === id)!.anchor },
      ghost,
      ghostPosition: { x: event.clientX, y: event.clientY },
      touchPoints: new Map([[event.pointerId, { x: event.clientX, y: event.clientY }]]),
      gestureAngle: null,
      gestureRotation: rotation,
    };
    this.updateGhost(event.clientX, event.clientY);
  }

  private readonly handleSecondPointer = (event: PointerEvent): void => {
    if (!this.drag || event.pointerType !== 'touch' || event.pointerId === this.drag.pointerId) {
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    this.drag.touchPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.drag.touchPoints.size === 2) {
      this.drag.gestureAngle = this.touchAngle(this.drag.touchPoints);
      this.drag.gestureRotation = this.drag.rotation;
    }
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (!this.drag) {
      return;
    }
    if (this.drag.touchPoints.has(event.pointerId)) {
      this.drag.touchPoints.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (this.drag.touchPoints.size === 2) {
      const points = [...this.drag.touchPoints.values()];
      const center = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2,
      };
      const angle = this.touchAngle(this.drag.touchPoints);
      if (this.drag.gestureAngle !== null && ORGANELLES[this.drag.type].placement === 'internal') {
        this.drag.rotation = this.drag.gestureRotation + angle - this.drag.gestureAngle;
        if (this.drag.id !== undefined) {
          this.build.rotate(this.drag.id, this.drag.rotation);
        }
      }
      this.updateGhost(center.x, center.y);
      return;
    }
    if (event.pointerId === this.drag.pointerId) {
      this.updateGhost(event.clientX, event.clientY);
    }
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (!this.drag) {
      return;
    }
    this.drag.touchPoints.delete(event.pointerId);
    if (event.pointerId !== this.drag.pointerId) {
      return;
    }

    const drag = this.drag;
    const external = ORGANELLES[drag.type].placement === 'external';
    const canPlace = external ? drag.anchor !== null : this.isInsideCell(event.clientX, event.clientY);
    let placedId: number | undefined;
    if (canPlace) {
      const anchor = external && drag.anchor ? drag.anchor : this.toAnchor(event.clientX, event.clientY);
      const error = drag.id === undefined ? this.build.install(drag.type, anchor) : null;
      if (drag.id !== undefined) {
        this.build.move(drag.id, anchor);
        placedId = drag.id;
      } else if (!error) {
        const item = this.build.installed[this.build.installed.length - 1];
        placedId = item.id;
      }
      if (placedId !== undefined && !external) {
        this.build.rotate(placedId, drag.rotation);
      }
      this.message.textContent = error ?? 'Органелла закреплена.';
    } else {
      const error = drag.id === undefined ? null : this.build.remove(drag.id);
      this.message.textContent = error ?? 'Органелла возвращена в инвентарь.';
    }
    this.cleanupDrag();
    this.render();
    if (placedId !== undefined) {
      this.settle(placedId);
    }
  };

  private readonly handlePointerCancel = (event: PointerEvent): void => {
    if (this.drag && event.pointerId === this.drag.pointerId) {
      this.cleanupDrag();
      this.render();
    }
  };

  private readonly handleWheel = (event: WheelEvent): void => {
    if (!this.drag || ORGANELLES[this.drag.type].placement === 'external') {
      return;
    }
    event.preventDefault();
    this.rotateDrag(Math.sign(event.deltaY) * BALANCE.garage.rotationStepRadians);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.drag || ORGANELLES[this.drag.type].placement === 'external' || event.code !== 'Space') {
      return;
    }
    event.preventDefault();
    this.rotateDrag(BALANCE.garage.rotationStepRadians);
  };

  private rotateDrag(delta: number): void {
    if (!this.drag) {
      return;
    }
    this.drag.rotation += delta;
    if (this.drag.id !== undefined) {
      this.build.rotate(this.drag.id, this.drag.rotation);
    }
    this.updateGhostStyle();
  }

  private updateGhost(x: number, y: number): void {
    if (!this.drag) {
      return;
    }
    const drag = this.drag;
    let near = this.isInsideCell(x, y);
    if (ORGANELLES[drag.type].placement === 'external') {
      const requested = this.toAnchor(x, y);
      const anchor = this.build.getExternalAnchor(drag.type, requested)!;
      const distance = this.worldDistance(requested, anchor);
      const threshold = drag.anchor
        ? BALANCE.garage.externalDetachDistance
        : BALANCE.garage.externalSnapDistance;
      drag.anchor = distance <= threshold ? anchor : null;
      near = distance <= BALANCE.garage.externalDetachDistance;
      if (drag.anchor) {
        const point = this.fromAnchor(drag.anchor);
        x = point.x;
        y = point.y;
      }
    }
    drag.ghostPosition = { x, y };
    drag.ghost.classList.toggle('is-near', near);
    this.updateGhostStyle();
  }

  private updateGhostStyle(): void {
    if (!this.drag) {
      return;
    }
    const { ghost, ghostPosition, type } = this.drag;
    const image = ghost.querySelector<HTMLImageElement>('img')!;
    const external = ORGANELLES[type].placement === 'external';
    if (external) {
      const origin = this.getExternalOrigin(type, ghost, image);
      ghost.style.left = `${ghostPosition.x - origin.x}px`;
      ghost.style.top = `${ghostPosition.y - origin.y}px`;
      ghost.style.transformOrigin = `${origin.x}px ${origin.y}px`;
      const mirror = this.toAnchor(ghostPosition.x, ghostPosition.y).x < 0 ? -1 : 1;
      ghost.style.transform = `rotate(90deg) scaleY(${mirror})`;
      image.style.transformOrigin = `${origin.x}px ${origin.y}px`;
    } else {
      ghost.style.left = `${ghostPosition.x}px`;
      ghost.style.top = `${ghostPosition.y}px`;
      ghost.style.transformOrigin = '50% 50%';
      ghost.style.transform = `translate(-50%, -50%) rotate(${this.drag.rotation}rad)`;
      image.style.transformOrigin = '50% 50%';
    }
  }

  private positionOrganelle(element: HTMLButtonElement, item: InstalledOrganelle): void {
    const definition = ORGANELLES[item.type];
    const image = element.querySelector<HTMLImageElement>('img')!;
    const assemblyBounds = this.assembly.getBoundingClientRect();
    const cellBounds = this.getCellBounds();
    const point = this.fromAnchor(item.anchor);
    const x = point.x - assemblyBounds.left;
    const y = point.y - assemblyBounds.top;
    element.style.width = `${definition.width / BALANCE.cell.width * cellBounds.width}px`;
    element.style.height = `${definition.height / BALANCE.cell.height * cellBounds.height}px`;
    if (definition.placement === 'external') {
      const origin = this.getExternalOrigin(item.type, element, image);
      element.style.left = `${x - origin.x}px`;
      element.style.top = `${y - origin.y}px`;
      element.style.transformOrigin = `${origin.x}px ${origin.y}px`;
      const mirror = item.anchor.x < 0 ? -1 : 1;
      element.style.transform = `rotate(90deg) scaleY(${mirror})`;
      image.style.transformOrigin = `${origin.x}px ${origin.y}px`;
    } else {
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;
      element.style.transformOrigin = '50% 50%';
      element.style.transform = `translate(-50%, -50%) rotate(${item.rotation}rad)`;
      image.style.transformOrigin = '50% 50%';
    }
  }

  private readonly refreshOrganellePositions = (): void => {
    for (const item of this.build.installed) {
      const element = this.assembly.querySelector<HTMLButtonElement>(`[data-organelle="${item.id}"]`);
      if (element) {
        this.positionOrganelle(element, item);
      }
    }
  };

  private settle(id: number): void {
    const image = this.assembly.querySelector<HTMLImageElement>(`[data-organelle="${id}"] img`);
    image?.animate([
      { transform: 'scale(1.14) rotate(-8deg)' },
      { transform: 'scale(1.09) rotate(6deg)', offset: 0.33 },
      { transform: 'scale(1.03) rotate(-2deg)', offset: 0.66 },
      { transform: 'none' },
    ], { duration: BALANCE.garage.settleDurationMs, easing: 'ease-out' });
  }

  private isInsideCell(x: number, y: number): boolean {
    const anchor = this.toAnchor(x, y);
    return Math.hypot(anchor.x / 0.5, anchor.y / 0.5) <= 1;
  }

  private toAnchor(x: number, y: number): Vector2 {
    const bounds = this.getCellBounds();
    return {
      x: (x - bounds.left) / bounds.width - 0.5,
      y: (y - bounds.top) / bounds.height - 0.5,
    };
  }

  private fromAnchor(anchor: Vector2): Vector2 {
    const bounds = this.getCellBounds();
    return {
      x: bounds.left + (anchor.x + 0.5) * bounds.width,
      y: bounds.top + (anchor.y + 0.5) * bounds.height,
    };
  }

  private getCellBounds(): { left: number; top: number; width: number; height: number } {
    const bounds = this.assembly.getBoundingClientRect();
    const image = this.assembly.querySelector<HTMLImageElement>('.garage-cell')!;
    if (image.naturalWidth === 0 || image.naturalHeight === 0) {
      return bounds;
    }
    const scale = Math.min(
      bounds.width / image.naturalWidth,
      bounds.height / image.naturalHeight,
    );
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    return {
      left: bounds.left + (bounds.width - width) / 2,
      top: bounds.top + (bounds.height - height) / 2,
      width,
      height,
    };
  }

  private getExternalOrigin(
    type: OrganelleType,
    element: HTMLElement,
    image: HTMLImageElement,
  ): Vector2 {
    const width = Number.parseFloat(element.style.width);
    const height = Number.parseFloat(element.style.height);
    const scale = image.naturalWidth > 0 && image.naturalHeight > 0
      ? Math.min(width / image.naturalWidth, height / image.naturalHeight)
      : 1;
    const contentWidth = (image.naturalWidth || width) * scale;
    const contentHeight = (image.naturalHeight || height) * scale;
    const anchor = ORGANELLES[type].externalMount!.assetAnchor;
    return {
      x: (width - contentWidth) / 2 + anchor.x * contentWidth,
      y: (height - contentHeight) / 2 + anchor.y * contentHeight,
    };
  }

  private worldDistance(first: Vector2, second: Vector2): number {
    return Math.hypot(
      (first.x - second.x) * BALANCE.cell.width,
      (first.y - second.y) * BALANCE.cell.height,
    );
  }

  private touchAngle(points: Map<number, Vector2>): number {
    const [first, second] = [...points.values()];
    return Math.atan2(second.y - first.y, second.x - first.x);
  }

  private cleanupDrag(): void {
    this.drag?.ghost.remove();
    this.root.querySelectorAll('.drag-source').forEach((element) => element.classList.remove('drag-source'));
    this.drag = null;
  }

  private getElement(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
      throw new Error(`Missing garage element: ${id}`);
    }
    return element;
  }
}
