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
new Garage(cellBuild);
