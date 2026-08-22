import type { SaveData } from './Types';

const KEY = 'chengyu-xiaoxiaota-save-v1';

export function defaultSave(): SaveData {
  return {
    unlocked: 1,
    maxLevel: 1,
    score: 0,
    items: { undo: 2, shuffle: 1, hint: 2 },
    collected: [],
    dailyAdDate: '',
    shareCountDate: '',
    shareCount: 0,
    adItemDate: '',
    adItemCounts: { undo: 0, shuffle: 0, hint: 0 },
    sound: true,
    music: true,
    vibrate: true,
    privacyAccepted: false,
  };
}

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function loadSave(): SaveData {
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return defaultSave();
    return { ...defaultSave(), ...JSON.parse(raw) };
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData): void {
  storage()?.setItem(KEY, JSON.stringify(data));
}

export function today(): string {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, '0');
  const day = `${now.getDate()}`.padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}
