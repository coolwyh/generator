import type { Difficulty, Idiom, LevelConfig } from './Types';

export interface IdiomBank {
  easy: Omit<Idiom, 'difficulty'>[];
  medium: Omit<Idiom, 'difficulty'>[];
  hard: Omit<Idiom, 'difficulty'>[];
}

export const TOTAL_LEVELS = 100;
export const RESERVED_LEVELS = 200;

export function difficultyOf(levelId: number): Difficulty {
  if (levelId <= 40) return 'easy';
  if (levelId <= 70) return 'medium';
  return 'hard';
}

export function idiomCountOf(levelId: number): number {
  if (levelId === 1) return 1;
  if (levelId <= 10) return 2;
  if (levelId <= 40) return 2 + (levelId % 2);
  if (levelId <= 70) return 3 + (levelId % 2);
  return 4 + (levelId % 2);
}

function withDifficulty(list: Omit<Idiom, 'difficulty'>[], difficulty: Difficulty): Idiom[] {
  return list.map((item) => ({ ...item, difficulty }));
}

export function flattenBank(bank: IdiomBank): Idiom[] {
  return [
    ...withDifficulty(bank.easy, 'easy'),
    ...withDifficulty(bank.medium, 'medium'),
    ...withDifficulty(bank.hard, 'hard'),
  ];
}

export function buildLevel(levelId: number, bank: IdiomBank): LevelConfig {
  const difficulty = difficultyOf(levelId);
  const count = idiomCountOf(levelId);
  const pool = withDifficulty(bank[difficulty], difficulty);
  const start = ((levelId - 1) * 2) % Math.max(1, pool.length);
  const idioms: Idiom[] = [];
  const used = new Set<string>();
  for (let i = 0; i < pool.length && idioms.length < count; i++) {
    const item = pool[(start + i) % pool.length];
    if (used.has(item.word)) continue;
    used.add(item.word);
    idioms.push(item);
  }
  const decoys: string[] = [];
  if (levelId >= 61) {
    const extra = flattenBank(bank).filter((item) => !used.has(item.word));
    const decoyWord = extra[(levelId * 7) % extra.length];
    if (decoyWord) {
      decoys.push(decoyWord.word.charAt(levelId % 4));
      if (levelId >= 80) decoys.push(decoyWord.word.charAt((levelId + 2) % 4));
    }
  }
  return {
    id: levelId,
    difficulty,
    idioms,
    decoys,
    tutorial: levelId <= 3,
  };
}
