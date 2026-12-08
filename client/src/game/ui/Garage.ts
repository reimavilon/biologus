import {
  BALANCE,
  ORGANELLES,
  type InstalledOrganelle,
  type OrganelleType,
} from '@biologus/shared';
import type { CellBuild } from '../state/CellBuild';

const ORGANELLE_TYPES: OrganelleType[] = ['flagellum', 'mitochondrion', 'nucleus', 'lysosomes'];

export class Garage {
  private readonly root = this.getElement('garage');
  private readonly assembly = this.getElement('garage-assembly');
  private readonly message = this.getElement('garage-message');

  constructor(private readonly build: CellBuild) {
    this.getElement('garage-start').addEventListener('click', () => {
      this.root.hidden = true;
      this.getElement('hud').hidden = false;
    });
    this.render();
  }

  private render(): void {
    const stats = this.build.stats;
    this.getElement('garage-capacity').textContent = `${stats.usedSlots} / ${stats.capacity}`;
    this.getElement('garage-speed').textContent = stats.speed.toFixed(1);
    this.getElement('garage-atp').textContent = `${stats.maxAtp}`;
    this.getElement('garage-regen').textContent = stats.atpRegenPerSecond.toFixed(1);
    this.getElement('garage-healing').textContent = `×${stats.healingMultiplier.toFixed(1)}`;

    const inventory = this.getElement('garage-inventory');
    inventory.innerHTML = ORGANELLE_TYPES.map((type) => {
      const definition = ORGANELLES[type];
      const count = this.build.getInventoryCount(type);
      return `
        <article class="organelle-card">
          <img src="/assets/organelles/tier1/${definition.asset}" alt="" />
          <div>
            <strong>${definition.name}</strong>
            <span>${definition.slots} слот(а) · в инвентаре: ${count}</span>
          </div>
          <button type="button" data-install="${type}" ${count === 0 ? 'disabled' : ''}>Установить</button>
        </article>`;
    }).join('');
    inventory.querySelectorAll<HTMLButtonElement>('[data-install]').forEach((button) => {
      button.addEventListener('click', () => {
        const error = this.build.install(button.dataset.install as OrganelleType);
        this.message.textContent = error ?? 'Органелла установлена. Перетащи её при необходимости.';
        this.render();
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
      element.className = `installed-organelle ${item.type === 'flagellum' ? 'external' : 'internal'}`;
      element.title = `${definition.name}: перетащить точку крепления`;
      element.innerHTML = `<img src="/assets/organelles/tier1/${definition.asset}" alt="${definition.name}" draggable="false" />`;
      this.assembly.append(element);
      this.positionOrganelle(element, item);
      this.bindDrag(element, item);
    }
  }

  private positionOrganelle(element: HTMLButtonElement, item: InstalledOrganelle): void {
    const definition = ORGANELLES[item.type];
    element.style.left = `${50 + item.anchor.x * 100}%`;
    element.style.top = `${50 + item.anchor.y * 100}%`;
    element.style.width = `${definition.width / BALANCE.cell.width * 100}%`;

    if (item.type === 'flagellum') {
      const outwardAngle = Math.atan2(item.anchor.y, item.anchor.x);
      element.style.height = `${definition.height / BALANCE.cell.height * 100}%`;
      element.style.transformOrigin = '0 50%';
      element.style.transform = `translateY(-50%) rotate(${outwardAngle}rad)`;
    } else {
      element.style.transform = 'translate(-50%, -50%)';
    }
  }

  private bindDrag(element: HTMLButtonElement, item: InstalledOrganelle): void {
    element.addEventListener('pointerdown', (event) => {
      element.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    element.addEventListener('pointermove', (event) => {
      if (!element.hasPointerCapture(event.pointerId)) {
        return;
      }
      const bounds = this.assembly.getBoundingClientRect();
      this.build.move(item.id, {
        x: (event.clientX - bounds.left) / bounds.width - 0.5,
        y: (event.clientY - bounds.top) / bounds.height - 0.5,
      });
      this.positionOrganelle(element, item);
    });
    element.addEventListener('pointerup', (event) => {
      element.releasePointerCapture(event.pointerId);
      this.message.textContent = 'Новая точка крепления сохранена.';
    });
  }

  private getElement(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
      throw new Error(`Missing garage element: ${id}`);
    }
    return element;
  }
}
