import type { CardState, Idiom, LevelConfig } from './Types';

export interface HistoryCollect {
  type: 'collect';
  cardId: number;
  slotIndex: number;
}

export interface HistorySwap {
  type: 'swap';
  a: number;
  b: number;
}

export interface HistoryShuffle {
  type: 'shuffle';
  positions: { id: number; x: number; y: number; layer: number }[];
}

export type HistoryItem = HistoryCollect | HistorySwap | HistoryShuffle;

export interface MatchResult {
  word: string;
  idiom: Idiom;
  start: number;
  score: number;
}

const CARD_W = 0.168;
const CARD_H = 0.125;
const OVERLAP = 0.32;

export class GameModel {
  readonly level: LevelConfig;
  cards: CardState[] = [];
  slot: (number | null)[] = [null, null, null, null, null, null, null];
  remaining: string[];
  history: HistoryItem[] = [];
  score = 0;
  nextId = 1;

  constructor(level: LevelConfig) {
    this.level = level;
    this.remaining = level.idioms.map((item) => item.word);
    this.cards = this.layoutCards();
  }

  card(id: number): CardState {
    const found = this.cards.find((item) => item.id === id);
    if (!found) throw new Error(`card ${id} missing`);
    return found;
  }

  isCovered(card: CardState): boolean {
    if (card.inSlot) return false;
    return this.cards.some((other) => {
      if (other.inSlot || other.id === card.id || other.layer <= card.layer) return false;
      const dx = Math.abs(other.x - card.x);
      const dy = Math.abs(other.y - card.y);
      return dx < CARD_W * (1 - OVERLAP) && dy < CARD_H * (1 - OVERLAP);
    });
  }

  isClickable(card: CardState): boolean {
    return !card.inSlot && !this.isCovered(card);
  }

  firstEmptySlot(): number {
    return this.slot.findIndex((id) => id === null);
  }

  slotFilled(): number {
    return this.slot.filter((id) => id !== null).length;
  }

  collect(cardId: number): { ok: boolean; slotIndex: number } {
    const card = this.card(cardId);
    if (!this.isClickable(card)) return { ok: false, slotIndex: -1 };
    const slotIndex = this.firstEmptySlot();
    if (slotIndex < 0) return { ok: false, slotIndex: -1 };
    card.inSlot = true;
    this.slot[slotIndex] = cardId;
    this.pushHistory({ type: 'collect', cardId, slotIndex });
    return { ok: true, slotIndex };
  }

  swap(a: number, b: number): boolean {
    if (a === b || a < 0 || b < 0 || a > 6 || b > 6) return false;
    if (this.slot[a] === null && this.slot[b] === null) return false;
    const left = this.slot[a];
    this.slot[a] = this.slot[b];
    this.slot[b] = left;
    this.pushHistory({ type: 'swap', a, b });
    return true;
  }

  scanMatch(): MatchResult | null {
    const chars = this.slot.map((id) => (id === null ? '' : this.card(id).char));
    for (let start = 0; start <= 3; start++) {
      const word = chars.slice(start, start + 4).join('');
      if (word.length < 4 || word.includes('')) continue;
      const idiom = this.level.idioms.find((item) => item.word === word && this.remaining.includes(item.word));
      if (!idiom) continue;
      const emptyBonus = (7 - this.slotFilled()) * 10;
      return { word, idiom, start, score: 100 + emptyBonus };
    }
    return null;
  }

  applyMatch(result: MatchResult): number[] {
    const removed: number[] = [];
    for (let i = 0; i < 4; i++) {
      const id = this.slot[result.start + i];
      if (id !== null) removed.push(id);
    }
    this.slot.splice(result.start, 4);
    while (this.slot.length < 7) this.slot.push(null);
    this.remaining = this.remaining.filter((word) => word !== result.word);
    this.score += result.score;
    this.cards = this.cards.filter((card) => !removed.includes(card.id));
    return removed;
  }

  undo(): HistoryItem | null {
    const item = this.history.pop();
    if (!item) return null;
    if (item.type === 'collect') {
      this.slot[item.slotIndex] = null;
      this.card(item.cardId).inSlot = false;
    } else if (item.type === 'swap') {
      const left = this.slot[item.a];
      this.slot[item.a] = this.slot[item.b];
      this.slot[item.b] = left;
    } else {
      for (const pos of item.positions) {
        const card = this.card(pos.id);
        card.x = pos.x;
        card.y = pos.y;
        card.layer = pos.layer;
      }
    }
    return item;
  }

