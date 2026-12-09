import {
  BALANCE,
  ORGANELLES,
  type DerivedCellStats,
  type InstalledOrganelle,
  type OrganelleType,
  type Vector2,
} from '@biologus/shared';

export class CellBuild {
  private readonly inventory: Record<OrganelleType, number> = {
    ...BALANCE.garage.initialInventory,
  };
  private readonly items: InstalledOrganelle[] = [];
  private nextId = 1;
  private revision = 1;

  get installed(): readonly InstalledOrganelle[] {
    return this.items;
  }

  get version(): number {
    return this.revision;
  }

  get stats(): DerivedCellStats {
    return this.deriveStats(this.items);
  }

  getInventoryCount(type: OrganelleType): number {
    return this.inventory[type];
  }

  install(type: OrganelleType, requestedAnchor?: Vector2): string | null {
    if (this.inventory[type] === 0) {
      return 'В инвентаре не осталось таких органелл.';
    }

    const definition = ORGANELLES[type];
    const categoryCount = this.items
      .filter((item) => ORGANELLES[item.type].category === definition.category)
      .reduce((sum, item) => sum + ORGANELLES[item.type].slots, 0);
    const categoryLimit = definition.category === 'special'
      ? Number.POSITIVE_INFINITY
      : BALANCE.cell.categoryLimits[definition.category];
    if (categoryCount + definition.slots > categoryLimit) {
      return 'Достигнут лимит этой категории органелл.';
    }

    const stats = this.stats;
    const nextCapacity = stats.capacity + (definition.capacityBonus ?? 0);
    if (stats.usedSlots + definition.slots > nextCapacity) {
      return 'Недостаточно свободной вместимости.';
    }

    const anchors = definition.defaultAnchors;
    const installedOfType = this.items.filter((item) => item.type === type).length;
    const anchor = requestedAnchor ?? anchors[installedOfType % anchors.length];
    const item: InstalledOrganelle = {
      id: this.nextId,
      type,
      anchor: { ...anchor },
      rotation: 0,
    };
    this.items.push(item);
    this.nextId += 1;
    this.inventory[type] -= 1;
    this.clampAnchor(item, anchor);
    this.resolveCollisions(item.id);
    this.revision += 1;
    return null;
  }

  remove(id: number): string | null {
    const item = this.items.find((candidate) => candidate.id === id);
    if (!item) {
      return 'Органелла уже снята.';
    }

    const remaining = this.items.filter((candidate) => candidate.id !== id);
    const stats = this.deriveStats(remaining);
    if (stats.usedSlots > stats.capacity) {
      return 'Снятие невозможно: оставшиеся органеллы не поместятся без этого ядра.';
    }

    this.inventory[item.type] += 1;
    this.items.splice(this.items.indexOf(item), 1);
    this.revision += 1;
    return null;
  }

  getExternalAnchor(type: OrganelleType, requestedAnchor: Vector2): Vector2 | null {
    const definition = ORGANELLES[type];
    if (definition.placement !== 'external' || !definition.externalMount) {
      return null;
    }

    const { attachmentOverlap } = BALANCE.cell.membrane;
    const angle = Math.atan2(requestedAnchor.y, requestedAnchor.x);
    const y = Math.max(
      definition.externalMount.minY,
      Math.min(definition.externalMount.maxY, Math.sin(angle) * 0.5),
    );
    const side = Math.cos(angle) < 0 ? 'left' : 'right';
    const x = this.getMembraneX(y, side);
    return {
      x: x * (1 - attachmentOverlap),
      y: y * (1 - attachmentOverlap),
    };
  }

  private getMembraneX(y: number, side: 'left' | 'right'): number {
    const contour = BALANCE.cell.membrane.contour;
    for (let index = 1; index < contour.length; index += 1) {
      const previous = contour[index - 1];
      const next = contour[index];
      if (y <= next.y) {
        const amount = (y - previous.y) / (next.y - previous.y);
        return previous[side] + (next[side] - previous[side]) * amount;
      }
    }
    return contour[contour.length - 1][side];
  }

  move(id: number, requestedAnchor: Vector2): void {
    const item = this.items.find((candidate) => candidate.id === id);
    if (!item) {
      return;
    }
    this.clampAnchor(item, requestedAnchor);
    this.resolveCollisions(id);
    this.revision += 1;
  }

  rotate(id: number, rotation: number): void {
    const item = this.items.find((candidate) => candidate.id === id);
    if (!item || ORGANELLES[item.type].placement === 'external') {
      return;
    }
    item.rotation = rotation;
    this.clampAnchor(item, item.anchor);
    this.resolveCollisions(id);
    this.revision += 1;
  }

  private clampAnchor(item: InstalledOrganelle, requestedAnchor: Vector2): void {
    const externalAnchor = this.getExternalAnchor(item.type, requestedAnchor);
    if (externalAnchor) {
      item.anchor = externalAnchor;
      item.rotation = 0;
      return;
    }
    this.clampInternal(item, requestedAnchor);
  }

