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

  install(type: OrganelleType): string | null {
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
    const anchor = anchors[installedOfType % anchors.length];
    this.items.push({ id: this.nextId, type, anchor: { ...anchor } });
    this.nextId += 1;
    this.inventory[type] -= 1;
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

  move(id: number, requestedAnchor: Vector2): void {
    const item = this.items.find((candidate) => candidate.id === id);
    if (!item) {
      return;
    }

    if (item.type === 'flagellum') {
      const length = Math.hypot(requestedAnchor.x, requestedAnchor.y);
      const scale = length > 0 ? 0.5 / length : 0;
      item.anchor = length > 0
        ? { x: requestedAnchor.x * scale, y: requestedAnchor.y * scale }
        : { x: 0, y: 0.5 };
    } else {
      const length = Math.hypot(requestedAnchor.x / 0.42, requestedAnchor.y / 0.42);
      const scale = length > 1 ? 1 / length : 1;
      item.anchor = { x: requestedAnchor.x * scale, y: requestedAnchor.y * scale };
    }
    this.revision += 1;
  }

  private deriveStats(items: readonly InstalledOrganelle[]): DerivedCellStats {
    let speedMultiplier = 1;
    let maxAtp = BALANCE.cell.maxAtp;
    let atpRegenPerSecond = BALANCE.cell.atpRegenPerSecond;
    let capacity = BALANCE.cell.capacity;
    let usedSlots = 0;
    let healingMultiplier = 1;

    for (const item of items) {
      const definition = ORGANELLES[item.type];
      speedMultiplier += definition.speedMultiplier ?? 0;
      maxAtp += definition.maxAtpBonus ?? 0;
      atpRegenPerSecond += definition.atpRegenBonus ?? 0;
      capacity += definition.capacityBonus ?? 0;
      usedSlots += definition.slots;
      healingMultiplier += definition.healingMultiplierBonus ?? 0;
    }

    return {
      speed: BALANCE.cell.speed * speedMultiplier,
      maxAtp,
      atpRegenPerSecond,
      capacity,
      usedSlots,
      healingMultiplier,
    };
  }
}

export const cellBuild = new CellBuild();