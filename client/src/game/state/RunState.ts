import { BALANCE, type CellStats } from '@biologus/shared';

export class RunState implements CellStats {
  readonly maxHp = BALANCE.cell.maxHp;
  readonly maxMembrane = BALANCE.cell.maxMembrane;
  readonly maxAtp = BALANCE.cell.maxAtp;

  hp = this.maxHp;
  membrane = this.maxMembrane;
  atp = this.maxAtp;
  dna = 0;
  collectedFood = 0;

  collectFood(): void {
    this.collectedFood += 1;
    this.dna = this.collectedFood * BALANCE.food.dnaPerItem;
  }
}
