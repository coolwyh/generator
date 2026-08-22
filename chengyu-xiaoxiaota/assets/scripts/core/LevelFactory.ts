import type { Idiom, LevelConfig, Stage } from './Types';

export interface IdiomBank {
  primary: Omit<Idiom, 'stage'>[];
  junior: Omit<Idiom, 'stage'>[];
  senior: Omit<Idiom, 'stage'>[];
}

export const TOTAL_LEVELS = 100;
export const RESERVED_LEVELS = 200;

export function stageOf(levelId: number): Stage {
  if (levelId <= 40) return 'primary';
  if (levelId <= 70) return 'junior';
  return 'senior';
}

export function idiomCountOf(levelId: number): number {
  if (levelId === 1) return 1;
  if (levelId <= 10) return 2;
  if (levelId <= 40) return 2 + (levelId % 2);
  if (levelId <= 70) return 3 + (levelId % 2);
  return 4 + (levelId % 2);
}

function withStage(list: Omit<Idiom, 'stage'>[], stage: Stage): Idiom[] {
  return list.map((item) => ({ ...item, stage }));
}

export function flattenBank(bank: IdiomBank): Idiom[] {
  return [
    ...withStage(bank.primary, 'primary'),
    ...withStage(bank.junior, 'junior'),
    ...withStage(bank.senior, 'senior'),
  ];
}

export function buildLevel(levelId: number, bank: IdiomBank): LevelConfig {
  const stage = stageOf(levelId);
  const count = idiomCountOf(levelId);
  const pool = withStage(bank[stage], stage);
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
    stage,
    idioms,
    decoys,
    tutorial: levelId <= 3,
  };
}
