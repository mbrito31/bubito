import type { AnimalKind } from '../types/game.types.ts';

export interface LevelDefinition {
  number: number;
  name: string;
  shelves: AnimalKind[][];
}

/**
 * Cada fase foi montada com grupos de cinco animais e um animal-guia.
 * A sequência de resolução usa as prateleiras vazias como áreas auxiliares,
 * portanto não depende de uma distribuição aleatória.
 */
export const LEVELS: LevelDefinition[] = [
  {
    number: 1,
    name: 'Primeiros passos',
    shelves: [
      ['cat', 'dog', 'dog', 'dog', 'dog', 'dog'],
      ['dog', 'cat', 'cat', 'cat', 'cat', 'cat'],
      [],
    ],
  },
  {
    number: 2,
    name: 'Novos amigos',
    shelves: [
      ['cat', 'dog', 'dog', 'dog', 'dog', 'dog'],
      ['frog', 'cat', 'cat', 'cat', 'cat', 'cat'],
      ['dog', 'frog', 'frog', 'frog', 'frog', 'frog'],
      [],
      [],
    ],
  },
  {
    number: 3,
    name: 'Turma completa',
    shelves: [
      ['cat', 'dog', 'dog', 'dog', 'dog', 'dog'],
      ['parrot', 'cat', 'cat', 'cat', 'cat', 'cat'],
      ['rabbit', 'parrot', 'parrot', 'parrot', 'parrot', 'parrot'],
      ['dog', 'rabbit', 'rabbit', 'rabbit', 'rabbit', 'rabbit'],
      [],
      [],
      [],
    ],
  },
];

export function getLevelDefinition(levelNumber: number): LevelDefinition {
  return LEVELS.find((level) => level.number === levelNumber) ?? createGeneratedLevel(levelNumber);
}

function createGeneratedLevel(levelNumber: number): LevelDefinition {
  const speciesCount = getSpeciesCount(levelNumber);
  const random = createSeededRandom(levelNumber);
  const species = shuffle([
    'dog',
    'cat',
    'parrot',
    'frog',
    'rabbit',
  ] as AnimalKind[], random).slice(0, speciesCount);

  const solvedGroups = species.map((kind, index) => {
    const guide = species[(index + 1) % species.length];
    return [guide, ...Array.from({ length: 5 }, () => kind)];
  });
  const emptyShelfCount = speciesCount - 1;
  const shelves = shuffle(
    [...solvedGroups, ...Array.from({ length: emptyShelfCount }, () => [] as AnimalKind[])],
    random,
  );

  return {
    number: levelNumber,
    name: levelNumber === 7 ? 'Checkpoint difícil' : `Desafio ${levelNumber}`,
    shelves,
  };
}

function getSpeciesCount(levelNumber: number): number {
  if (levelNumber <= 4) {
    return 3;
  }
  if (levelNumber <= 6) {
    return 4;
  }
  return 5;
}

function createSeededRandom(seed: number): () => number {
  let value = (seed * 9301 + 49297) % 233280;
  return () => {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}
