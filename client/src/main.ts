import Phaser from 'phaser';
import { GameScene } from './game/scenes/GameScene';
import { cellBuild } from './game/state/CellBuild';
import { Garage } from './game/ui/Garage';
import './style.css';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#062e33',
  disableContextMenu: true,
  input: {
    activePointers: 3,
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  physics: {
    default: 'arcade',
    arcade: {
      debug: false,
    },
  },
  scene: [GameScene],
};

export const game = new Phaser.Game(config);

const refreshScale = (): void => {
  requestAnimationFrame(() => game.scale.refresh());
};
window.addEventListener('orientationchange', refreshScale);
window.visualViewport?.addEventListener('resize', refreshScale);

const fullscreenButton = document.querySelector<HTMLButtonElement>('#fullscreen-toggle');
const fullscreenLabel = fullscreenButton?.querySelector('span');

const updateFullscreenButton = (): void => {
  if (!fullscreenButton) {
    return;
  }
  const isFullscreen = document.fullscreenElement !== null;
  const label = isFullscreen ? 'Обычный режим' : 'Полноэкранный режим';
  fullscreenButton.setAttribute('aria-label', label);
  fullscreenButton.setAttribute('aria-pressed', String(isFullscreen));
  fullscreenButton.title = label;
  if (fullscreenLabel) {
    fullscreenLabel.textContent = label;
  }
  refreshScale();
};

if (fullscreenButton) {
  fullscreenButton.hidden = !document.fullscreenEnabled
    || typeof document.documentElement.requestFullscreen !== 'function';
  fullscreenButton.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      fullscreenButton.hidden = true;
    }
  });
  document.addEventListener('fullscreenchange', updateFullscreenButton);
  updateFullscreenButton();
}

new Garage(cellBuild);
