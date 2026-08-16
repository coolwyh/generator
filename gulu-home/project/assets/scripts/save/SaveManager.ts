import { sys } from 'cc';
import { SAVE_KEY, TOTAL_LEVELS_V1 } from '../core/GameConfig';

export interface SaveData {
    currentLevel: number;
    unlocked: number;
    cleared: number[];
}

const EMPTY: SaveData = { currentLevel: 1, unlocked: 1, cleared: [] };

export class SaveManager {
    static load(): SaveData {
        try {
            const raw = sys.localStorage.getItem(SAVE_KEY);
            if (!raw) return { ...EMPTY };
            return { ...EMPTY, ...JSON.parse(raw) };
        } catch {
            return { ...EMPTY };
        }
    }

    static save(data: SaveData) {
        sys.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    }

    static unlock(level: number) {
        const data = this.load();
        data.cleared = Array.from(new Set([...data.cleared, Math.max(1, level - 1)]));
        data.unlocked = Math.min(TOTAL_LEVELS_V1, Math.max(data.unlocked, level));
        data.currentLevel = Math.min(TOTAL_LEVELS_V1, level);
        this.save(data);
    }
}