  shuffle(): boolean {
    const board = this.cards.filter((card) => !card.inSlot);
    if (board.length < 2) return false;
    this.pushHistory({
      type: 'shuffle',
      positions: board.map((card) => ({ id: card.id, x: card.x, y: card.y, layer: card.layer })),
    });
    const packed = board.map((card) => ({ x: card.x, y: card.y, layer: card.layer }));
    for (let i = packed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = packed[i];
      packed[i] = packed[j];
      packed[j] = tmp;
    }
    board.forEach((card, index) => {
      card.x = packed[index].x;
      card.y = packed[index].y;
      card.layer = packed[index].layer;
    });
    return true;
  }

  hint(): { type: 'card' | 'slot' | 'none'; cardId?: number; slots?: number[] } {
    for (const word of this.remaining) {
      const need = word.split('');
      const slotHits: number[] = [];
      const remain = [...need];
      this.slot.forEach((id, index) => {
        if (id === null) return;
        const ch = this.card(id).char;
        const at = remain.indexOf(ch);
        if (at >= 0) {
          remain.splice(at, 1);
          slotHits.push(index);
        }
      });
      if (remain.length === 0 && slotHits.length === 4) {
        return { type: 'slot', slots: slotHits };
      }
      const board = this.cards.filter((card) => this.isClickable(card) && remain.includes(card.char));
      if (board.length > 0) {
        return { type: 'card', cardId: board[0].id };
      }
    }
    return { type: 'none' };
  }

  revive(): number[] {
    const moved: number[] = [];
    for (let i = 6; i >= 0 && moved.length < 3; i--) {
      const id = this.slot[i];
      if (id === null) continue;
      const card = this.card(id);
      card.inSlot = false;
      card.layer = this.maxLayer() + 1;
      card.x = 0.22 + moved.length * 0.2;
      card.y = 0.18;
      this.slot[i] = null;
      moved.push(id);
    }
    return moved;
  }

  isWin(): boolean {
    return this.remaining.length === 0;
  }

  isFail(): boolean {
    return this.firstEmptySlot() < 0 && this.scanMatch() === null;
  }

  canFormAny(): boolean {
    return this.hint().type !== 'none';
  }

  private maxLayer(): number {
    return this.cards.reduce((max, card) => Math.max(max, card.layer), 0);
  }

  private pushHistory(item: HistoryItem): void {
    this.history.push(item);
    if (this.history.length > 30) this.history.shift();
  }

  private layoutCards(): CardState[] {
    const chars = this.level.idioms.flatMap((item) => item.word.split('')).concat(this.level.decoys);
    if (this.level.id === 1) {
      return [
        this.makeCard('一', 0, 0.36, 0.42),
        this.makeCard('意', 0, 0.52, 0.42),
        this.makeCard('一', 1, 0.30, 0.28),
        this.makeCard('心', 1, 0.50, 0.28),
      ];
    }
    const topCount = Math.max(2, this.level.idioms.length);
    const layers = Math.min(5, 2 + Math.floor(chars.length / 8));
    const counts = this.splitCounts(chars.length, layers, topCount);
    const result: CardState[] = [];
    let offset = 0;
    for (let layer = 0; layer < layers; layer++) {
      const n = counts[layer];
      const startX = 0.5 - ((n - 1) * 0.145) / 2;
      const y = 0.50 - layer * 0.105;
      for (let i = 0; i < n; i++) {
        const x = startX + i * 0.145 + (layer % 2 === 1 ? 0.04 : 0);
        result.push(this.makeCard(chars[offset], layer, x, y));
        offset += 1;
      }
    }
    return result;
  }

  private splitCounts(total: number, layers: number, topCount: number): number[] {
    const counts = new Array(layers).fill(0);
    counts[layers - 1] = Math.min(topCount, total);
    let left = total - counts[layers - 1];
    for (let i = 0; i < layers - 1; i++) {
      const remainLayers = layers - 1 - i;
      counts[i] = remainLayers === 1 ? left : Math.ceil(left / remainLayers);
      left -= counts[i];
    }
    return counts;
  }

  private makeCard(char: string, layer: number, x: number, y: number): CardState {
    return { id: this.nextId++, char, layer, x, y, inSlot: false };
  }
}
