export type AnimalKind = 'dog' | 'cat' | 'parrot' | 'frog' | 'rabbit';

export interface AnimalPlaceholder {
  kind: AnimalKind;
  label: string;
  color: number;
  accentColor: number;
}

export interface ShelfPlaceholder {
  animals: AnimalPlaceholder[];
}
