export type Stage = 'primary' | 'junior' | 'senior';

export interface Idiom {
  word: string;
  pinyin: string;
  meaning: string;
  stage: Stage;
}

export interface CardState {
  id: number;
  char: string;
  layer: number;
  x: number;
  y: number;
  inSlot: boolean;
}

export interface LevelConfig {
  id: number;
  stage: Stage;
  idioms: Idiom[];
  decoys: string[];
  tutorial: boolean;
}

export interface SaveData {
  unlocked: number;
  maxLevel: number;
  score: number;
  items: { undo: number; shuffle: number; hint: number };
  collected: string[];
  dailyAdDate: string;
  shareCountDate: string;
  shareCount: number;
  adItemDate: string;
  adItemCounts: { undo: number; shuffle: number; hint: number };
  sound: boolean;
  music: boolean;
  vibrate: boolean;
  privacyAccepted: boolean;
}
