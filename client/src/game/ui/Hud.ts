import type { CellStats } from '@biologus/shared';

interface HudState extends CellStats {
  dna: number;
}

export class Hud {
  private readonly hpValue = this.getElement('hp-value');
  private readonly membraneValue = this.getElement('membrane-value');
  private readonly atpValue = this.getElement('atp-value');
  private readonly dnaValue = this.getElement('dna-value');
  private readonly hpBar = this.getElement('hp-bar');
  private readonly membraneBar = this.getElement('membrane-bar');
  private readonly atpBar = this.getElement('atp-bar');

  render(state: HudState): void {
    this.hpValue.textContent = `${state.hp} / ${state.maxHp}`;
    this.membraneValue.textContent = `${state.membrane} / ${state.maxMembrane}`;
    this.atpValue.textContent = `${state.atp} / ${state.maxAtp}`;
    this.dnaValue.textContent = state.dna.toFixed(2);

    this.hpBar.style.transform = `scaleX(${state.hp / state.maxHp})`;
    this.membraneBar.style.transform = `scaleX(${state.membrane / state.maxMembrane})`;
    this.atpBar.style.transform = `scaleX(${state.atp / state.maxAtp})`;
  }

  private getElement(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
      throw new Error(`Missing HUD element: ${id}`);
    }
    return element;
  }
}
