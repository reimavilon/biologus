import { BALANCE, type CellStats, type DerivedCellStats } from '@biologus/shared';

export class RunState implements CellStats {
  readonly maxHp = BALANCE.cell.maxHp;
  readonly maxMembrane = BALANCE.cell.maxMembrane;
  maxAtp: number;
  speed: number;
  turnSpeed: number;
  atpRegenPerSecond: number;
  healingMultiplier: number;

  hp = this.maxHp;
  membrane = this.maxMembrane;
  atp: number;
  dna = 0;
  collectedFood = 0;

  constructor(stats: DerivedCellStats) {
    this.maxAtp = stats.maxAtp;
    this.atp = stats.maxAtp;
    this.speed = stats.speed;
    this.turnSpeed = stats.turnSpeed;
    this.atpRegenPerSecond = stats.atpRegenPerSecond;
    this.healingMultiplier = stats.healingMultiplier;
  }

  applyBuild(stats: DerivedCellStats): void {
    this.maxAtp = stats.maxAtp;
    this.atp = stats.maxAtp;
    this.speed = stats.speed;
    this.turnSpeed = stats.turnSpeed;
    this.atpRegenPerSecond = stats.atpRegenPerSecond;
    this.healingMultiplier = stats.healingMultiplier;
  }

  collectFood(): void {
    this.collectedFood += 1;
    this.dna = this.collectedFood * BALANCE.food.dnaPerItem;
  }
}