  private clampInternal(item: InstalledOrganelle, requestedAnchor: Vector2): void {
    const definition = ORGANELLES[item.type];
    const cosine = Math.abs(Math.cos(item.rotation));
    const sine = Math.abs(Math.sin(item.rotation));
    const halfWidth = (definition.width * cosine + definition.height * sine) / 2;
    const halfHeight = (definition.width * sine + definition.height * cosine) / 2;
    const limitX = Math.max(0.01, BALANCE.garage.innerMembraneRadius - halfWidth / BALANCE.cell.width);
    const limitY = Math.max(0.01, BALANCE.garage.innerMembraneRadius - halfHeight / BALANCE.cell.height);
    const distance = Math.hypot(requestedAnchor.x / limitX, requestedAnchor.y / limitY);
    const scale = distance > 1 ? 1 / distance : 1;
    item.anchor = { x: requestedAnchor.x * scale, y: requestedAnchor.y * scale };
  }

  private resolveCollisions(movedId: number): void {
    const moved = this.items.find((item) => item.id === movedId);
    if (!moved || ORGANELLES[moved.type].placement === 'external') {
      return;
    }

    for (let iteration = 0; iteration < BALANCE.garage.collisionIterations; iteration += 1) {
      let changed = false;
      for (const other of this.items) {
        if (other.id === movedId || ORGANELLES[other.type].placement === 'external' || !this.overlaps(moved, other)) {
          continue;
        }
        let dx = (other.anchor.x - moved.anchor.x) * BALANCE.cell.width;
        let dy = (other.anchor.y - moved.anchor.y) * BALANCE.cell.height;
        let distance = Math.hypot(dx, dy);
        if (distance < 0.001) {
          const angle = (other.id * 2.399963229728653) % (Math.PI * 2);
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          distance = 1;
        }
        const push = (this.collisionRadius(moved) + this.collisionRadius(other) - distance) / distance;
        this.clampInternal(other, {
          x: other.anchor.x + dx / BALANCE.cell.width * push,
          y: other.anchor.y + dy / BALANCE.cell.height * push,
        });
        changed = true;
      }
      if (!changed) {
        return;
      }
    }

    const original = { ...moved.anchor };
    let bestAnchor = original;
    let bestOverlap = this.totalOverlap(moved);
    for (let ring = 1; ring <= BALANCE.garage.placementRings; ring += 1) {
      const radius = ring * 0.06;
      for (let step = 0; step < BALANCE.garage.placementSearchSteps; step += 1) {
        const angle = step / BALANCE.garage.placementSearchSteps * Math.PI * 2;
        this.clampInternal(moved, {
          x: original.x + Math.cos(angle) * radius,
          y: original.y + Math.sin(angle) * radius,
        });
        const overlap = this.totalOverlap(moved);
        if (overlap < bestOverlap) {
          bestOverlap = overlap;
          bestAnchor = { ...moved.anchor };
        }
        if (overlap === 0) {
          return;
        }
      }
    }
    moved.anchor = bestAnchor;
  }

  private overlaps(first: InstalledOrganelle, second: InstalledOrganelle): boolean {
    const dx = (first.anchor.x - second.anchor.x) * BALANCE.cell.width;
    const dy = (first.anchor.y - second.anchor.y) * BALANCE.cell.height;
    const minimumDistance = this.collisionRadius(first) + this.collisionRadius(second);
    return Math.hypot(dx, dy) < minimumDistance;
  }

  private totalOverlap(item: InstalledOrganelle): number {
    return this.items.reduce((sum, other) => {
      if (other.id === item.id || ORGANELLES[other.type].placement === 'external') {
        return sum;
      }
      const distance = Math.hypot(
        (item.anchor.x - other.anchor.x) * BALANCE.cell.width,
        (item.anchor.y - other.anchor.y) * BALANCE.cell.height,
      );
      return sum + Math.max(0, this.collisionRadius(item) + this.collisionRadius(other) - distance);
    }, 0);
  }

  private collisionRadius(item: InstalledOrganelle): number {
    const definition = ORGANELLES[item.type];
    return Math.max(definition.width, definition.height) * 0.35;
  }

  private deriveStats(items: readonly InstalledOrganelle[]): DerivedCellStats {
    let speedMultiplier = 1;
    let turnSpeed = BALANCE.cell.turnSpeed;
    let maxAtp = BALANCE.cell.maxAtp;
    let atpRegenPerSecond = BALANCE.cell.atpRegenPerSecond;
    let capacity = BALANCE.cell.capacity;
    let usedSlots = 0;
    let healingMultiplier = 1;

    for (const item of items) {
      const definition = ORGANELLES[item.type];
      speedMultiplier += definition.speedMultiplier ?? 0;
      turnSpeed += definition.turnSpeedBonus ?? 0;
      maxAtp += definition.maxAtpBonus ?? 0;
      atpRegenPerSecond += definition.atpRegenBonus ?? 0;
      capacity += definition.capacityBonus ?? 0;
      usedSlots += definition.slots;
      healingMultiplier += definition.healingMultiplierBonus ?? 0;
    }

    return {
      speed: BALANCE.cell.speed * speedMultiplier,
      turnSpeed,
      maxAtp,
      atpRegenPerSecond,
      capacity,
      usedSlots,
      healingMultiplier,
    };
  }
}

export const cellBuild = new CellBuild();