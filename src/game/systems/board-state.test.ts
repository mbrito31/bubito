import { describe, expect, it } from 'vitest';

import {
  canMove,
  cloneBoard,
  createInitialBoard,
  getTopAnimal,
  isComplete,
  moveAnimal,
  SHELF_CAPACITY,
  type BoardState,
} from './board-state.ts';

describe('board-state', () => {
  it('cria a fase inicial com duas prateleiras cheias e uma auxiliar vazia', () => {
    const board = createInitialBoard();

    expect(board.shelves).toHaveLength(3);
    expect(board.shelves.map((shelf) => shelf.length)).toEqual([6, 6, 0]);
    expect(board.stools).toEqual([null, null]);
  });

  it('retorna somente o animal do topo de uma prateleira', () => {
    const board = createInitialBoard();

    expect(getTopAnimal(board, { type: 'shelf', index: 0 })?.kind).toBe('dog');
    expect(getTopAnimal(board, { type: 'shelf', index: 0 })?.id).toBe(6);
  });

  it('move todos os animais iguais que estão juntos no lado direito', () => {
    const board = createInitialBoard();

    expect(moveAnimal(board, { type: 'shelf', index: 0 }, { type: 'shelf', index: 2 })).toBe(true);
    expect(board.shelves[0]).toEqual([
      expect.objectContaining({ kind: 'cat' }),
    ]);
    expect(board.shelves[2]).toHaveLength(5);
    expect(board.shelves[2].every((animal) => animal.kind === 'dog')).toBe(true);
  });

  it('não permite mover diretamente um animal que não está no lado direito', () => {
    const board = createInitialBoard();

    expect(moveAnimal(board, { type: 'shelf', index: 0 }, { type: 'stool', index: 0 })).toBe(false);
    expect(board.shelves[0]).toHaveLength(6);
    expect(board.stools[0]).toBeNull();
  });

  it('não permite ocupar um banquinho que já possui animal', () => {
    const board = createInitialBoard();
    const source = { type: 'shelf', index: 0 } as const;

    moveAnimal(board, source, { type: 'stool', index: 0 });

    expect(canMove(board, { type: 'shelf', index: 1 }, { type: 'stool', index: 0 })).toBe(false);
  });

  it('permite concluir o tutorial com a sequência planejada', () => {
    const board = createInitialBoard();

    expect(moveAnimal(board, { type: 'shelf', index: 1 }, { type: 'shelf', index: 2 })).toBe(true);
    expect(moveAnimal(board, { type: 'shelf', index: 0 }, { type: 'shelf', index: 1 })).toBe(true);
    expect(moveAnimal(board, { type: 'shelf', index: 0 }, { type: 'shelf', index: 2 })).toBe(true);

    expect(isComplete(board.shelves[1])).toBe(true);
    expect(isComplete(board.shelves[2])).toBe(true);
    expect(board.shelves[0]).toHaveLength(0);
  });

  it('permite colocar uma espécie somente em uma prateleira vazia ou da mesma espécie', () => {
    const board: BoardState = {
      shelves: [[
        { id: 1, kind: 'dog', label: '🐶', color: 1, accentColor: 2 },
      ], []],
      stools: [{ id: 2, kind: 'dog', label: '🐶', color: 1, accentColor: 2 }, null],
    };

    expect(canMove(board, { type: 'stool', index: 0 }, { type: 'shelf', index: 0 })).toBe(true);
    expect(moveAnimal(board, { type: 'stool', index: 0 }, { type: 'shelf', index: 0 })).toBe(true);
    expect(board.shelves[0]).toHaveLength(2);
  });

  it('recusa uma espécie diferente no topo da prateleira', () => {
    const board: BoardState = {
      shelves: [[
        { id: 1, kind: 'cat', label: '🐱', color: 1, accentColor: 2 },
      ]],
      stools: [{ id: 2, kind: 'dog', label: '🐶', color: 1, accentColor: 2 }, null],
    };

    expect(canMove(board, { type: 'stool', index: 0 }, { type: 'shelf', index: 0 })).toBe(false);
  });

  it('recusa uma prateleira cheia', () => {
    const board: BoardState = {
      shelves: [[...Array.from({ length: SHELF_CAPACITY }, (_, id) => ({
        id,
        kind: 'dog' as const,
        label: '🐶',
        color: 1,
        accentColor: 2,
      }))]],
      stools: [{ id: 99, kind: 'dog', label: '🐶', color: 1, accentColor: 2 }, null],
    };

    expect(canMove(board, { type: 'stool', index: 0 }, { type: 'shelf', index: 0 })).toBe(false);
  });

  it('identifica uma prateleira completa com seis animais da mesma espécie', () => {
    const board = createInitialBoard();
    const dogs = Array.from({ length: SHELF_CAPACITY }, (_, id) => ({
      id,
      kind: 'dog' as const,
      label: '🐶',
      color: 1,
      accentColor: 2,
    }));

    expect(isComplete(dogs)).toBe(true);
    expect(isComplete([...dogs.slice(0, 5), { ...dogs[5], kind: 'cat' }])).toBe(false);
    expect(isComplete(board.shelves[0])).toBe(false);
  });

  it('clona o estado sem compartilhar os arrays do tabuleiro original', () => {
    const board = createInitialBoard();
    const snapshot = cloneBoard(board);

    snapshot.shelves[0].pop();
    snapshot.stools[0] = board.shelves[0][0];

    expect(board.shelves[0]).toHaveLength(6);
    expect(board.stools[0]).toBeNull();
  });
});
