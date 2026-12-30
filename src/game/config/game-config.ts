import Phaser from 'phaser';

import { GameScene } from '../scenes/GameScene.ts';

export const GAME_WIDTH = 450;
export const GAME_HEIGHT = 800;

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: '#b9e9ee',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  render: {
    antialias: true,
    roundPixels: true,
  },
  input: {
    activePointers: 2,
  },
  audio: {
    noAudio: true,
  },
  scene: [GameScene],
};
