import { describe, expect, it } from 'vitest';

import { getLevelDefinition } from './level-data.ts';

describe('level-data', () => {
  it('gera níveis 4 a 7 com dificuldade progressiva', () => {
    expect(getLevelDefinition(4).shelves).toHaveLength(5);
    expect(getLevelDefinition(5).shelves).toHaveLength(7);
    expect(getLevelDefinition(6).shelves).toHaveLength(7);
    expect(getLevelDefinition(7).shelves).toHaveLength(9);
  });

  it('mantém seis animais de cada espécie e prateleiras auxiliares vazias', () => {
    for (let levelNumber = 4; levelNumber <= 7; levelNumber += 1) {
      const level = getLevelDefinition(levelNumber);
      const animals = level.shelves.flat();
      const counts = new Map<string, number>();

      animals.forEach((animal) => counts.set(animal, (counts.get(animal) ?? 0) + 1));

      expect(level.shelves.filter((shelf) => shelf.length === 0).length).toBeGreaterThan(0);
      expect([...counts.values()].every((count) => count === 6)).toBe(true);
      expect(level.shelves.filter((shelf) => shelf.length > 0).every((shelf) => shelf.length === 6)).toBe(true);
    }
  });

  it('continua gerando níveis depois do checkpoint', () => {
    const levelSeven = getLevelDefinition(7);
    const levelEight = getLevelDefinition(8);

    expect(levelSeven.name).toBe('Checkpoint difícil');
    expect(levelEight.number).toBe(8);
    expect(levelEight.shelves).toHaveLength(9);
  });

  it('produz a mesma fase para o mesmo número de nível', () => {
    expect(getLevelDefinition(7)).toEqual(getLevelDefinition(7));
  });
});
