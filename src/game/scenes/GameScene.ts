import Phaser from 'phaser';

import { GAME_HEIGHT, GAME_WIDTH } from '../config/game-config.ts';
import {
  canMove,
  cloneBoard,
  createBoardFromLevel,
  createInitialBoard,
  getTopAnimal,
  isComplete,
  moveAnimal,
  type AnimalToken,
  type BoardLocation,
  type BoardState,
} from '../systems/board-state.ts';
import { getLevelDefinition } from '../levels/level-data.ts';

const COLORS = {
  sky: 0xb9e9ee,
  skyLight: 0xe9fbf7,
  cream: 0xfff3d7,
  brown: 0x8c5235,
  brownDark: 0x643b2b,
  purple: 0x9b5de5,
  purpleDark: 0x7040ab,
  yellow: 0xffca5c,
  green: 0x68c779,
  blue: 0x68b8e8,
};

export class GameScene extends Phaser.Scene {
  private readonly shelfStartY = 220;
  private readonly shelfCapacity = 6;
  private boardLayer!: Phaser.GameObjects.Container;
  private board: BoardState = createInitialBoard();
  private selectedSource: BoardLocation | null = null;
  private history: BoardState[] = [];
  private readonly animalViews = new Map<number, Phaser.GameObjects.Container>();
  private isAnimatingCompletion = false;
  private score = 0;
  private currentLevel = 1;
  private scoreText?: Phaser.GameObjects.Text;
  private levelText?: Phaser.GameObjects.Text;
  private statusText?: Phaser.GameObjects.Text;
  private difficultyModal?: Phaser.GameObjects.Container;

  public constructor() {
    super('GameScene');
  }

  public create(): void {
    this.createBackground();
    this.createHeader();
    this.boardLayer = this.add.container(0, 0);
    this.renderBoard();
    this.createStools();
    this.createFooter();
    this.input.on('pointerdown', this.handlePointerDown, this);
  }

  private createBackground(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, COLORS.sky);

    for (let index = 0; index < 7; index += 1) {
      const x = 35 + index * 72;
      const y = 125 + (index % 2) * 28;
      this.add.circle(x, y, 42, COLORS.skyLight, 0.38);
      this.add.circle(x + 30, y + 8, 32, COLORS.skyLight, 0.38);
    }

