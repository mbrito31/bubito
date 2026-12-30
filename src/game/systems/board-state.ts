import type { AnimalKind, AnimalPlaceholder, ShelfPlaceholder } from '../types/game.types';
import { getLevelDefinition } from '../levels/level-data.ts';

export interface AnimalToken extends AnimalPlaceholder {
  id: number;
}

export interface BoardState {
  shelves: AnimalToken[][];
  stools: Array<AnimalToken | null>;
}

export type BoardLocation =
  | { type: 'shelf'; index: number }
  | { type: 'stool'; index: number };

export const SHELF_CAPACITY = 6;
export const STOOL_COUNT = 2;

const ANIMAL_DATA: Record<AnimalKind, Omit<AnimalPlaceholder, 'kind'>> = {
  dog: { label: '🐶', color: 0xf1b36a, accentColor: 0x643b2b },
  cat: { label: '🐱', color: 0xe5a0b3, accentColor: 0x8d5a70 },
  parrot: { label: '🦜', color: 0xf26c62, accentColor: 0x2e9d72 },
  frog: { label: '🐸', color: 0x79c95b, accentColor: 0x3e8f4a },
  rabbit: { label: '🐰', color: 0xf8dce2, accentColor: 0xdd829d },
};

export function createInitialBoard(): BoardState {
  return createBoardFromLevel(1);
}

export function createBoardFromLevel(levelNumber: number): BoardState {
  const layouts: AnimalKind[][] = getLevelDefinition(levelNumber).shelves;
  let nextId = 1;

  return {
    shelves: layouts.map((layout) => layout.map((kind) => createToken(kind, nextId++))),
    stools: Array.from({ length: STOOL_COUNT }, () => null),
  };
}

export function cloneBoard(state: BoardState): BoardState {
  return {
    shelves: state.shelves.map((shelf) => [...shelf]),
    stools: [...state.stools],
  };
}

export function getTopAnimal(state: BoardState, location: BoardLocation): AnimalToken | null {
  if (location.type === 'stool') {
    return state.stools[location.index] ?? null;
  }

  const shelf = state.shelves[location.index];
  return shelf?.[shelf.length - 1] ?? null;
}

export function getMovableGroup(state: BoardState, location: BoardLocation): AnimalToken[] {
  if (location.type === 'stool') {
    const animal = state.stools[location.index];
    return animal ? [animal] : [];
  }

  const shelf = state.shelves[location.index];
  if (!shelf || shelf.length === 0) {
    return [];
  }

  const topAnimal = shelf[shelf.length - 1];
  let groupStart = shelf.length - 1;
  while (groupStart > 0 && shelf[groupStart - 1].kind === topAnimal.kind) {
    groupStart -= 1;
  }

  return shelf.slice(groupStart);
}

export function canMove(state: BoardState, source: BoardLocation, destination: BoardLocation): boolean {
  const group = getMovableGroup(state, source);
  if (group.length === 0 || isSameLocation(source, destination) || isSameShelf(source, destination)) {
    return false;
  }

  if (destination.type === 'stool') {
    return group.length === 1 && state.stools[destination.index] === null;
  }

  const shelf = state.shelves[destination.index];
  if (!shelf || shelf.length >= SHELF_CAPACITY) {
    return false;
  }

  const lastAnimal = shelf[shelf.length - 1];
  return !lastAnimal || lastAnimal.kind === group[0].kind;
}

export function moveAnimal(state: BoardState, source: BoardLocation, destination: BoardLocation): boolean {
  if (!canMove(state, source, destination)) {
    return false;
  }

  const group = removeAnimalGroup(state, source);
  if (group.length === 0) {
    return false;
  }

  if (destination.type === 'stool') {
    state.stools[destination.index] = group[0];
  } else {
    state.shelves[destination.index].push(...group);
  }

  return true;
}

export function isComplete(shelf: AnimalToken[]): boolean {
  return shelf.length === SHELF_CAPACITY && shelf.every((animal) => animal.kind === shelf[0]?.kind);
}

export function placeholderFromToken(token: AnimalToken): ShelfPlaceholder['animals'][number] {
  return {
    kind: token.kind,
    label: token.label,
    color: token.color,
    accentColor: token.accentColor,
  };
}

function createToken(kind: AnimalKind, id: number): AnimalToken {
  return { id, kind, ...ANIMAL_DATA[kind] };
}

function removeAnimalGroup(state: BoardState, location: BoardLocation): AnimalToken[] {
  if (location.type === 'stool') {
    const animal = state.stools[location.index] ?? null;
    state.stools[location.index] = null;
    return animal ? [animal] : [];
  }

  const shelf = state.shelves[location.index];
  if (!shelf || shelf.length === 0) {
    return [];
  }

  const group = getMovableGroup(state, location);
  shelf.splice(shelf.length - group.length, group.length);
  return group;
}

function isSameLocation(first: BoardLocation, second: BoardLocation): boolean {
  return first.type === second.type && first.index === second.index;
}

function isSameShelf(first: BoardLocation, second: BoardLocation): boolean {
  return first.type === 'shelf' && second.type === 'shelf' && first.index === second.index;
}