    this.add.ellipse(GAME_WIDTH / 2, GAME_HEIGHT - 105, 390, 110, COLORS.cream, 0.75);
  }

  private createHeader(): void {
    this.addRoundedPanel(18, 18, 70, 58, COLORS.purple, COLORS.purpleDark, 18);
    this.add.text(53, 47, '⚙', { fontSize: '29px' }).setOrigin(0.5);

    this.addRoundedPanel(98, 18, 166, 58, COLORS.cream, COLORS.brown, 18);
    this.levelText = this.add.text(181, 38, 'NÍVEL 1', {
      color: '#603f32',
      fontFamily: 'Trebuchet MS, sans-serif',
      fontSize: '23px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(181, 60, 'toque para organizar', {
      color: '#9b6a50',
      fontSize: '10px',
    }).setOrigin(0.5);

    this.add.text(300, 45, '🏠  🏠', { fontSize: '28px' }).setOrigin(0.5);

    this.addRoundedPanel(350, 18, 82, 58, COLORS.cream, COLORS.brown, 18);
    this.scoreText = this.add.text(391, 36, '⭐ 0', {
      color: '#71442c',
      fontSize: '17px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(391, 60, 'pontos', { color: '#9b6a50', fontSize: '11px' }).setOrigin(0.5);
  }

  private renderBoard(): void {
    this.animalViews.clear();
    this.boardLayer.removeAll(true);

    this.board.shelves.forEach((shelf, shelfIndex) => {
      const y = this.getShelfY(shelfIndex);
      this.addShelf(y, shelfIndex);

      shelf.forEach((animal, animalIndex) => {
        const x = this.getAnimalX(animalIndex);
        const isTop = animalIndex === shelf.length - 1;
        this.addAnimal(animal, x, y - 31, isTop ? { type: 'shelf', index: shelfIndex } : null);
      });
    });

    this.board.stools.forEach((animal, stoolIndex) => {
      if (animal) {
        this.addAnimal(animal, 145 + stoolIndex * 160, 597, { type: 'stool', index: stoolIndex });
      }
    });
  }

  private addShelf(y: number, shelfIndex: number): void {
    this.boardLayer.add(this.add.rectangle(GAME_WIDTH / 2, y + 20, 390, 21, COLORS.brownDark, 0.2));
    this.boardLayer.add(this.add.rectangle(GAME_WIDTH / 2, y + 11, 390, 19, COLORS.brown));
    this.boardLayer.add(this.add.rectangle(GAME_WIDTH / 2, y + 1, 382, 9, COLORS.yellow));
    this.boardLayer.add(this.add.circle(52, y + 20, 8, COLORS.brownDark));
    this.boardLayer.add(this.add.circle(398, y + 20, 8, COLORS.brownDark));
    this.boardLayer.add(this.add.text(GAME_WIDTH / 2, y + 9, '🐾', { fontSize: '17px' }).setOrigin(0.5));

    for (let emptyIndex = this.board.shelves[shelfIndex].length; emptyIndex < this.shelfCapacity; emptyIndex += 1) {
      const emptySlot = this.add.graphics();
      const slotX = this.getAnimalX(emptyIndex);
      emptySlot.fillStyle(0xffffff, 0.28);
      emptySlot.fillRoundedRect(slotX - 29, y - 60, 58, 58, 15);
      emptySlot.lineStyle(3, COLORS.cream, 0.95);
      emptySlot.strokeRoundedRect(slotX - 29, y - 60, 58, 58, 15);
      this.boardLayer.add(emptySlot);
      this.boardLayer.add(this.add.text(slotX, y - 31, '＋', {
        color: '#ffffff',
        fontSize: '24px',
        fontStyle: 'bold',
      }).setOrigin(0.5));
    }

    const target = this.add.rectangle(GAME_WIDTH / 2, y - 24, 400, 76, 0xffffff, 0);
    this.boardLayer.add(target);
  }

  private addAnimal(animal: AnimalToken, x: number, y: number, source: BoardLocation | null): void {
    const container = this.add.container(x, y);
    const body = this.add.circle(0, 0, 30, animal.color);
    body.setStrokeStyle(3, animal.accentColor, 0.75);
    container.add(body);
    container.add(this.add.text(0, 1, animal.label, { fontSize: '35px' }).setOrigin(0.5));
    container.add(this.add.circle(-10, -35, 3, COLORS.cream));
    container.add(this.add.circle(11, -37, 4, COLORS.cream));

    if (source && this.isSelected(source)) {
      body.setStrokeStyle(5, COLORS.yellow, 1);
      container.setScale(1.08);
    }

    if (source) {
      container.setSize(60, 60);
    }

    this.boardLayer.add(container);
    this.animalViews.set(animal.id, container);
    this.tweens.add({
      targets: container,
      y: y - 2,
      duration: 1200 + Math.random() * 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
      delay: Math.random() * 700,
    });
  }

  private createStools(): void {
    [145, 305].forEach((x) => {
      this.add.ellipse(x, 625, 112, 32, COLORS.brownDark, 0.22);
      this.add.rectangle(x - 31, 660, 13, 68, COLORS.brownDark).setAngle(10);
      this.add.rectangle(x + 18, 660, 13, 68, COLORS.brownDark).setAngle(-10);
      this.add.ellipse(x, 635, 104, 41, COLORS.purpleDark);
      this.add.ellipse(x, 628, 98, 34, COLORS.purple);
      this.add.text(x, 628, '🐾', { fontSize: '21px' }).setOrigin(0.5);

      const target = this.add.rectangle(x, 590, 110, 75, 0xffffff, 0);
      const stoolIndex = x === 145 ? 0 : 1;
      target.setData('stoolIndex', stoolIndex);
    });
  }

  private createFooter(): void {
    this.addRoundedPanel(12, 708, 426, 79, COLORS.cream, COLORS.brown, 28);
    this.addFooterButton(88, 748, '↩', 'voltar', COLORS.blue, 34, () => this.undo());
    this.addFooterButton(225, 748, '⤨', 'misturar', COLORS.purple, 38, () => this.showMessage('Embaralhar ficará disponível nas próximas fases'));
    this.addFooterButton(362, 748, '＋', 'prateleira', COLORS.green, 34, () => this.showMessage('Prateleira extra ficará disponível em breve'));
    this.statusText = this.add.text(GAME_WIDTH / 2, 690, 'Escolha um animal para começar', {
      color: '#704b3c',
      fontSize: '13px',
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  private addFooterButton(x: number, y: number, icon: string, label: string, color: number, fontSize: number, callback: () => void): void {
    const button = this.addRoundedPanel(x - 52, y - 28, 104, 55, color, COLORS.brownDark, 19);
    this.add.text(x, y - 3, icon, { fontSize: `${fontSize}px`, color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
    this.add.text(x, y + 41, label, { fontSize: '10px', color: '#684332', fontStyle: 'bold' }).setOrigin(0.5);

    button.setInteractive();
    if (button.input) {
      button.input.cursor = 'pointer';
    }
    button.on('pointerdown', callback);
    button.on('pointerover', () => button.setAlpha(0.82));
    button.on('pointerout', () => button.setAlpha(1));
  }

  private selectSource(source: BoardLocation): void {
    if (this.isAnimatingCompletion) {
      return;
    }

    this.selectedSource = source;
    const animal = getTopAnimal(this.board, source);
    this.statusText?.setText(animal ? `${animal.label} selecionado — escolha um destino` : 'Escolha um animal para começar');
    this.renderBoard();
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.isAnimatingCompletion) {
      return;
    }

    const x = pointer.x;
    const y = pointer.y;

    for (let shelfIndex = 0; shelfIndex < this.board.shelves.length; shelfIndex += 1) {
      const shelf = this.board.shelves[shelfIndex];
      const shelfY = this.getShelfY(shelfIndex);

      const animalIndex = shelf.length - 1;
      if (animalIndex >= 0) {
        const animalX = this.getAnimalX(animalIndex);
        const animalY = shelfY - 31;
        if (Math.abs(x - animalX) <= 34 && Math.abs(y - animalY) <= 38) {
          this.selectSource({ type: 'shelf', index: shelfIndex });
          return;
        }
      }

      if (x >= 25 && x <= GAME_WIDTH - 25 && y >= shelfY - 62 && y <= shelfY + 16) {
        this.tryMoveTo({ type: 'shelf', index: shelfIndex });
        return;
      }
    }

    for (let stoolIndex = 0; stoolIndex < this.board.stools.length; stoolIndex += 1) {
      const stoolX = 145 + stoolIndex * 160;
      if (Math.abs(x - stoolX) <= 55 && y >= 550 && y <= 665) {
        const location = { type: 'stool' as const, index: stoolIndex };
        if (!this.selectedSource && this.board.stools[stoolIndex]) {
          this.selectSource(location);
        } else {
          this.tryMoveTo(location);
        }
        return;
      }
    }
  }

  private tryMoveTo(destination: BoardLocation): void {
    if (this.isAnimatingCompletion) {
      return;
    }

    if (!this.selectedSource) {
      this.showMessage('Toque primeiro em um animal');
      return;
    }

    if (!canMove(this.board, this.selectedSource, destination)) {
      this.showMessage('Esse movimento não é permitido');
      return;
    }

    this.history.push(cloneBoard(this.board));
    moveAnimal(this.board, this.selectedSource, destination);
    this.selectedSource = null;
    this.renderBoard();

    const completedShelves = this.board.shelves
      .map((shelf, index) => (isComplete(shelf) ? index : -1))
      .filter((index) => index >= 0);

    if (completedShelves.length > 0) {
      this.animateCompletedShelves(completedShelves);
      return;
    }

    this.statusText?.setText('Movimento realizado — escolha outro animal');
  }

  private animateCompletedShelves(shelfIndexes: number[]): void {
    this.isAnimatingCompletion = true;
    this.statusText?.setText('Comemoração! Os bichinhos estão indo para casa...');

    const completedAnimals = shelfIndexes.flatMap((shelfIndex) => this.board.shelves[shelfIndex]);
    let remainingAnimations = completedAnimals.length;

    if (remainingAnimations === 0) {
      this.finishCompletedShelves(shelfIndexes);
      return;
    }

    completedAnimals.forEach((animal, animalIndex) => {
      const view = this.animalViews.get(animal.id);
      if (!view) {
        remainingAnimations -= 1;
        if (remainingAnimations === 0) {
          this.finishCompletedShelves(shelfIndexes);
        }
        return;
      }

      const houseX = animal.id % 2 === 0 ? 282 : 330;
      this.tweens.add({
        targets: view,
        x: houseX,
        y: 45,
        scale: 1.2,
        alpha: 0,
        duration: 650,
        delay: animalIndex * 55,
        ease: 'Back.in',
        onComplete: () => {
          remainingAnimations -= 1;
          if (remainingAnimations === 0) {
            this.finishCompletedShelves(shelfIndexes);
          }
        },
      });
    });
  }

  private finishCompletedShelves(shelfIndexes: number[]): void {
    this.score += shelfIndexes.length * 100;
    shelfIndexes.forEach((shelfIndex) => {
      this.board.shelves[shelfIndex] = [];
    });
    this.scoreText?.setText(`⭐ ${this.score}`);
    this.renderBoard();

    if (this.isBoardEmpty()) {
      this.handleVictory();
      return;
    }

    this.isAnimatingCompletion = false;
    this.statusText?.setText(`Prateleira completa! +${shelfIndexes.length * 100} pontos`);
  }

  private handleVictory(): void {
    const nextLevel = getLevelDefinition(this.currentLevel + 1);
    this.isAnimatingCompletion = true;
    this.statusText?.setText(`🏆 Vitória no nível ${this.currentLevel}! Próximo nível...`);

    if (nextLevel.number === this.currentLevel) {
      this.isAnimatingCompletion = false;
      this.statusText?.setText('🏆 Vitória! Todos os níveis disponíveis foram concluídos');
      return;
    }

    this.time.delayedCall(1400, () => this.loadLevel(nextLevel.number));
  }

  private loadLevel(levelNumber: number): void {
    this.currentLevel = levelNumber;
    this.board = createBoardFromLevel(levelNumber);
    this.history = [];
    this.selectedSource = null;
    this.isAnimatingCompletion = false;
    this.levelText?.setText(`NÍVEL ${levelNumber}`);
    this.renderBoard();
    this.statusText?.setText(`Nível ${levelNumber}: organize os bichinhos`);

    if (levelNumber === 7) {
      this.showDifficultyCheckpoint();
    }
  }

  private isBoardEmpty(): boolean {
    return this.board.shelves.every((shelf) => shelf.length === 0)
      && this.board.stools.every((stool) => stool === null);
  }

  private showDifficultyCheckpoint(): void {
    this.isAnimatingCompletion = true;
    const modal = this.add.container(0, 0).setDepth(1000);
    this.difficultyModal = modal;

    modal.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x241d3a, 0.76));

    const panel = this.add.graphics();
    panel.fillStyle(0xfff3d7, 1);
    panel.fillRoundedRect(42, 238, 366, 270, 30);
    panel.lineStyle(4, COLORS.purpleDark, 0.95);
    panel.strokeRoundedRect(42, 238, 366, 270, 30);
    modal.add(panel);

    modal.add(this.add.text(GAME_WIDTH / 2, 285, 'CHECKPOINT', {
      color: '#9b5de5',
      fontSize: '18px',
      fontStyle: 'bold',
    }).setOrigin(0.5));
    modal.add(this.add.text(GAME_WIDTH / 2, 340, 'DIFÍCIL', {
      color: '#643b2b',
      fontSize: '42px',
      fontStyle: 'bold',
    }).setOrigin(0.5));
    modal.add(this.add.text(GAME_WIDTH / 2, 390, 'A partir daqui, os desafios\nficam mais complexos!', {
      align: 'center',
      color: '#704b3c',
      fontSize: '16px',
      lineSpacing: 6,
    }).setOrigin(0.5));

    const continueButton = this.add.graphics();
    continueButton.fillStyle(COLORS.purple, 1);
    continueButton.fillRoundedRect(112, 445, 226, 48, 18);
    continueButton.lineStyle(3, COLORS.purpleDark, 0.9);
    continueButton.strokeRoundedRect(112, 445, 226, 48, 18);
    continueButton.setInteractive();
    continueButton.on('pointerdown', () => this.closeDifficultyCheckpoint());
    modal.add(continueButton);
    modal.add(this.add.text(GAME_WIDTH / 2, 469, 'CONTINUAR', {
      color: '#ffffff',
      fontSize: '16px',
      fontStyle: 'bold',
    }).setOrigin(0.5));
  }

  private closeDifficultyCheckpoint(): void {
    this.difficultyModal?.destroy(true);
    this.difficultyModal = undefined;
    this.isAnimatingCompletion = false;
    this.statusText?.setText('Nível 7: organize os bichinhos');
  }

  private undo(): void {
    const previous = this.history.pop();
    if (!previous) {
      this.showMessage('Nada para desfazer');
      return;
    }

    this.board = previous;
    this.selectedSource = null;
    this.renderBoard();
    this.statusText?.setText('Movimento desfeito');
  }

  private showMessage(message: string): void {
    this.statusText?.setText(message);
  }

  private isSelected(location: BoardLocation): boolean {
    return this.selectedSource?.type === location.type
      && this.selectedSource.index === location.index;
  }

  private getAnimalX(index: number): number {
    return 42 + index * 73;
  }

  private getShelfY(index: number): number {
    const shelfCount = this.board.shelves.length;
    if (shelfCount <= 3) {
      return this.shelfStartY + index * 145;
    }

    const startY = shelfCount <= 5 ? 170 : 130;
    const spacing = shelfCount <= 5 ? 95 : (shelfCount >= 9 ? 55 : 70);
    return startY + index * spacing;
  }

  private addRoundedPanel(x: number, y: number, width: number, height: number, color: number, strokeColor: number, radius: number): Phaser.GameObjects.Graphics {
    const panel = this.add.graphics();
    panel.fillStyle(color, 1);
    panel.fillRoundedRect(x, y, width, height, radius);
    panel.lineStyle(3, strokeColor, 0.85);
    panel.strokeRoundedRect(x, y, width, height, radius);
    return panel;
  }
}
