const TOTAL_LEVELS = 100;
const CARD_W = 0.168;
const CARD_H = 0.125;
const OVERLAP = 0.32;
const SAVE_KEY = 'chengyu-xiaoxiaota-save-v1';
const JELLY = ['#f3c27a', '#f0a07a', '#8fd0c4', '#e7a0b8', '#c9b4f0', '#f2d56b'];

const $ = (id) => document.getElementById(id);

function today() {
  const now = new Date();
  return `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-${`${now.getDate()}`.padStart(2, '0')}`;
}

function defaultSave() {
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

function loadSave() {
  try {
    return { ...defaultSave(), ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') };
  } catch {
    return defaultSave();
  }
}

function writeSave(save) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

function stageOf(levelId) {
  if (levelId <= 40) return 'primary';
  if (levelId <= 70) return 'junior';
  return 'senior';
}

function stageLabel(stage) {
  return { primary: '小学 · 简单', junior: '初中 · 进阶', senior: '高中 · 困难' }[stage];
}

function idiomCountOf(levelId) {
  if (levelId === 1) return 1;
  if (levelId <= 10) return 2;
  if (levelId <= 40) return 2 + (levelId % 2);
  if (levelId <= 70) return 3 + (levelId % 2);
  return 4 + (levelId % 2);
}

function withStage(list, stage) {
  return list.map((item) => ({ ...item, stage }));
}

function flattenBank(bank) {
  return [
    ...withStage(bank.primary, 'primary'),
    ...withStage(bank.junior, 'junior'),
    ...withStage(bank.senior, 'senior'),
  ];
}

function buildLevel(levelId, bank) {
  const stage = stageOf(levelId);
  const count = idiomCountOf(levelId);
  const pool = withStage(bank[stage], stage);
  const start = ((levelId - 1) * 2) % Math.max(1, pool.length);
  const idioms = [];
  const used = new Set();
  for (let i = 0; i < pool.length && idioms.length < count; i++) {
    const item = pool[(start + i) % pool.length];
    if (used.has(item.word)) continue;
    used.add(item.word);
    idioms.push(item);
  }
  const decoys = [];
  if (levelId >= 61) {
    const extra = flattenBank(bank).filter((item) => !used.has(item.word));
    const decoyWord = extra[(levelId * 7) % extra.length];
    if (decoyWord) {
      decoys.push(decoyWord.word.charAt(levelId % 4));
      if (levelId >= 80) decoys.push(decoyWord.word.charAt((levelId + 2) % 4));
    }
  }
  return { id: levelId, stage, idioms, decoys, tutorial: levelId <= 3 };
}

class GameModel {
  constructor(level) {
    this.level = level;
    this.remaining = level.idioms.map((item) => item.word);
    this.slot = [null, null, null, null, null, null, null];
    this.history = [];
    this.score = 0;
    this.nextId = 1;
    this.cards = this.layoutCards();
  }

  card(id) {
    return this.cards.find((item) => item.id === id);
  }

  isCovered(card) {
    if (card.inSlot) return false;
    return this.cards.some((other) => {
      if (other.inSlot || other.id === card.id || other.layer <= card.layer) return false;
      return Math.abs(other.x - card.x) < CARD_W * (1 - OVERLAP) && Math.abs(other.y - card.y) < CARD_H * (1 - OVERLAP);
    });
  }

  isClickable(card) {
    return !card.inSlot && !this.isCovered(card);
  }

  firstEmptySlot() {
    return this.slot.findIndex((id) => id === null);
  }

  slotFilled() {
    return this.slot.filter((id) => id !== null).length;
  }

  collect(cardId) {
    const card = this.card(cardId);
    if (!this.isClickable(card)) return { ok: false, slotIndex: -1 };
    const slotIndex = this.firstEmptySlot();
    if (slotIndex < 0) return { ok: false, slotIndex: -1 };
    card.inSlot = true;
    this.slot[slotIndex] = cardId;
    this.pushHistory({ type: 'collect', cardId, slotIndex });
    return { ok: true, slotIndex };
  }

  swap(a, b) {
    if (a === b || a < 0 || b < 0 || a > 6 || b > 6) return false;
    if (this.slot[a] === null && this.slot[b] === null) return false;
    const left = this.slot[a];
    this.slot[a] = this.slot[b];
    this.slot[b] = left;
    this.pushHistory({ type: 'swap', a, b });
    return true;
  }

  scanMatch() {
    const chars = this.slot.map((id) => (id === null ? '' : this.card(id).char));
    for (let start = 0; start <= 3; start++) {
      const word = chars.slice(start, start + 4).join('');
      if (word.length < 4 || word.includes('')) continue;
      const idiom = this.level.idioms.find((item) => item.word === word && this.remaining.includes(item.word));
      if (!idiom) continue;
      return { word, idiom, start, score: 100 + (7 - this.slotFilled()) * 10 };
    }
    return null;
  }

  applyMatch(result) {
    const removed = [];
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

  undo() {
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
      item.positions.forEach((pos) => {
        const card = this.card(pos.id);
        card.x = pos.x;
        card.y = pos.y;
        card.layer = pos.layer;
      });
    }
    return item;
  }

  shuffle() {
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

  hint() {
    for (const word of this.remaining) {
      const remain = word.split('');
      const slotHits = [];
      this.slot.forEach((id, index) => {
        if (id === null) return;
        const at = remain.indexOf(this.card(id).char);
        if (at >= 0) {
          remain.splice(at, 1);
          slotHits.push(index);
        }
      });
      if (remain.length === 0 && slotHits.length === 4) return { type: 'slot', slots: slotHits };
      const board = this.cards.filter((card) => this.isClickable(card) && remain.includes(card.char));
      if (board.length) return { type: 'card', cardId: board[0].id };
    }
    return { type: 'none' };
  }

  revive() {
    const moved = [];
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

  isWin() {
    return this.remaining.length === 0;
  }

  isFail() {
    return this.firstEmptySlot() < 0 && !this.scanMatch();
  }

  maxLayer() {
    return this.cards.reduce((max, card) => Math.max(max, card.layer), 0);
  }

  pushHistory(item) {
    this.history.push(item);
    if (this.history.length > 30) this.history.shift();
  }

  makeCard(char, layer, x, y) {
    return { id: this.nextId++, char, layer, x, y, inSlot: false };
  }

  splitCounts(total, layers, topCount) {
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

  layoutCards() {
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
    const result = [];
    let offset = 0;
    for (let layer = 0; layer < layers; layer++) {
      const n = counts[layer];
      const startX = 0.5 - ((n - 1) * 0.145) / 2;
      const y = 0.50 - layer * 0.105;
      for (let i = 0; i < n; i++) {
        result.push(this.makeCard(chars[offset], layer, startX + i * 0.145 + (layer % 2 ? 0.04 : 0), y));
        offset += 1;
      }
    }
    return result;
  }
}

const state = {
  bank: null,
  save: loadSave(),
  model: null,
  playLevel: 1,
  challenge: false,
  revived: false,
  doubled: false,
  busy: false,
  tutorialStep: 0,
  drag: null,
};

function buzz() {
  if (state.save.vibrate && navigator.vibrate) navigator.vibrate(18);
}

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  $('phone').appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

function jellyColor(char) {
  return JELLY[char.charCodeAt(0) % JELLY.length];
}

function show(id, on) {
  const el = $(id);
  if (!el) return;
  el.hidden = !on;
}

function setStageTheme(stage) {
  $('app').classList.remove('stage-junior', 'stage-senior');
  if (stage !== 'primary') $('app').classList.add(`stage-${stage}`);
}

const bgm = {
  ctx: null,
  timer: null,
  start() {
    if (!state.save.music) return;
    this.stop();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    const notes = [392, 440, 494, 523, 494, 440];
    let step = 0;
    const tick = () => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[step % notes.length];
      gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, this.ctx.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.46);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.48);
      step += 1;
    };
    tick();
    this.timer = setInterval(tick, 520);
  },
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  },
  syncButton() {
    if ($('btnMusic')) $('btnMusic').textContent = state.save.music ? '♪ 开' : '♪ 关';
    if ($('chkMusic')) $('chkMusic').checked = state.save.music;
  },
};

function persist() {
  writeSave(state.save);
  if ($('scoreLabel')) $('scoreLabel').textContent = `积分 ${state.save.score}`;
  refreshHome();
}

function refreshHome() {
  const level = Math.min(state.save.unlocked, TOTAL_LEVELS);
  const label = stageLabel(stageOf(level));
  if ($('homeProgress')) $('homeProgress').textContent = `${state.save.unlocked > 1 ? '继续' : '开始'} 第 ${level} 关 · ${label.split(' · ')[0]}`;
  if ($('homeScore')) $('homeScore').textContent = `积分 ${state.save.score}`;
  if ($('playLabel')) $('playLabel').textContent = state.save.unlocked > 1 ? `进入游戏 · 第 ${level} 关` : '进入游戏';
  bgm.syncButton();
}

function showHome() {
  show('battle', false);
  show('win', false);
  show('fail', false);
  show('guide', false);
  show('home', true);
  refreshHome();
  if (state.save.music) bgm.start();
}

function itemLabel(kind) {
  const names = { undo: '撤回', shuffle: '洗牌', hint: '提示' };
  const n = state.save.items[kind];
  return n > 0 ? `${names[kind]}×${n}` : '看广告+1';
}

function refreshItems() {
  $('btnUndo').textContent = itemLabel('undo');
  $('btnShuffle').textContent = itemLabel('shuffle');
  $('btnHint').textContent = itemLabel('hint');
  $('btnUndo').disabled = !state.model || state.model.history.length === 0;
}

function refreshProgress() {
  if (!state.model) return;
  const total = state.model.level.idioms.length;
  const done = total - state.model.remaining.length;
  $('progressBar').style.width = `${(done / total) * 100}%`;
  $('progressText').textContent = `${done} / ${total}`;
}

function renderSlots() {
  const slots = $('slots');
  slots.classList.toggle('warn', state.model && state.model.slotFilled() >= 6);
  [...slots.children].forEach((el, index) => {
    const id = state.model ? state.model.slot[index] : null;
    const card = id ? state.model.card(id) : null;
    el.className = `slot${card ? ' filled' : ''}`;
    el.textContent = card ? card.char : '';
    el.style.setProperty('--jelly', card ? jellyColor(card.char) : '');
    el.dataset.index = String(index);
  });
}

function renderBoard() {
  const board = $('board');
  const prev = new Map([...board.querySelectorAll('.jelly')].map((el) => [Number(el.dataset.id), el]));
  if (!state.model) {
    board.innerHTML = '';
    return;
  }
  const keep = new Set();
  state.model.cards.filter((card) => !card.inSlot).forEach((card) => {
    keep.add(card.id);
    let el = prev.get(card.id);
    if (!el) {
      el = document.createElement('button');
      el.className = 'jelly';
      el.dataset.id = String(card.id);
      el.innerHTML = `<span>${card.char}</span>`;
      el.style.setProperty('--jelly', jellyColor(card.char));
      el.addEventListener('click', () => onCardClick(card.id));
      board.appendChild(el);
    }
    el.classList.toggle('covered', state.model.isCovered(card));
    el.style.left = `${card.x * 100}%`;
    el.style.top = `${card.y * 100}%`;
    el.style.zIndex = String(10 + card.layer);
  });
  prev.forEach((el, id) => {
    if (!keep.has(id)) el.remove();
  });
}

function flyToSlot(cardEl, slotIndex) {
  const slot = $('slots').children[slotIndex];
  if (!cardEl || !slot) return Promise.resolve();
  const from = cardEl.getBoundingClientRect();
  const to = slot.getBoundingClientRect();
  const ghost = cardEl.cloneNode(true);
  ghost.style.position = 'fixed';
  ghost.style.left = `${from.left}px`;
  ghost.style.top = `${from.top}px`;
  ghost.style.margin = '0';
  ghost.style.zIndex = '40';
  ghost.style.transition = 'transform 280ms cubic-bezier(.2,.8,.2,1), opacity 280ms ease';
  document.body.appendChild(ghost);
  cardEl.style.opacity = '0';
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  requestAnimationFrame(() => {
    ghost.style.transform = `translate(${dx}px, ${dy}px) scale(.72)`;
    ghost.style.opacity = '.2';
  });
  return new Promise((resolve) => {
    setTimeout(() => {
      ghost.remove();
      resolve();
    }, 290);
  });
}

function burst(x, y) {
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('i');
    p.className = 'particle';
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.background = JELLY[i % JELLY.length];
    p.style.setProperty('--dx', `${Math.cos((i / 12) * Math.PI * 2) * 46}px`);
    p.style.setProperty('--dy', `${Math.sin((i / 12) * Math.PI * 2) * 46}px`);
    $('phone').appendChild(p);
    setTimeout(() => p.remove(), 560);
  }
}

function fireworks() {
  for (let i = 0; i < 36; i++) {
    const p = document.createElement('i');
    p.className = 'firework';
    p.style.left = `${20 + Math.random() * 60}%`;
    p.style.top = `${18 + Math.random() * 30}%`;
    p.style.background = JELLY[i % JELLY.length];
    p.style.setProperty('--dx', `${(Math.random() - 0.5) * 180}px`);
    p.style.setProperty('--dy', `${-40 - Math.random() * 140}px`);
    $('phone').appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }
}

function floatScore(text, x, y) {
  const el = document.createElement('div');
  el.className = 'float-score';
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  $('phone').appendChild(el);
  setTimeout(() => el.remove(), 800);
}

function showMeaning(idiom, after) {
  $('meaningWord').textContent = idiom.word;
  $('meaningPinyin').textContent = idiom.pinyin;
  $('meaningText').textContent = idiom.meaning;
  show('meaning', true);
  $('meaningClose').onclick = () => {
    show('meaning', false);
    if (after) after();
  };
}

function refreshHud() {
  if (!state.model) return;
  $('levelChip').querySelector('b').textContent = `${state.challenge ? '试玩 · ' : ''}第 ${state.playLevel} 关`;
  $('levelChip').querySelector('small').textContent = stageLabel(state.model.level.stage);
  setStageTheme(state.model.level.stage);
  refreshProgress();
  refreshItems();
  persist();
}

function afterBoardChange() {
  renderBoard();
  renderSlots();
  refreshHud();
  maybeMatch();
}

async function onCardClick(cardId) {
  if (state.busy || !state.model) return;
  const card = state.model.card(cardId);
  const el = $('board').querySelector(`[data-id="${cardId}"]`);
  if (!state.model.isClickable(card)) {
    el && el.classList.add('shake');
    setTimeout(() => el && el.classList.remove('shake'), 280);
    buzz();
    return;
  }
  if (state.model.firstEmptySlot() < 0) {
    failByFull();
    return;
  }
  state.busy = true;
  const { slotIndex } = state.model.collect(cardId);
  await flyToSlot(el, slotIndex);
  afterBoardChange();
  advanceTutorial('collect');
  state.busy = false;
}

function maybeMatch() {
  if (!state.model) return;
  const result = state.model.scanMatch();
  if (!result) {
    if (state.model.isFail()) failByFull();
    return;
  }
  const slotBox = $('slots').getBoundingClientRect();
  const removed = state.model.applyMatch(result);
  removed.forEach((_, i) => burst(slotBox.left + slotBox.width * ((result.start + i + 0.5) / 7), slotBox.top + 28));
  floatScore(`+${result.score}`, slotBox.left + slotBox.width / 2, slotBox.top - 8);
  if (!state.save.collected.includes(result.word)) state.save.collected.push(result.word);
  state.save.score += result.score;
  renderBoard();
  renderSlots();
  refreshHud();
  showMeaning(result.idiom, () => {
    if (state.model.isWin()) winLevel();
  });
}

function failByFull() {
  $('slots').classList.add('fail');
  toast('组不成成语');
  setTimeout(() => $('slots').classList.remove('fail'), 360);
  show('fail', true);
}

function winLevel() {
  fireworks();
  if (!state.challenge) {
    state.save.unlocked = Math.max(state.save.unlocked, Math.min(TOTAL_LEVELS, state.playLevel + 1));
    state.save.maxLevel = Math.max(state.save.maxLevel, state.playLevel);
    const kinds = ['undo', 'shuffle', 'hint'];
    state.save.items[kinds[state.playLevel % 3]] += 1;
  }
  persist();
  $('winTitle').textContent = state.challenge ? '试玩完成' : '过关了';
  $('winScore').textContent = `本关积分 ${state.model.score} · 累计 ${state.save.score}`;
  $('btnNext').hidden = state.challenge || state.playLevel >= TOTAL_LEVELS;
  show('win', true);
}

function startLevel(levelId, challenge = false) {
  state.playLevel = levelId;
  state.challenge = challenge;
  state.revived = false;
  state.doubled = false;
  state.model = new GameModel(buildLevel(levelId, state.bank));
  state.tutorialStep = levelId <= 3 ? 1 : 0;
  show('home', false);
  show('win', false);
  show('fail', false);
  show('levels', false);
  show('album', false);
  show('settings', false);
  show('rank', false);
  show('battle', true);
  afterBoardChange();
  renderTutorial();
}

function renderTutorial() {
  const guide = $('guide');
  if (!state.model || !state.tutorialStep) {
    guide.hidden = true;
    return;
  }
  const texts = {
    1: '先点最上面露出来的软糖，被压住的点不了。',
    2: '字会飞到下面的槽里。把四字排成「一心一意」。',
    3: '按住槽里的字，拖到另一格，排成正确顺序。',
    4: '上面可以同时点好几张。进度条会往前走。',
    5: '被压住会震动。点错了可以用撤回。',
  };
  let key = state.tutorialStep;
  if (state.playLevel === 2) key = 4;
  if (state.playLevel === 3) key = 5;
  $('guideText').textContent = texts[key];
  guide.hidden = false;
}

function advanceTutorial(action) {
  if (!state.tutorialStep) return;
  if (state.playLevel === 1 && action === 'collect' && state.tutorialStep === 1) state.tutorialStep = 2;
  if (state.playLevel === 1 && action === 'collect' && state.model.slotFilled() >= 3) state.tutorialStep = 3;
  if (state.playLevel === 1 && action === 'swap') state.tutorialStep = 0;
  if (state.playLevel >= 2 && action === 'collect') state.tutorialStep = 0;
  renderTutorial();
}

async function useItem(kind, action) {
  if (state.save.items[kind] > 0) {
    state.save.items[kind] -= 1;
    persist();
    action();
    refreshItems();
    return;
  }
  const names = { undo: '撤回', shuffle: '洗牌', hint: '提示' };
  const ok = await showAd(`看完广告获得${names[kind]} ×1`);
  if (!ok) return;
  const day = today();
  if (state.save.adItemDate !== day) {
    state.save.adItemDate = day;
    state.save.adItemCounts = { undo: 0, shuffle: 0, hint: 0 };
  }
  if (state.save.adItemCounts[kind] >= 5) {
    toast('今日该道具广告次数用完了');
    return;
  }
  state.save.adItemCounts[kind] += 1;
  persist();
  action();
  refreshItems();
}

function showAd(title) {
  return new Promise((resolve) => {
    $('adTitle').textContent = title;
    $('adCount').textContent = '3';
    show('ad', true);
    let n = 3;
    const timer = setInterval(() => {
      n -= 1;
      $('adCount').textContent = String(n);
      if (n <= 0) {
        clearInterval(timer);
        show('ad', false);
        resolve(true);
      }
    }, 700);
    $('adSkip').onclick = () => {
      clearInterval(timer);
      show('ad', false);
      resolve(false);
    };
  });
}

function giveRandomItem() {
  const kinds = ['undo', 'shuffle', 'hint'];
  const kind = kinds[Math.floor(Math.random() * 3)];
  state.save.items[kind] += 1;
  persist();
  refreshItems();
  toast(`获得${{ undo: '撤回', shuffle: '洗牌', hint: '提示' }[kind]} ×1`);
}

async function shareLevel() {
  const levelId = state.model ? state.playLevel : Math.min(state.save.unlocked, TOTAL_LEVELS);
  const url = new URL(window.location.href);
  url.searchParams.set('level', String(levelId));
  let ok = false;
  try {
    if (navigator.share) {
      await navigator.share({ title: `成语消消塔 第${levelId}关`, url: url.toString() });
      ok = true;
    }
  } catch {
    ok = false;
  }
  if (!ok) {
    try {
      await navigator.clipboard.writeText(url.toString());
      toast('链接已复制，发给好友就能进这关');
      ok = true;
    } catch {
      toast(url.toString());
      ok = true;
    }
  }
  if (!ok) return;
  const day = today();
  if (state.save.shareCountDate !== day) {
    state.save.shareCountDate = day;
    state.save.shareCount = 0;
  }
  if (state.save.shareCount >= 3) {
    toast('今日分享奖励已满');
    return;
  }
  state.save.shareCount += 1;
  giveRandomItem();
}

function fillLevels() {
  const box = $('levelGrid');
  box.innerHTML = '';
  for (let i = 1; i <= TOTAL_LEVELS; i++) {
    const btn = document.createElement('button');
    const locked = i > state.save.unlocked;
    btn.className = `lv-cell${locked ? ' lock' : ''}${i === state.playLevel ? ' current' : ''}`;
    btn.textContent = locked ? '锁' : String(i);
    btn.disabled = locked;
    btn.onclick = () => startLevel(i, false);
    box.appendChild(btn);
  }
}

function fillAlbum() {
  const box = $('albumGrid');
  box.innerHTML = '';
  flattenBank(state.bank).forEach((item) => {
    const unlocked = state.save.collected.includes(item.word);
    const btn = document.createElement('button');
    btn.className = `idiom-cell${unlocked ? '' : ' lock'}`;
    btn.textContent = unlocked ? item.word : '????';
    btn.onclick = () => {
      if (!unlocked) return toast('过关后才会点亮');
      show('album', false);
      showMeaning(item);
    };
    box.appendChild(btn);
  });
  $('albumMeta').textContent = `已点亮 ${state.save.collected.length} 条`;
}

function bindUi() {
  $('btnSettings').onclick = () => {
    $('chkMusic').checked = state.save.music;
    $('chkSound').checked = state.save.sound;
    $('chkVibrate').checked = state.save.vibrate;
    show('settings', true);
  };
  $('btnAlbum').onclick = () => {
    fillAlbum();
    show('album', true);
  };
  $('btnShare').onclick = shareLevel;
  $('btnLevels').onclick = () => {
    fillLevels();
    show('levels', true);
  };
  $('levelChip').onclick = () => {
    fillLevels();
    show('levels', true);
  };
  $('btnHome').onclick = showHome;
  $('btnPause').onclick = showHome;
  $('btnWinHome').onclick = showHome;
  $('btnFailHome').onclick = showHome;
  $('btnMusic').onclick = () => {
    state.save.music = !state.save.music;
    persist();
    if (state.save.music) bgm.start();
    else bgm.stop();
  };
  $('btnUndo').onclick = () => {
    if (!state.model || state.busy) return;
    if (state.model.history.length === 0) return toast('没有可撤回的步骤');
    useItem('undo', () => {
      state.model.undo();
      afterBoardChange();
      advanceTutorial('undo');
    });
  };

  $('btnShuffle').onclick = () => {
    if (!state.model || state.busy) return;
    useItem('shuffle', () => {
      if (!state.model.shuffle()) toast('场上卡片太少');
      afterBoardChange();
    });
  };

  $('btnHint').onclick = () => {
    if (!state.model || state.busy) return;
    useItem('hint', () => {
      const hint = state.model.hint();
      document.querySelectorAll('.hint').forEach((el) => el.classList.remove('hint'));
      if (hint.type === 'none') toast('现在还拼不出来');
      if (hint.type === 'card') {
        const el = $('board').querySelector(`[data-id="${hint.cardId}"]`);
        if (el) el.classList.add('hint');
      }
      if (hint.type === 'slot') {
        hint.slots.forEach((index) => $('slots').children[index].classList.add('hint'));
        toast('这四个字可以排成一个成语');
      }
    });
  };

  $('slots').addEventListener('pointerdown', (event) => {
    const slot = event.target.closest('.slot');
    if (!slot || !state.model) return;
    const index = Number(slot.dataset.index);
    if (state.model.slot[index] === null) return;
    state.drag = { from: index };
  });
  window.addEventListener('pointerup', (event) => {
    if (!state.drag || !state.model) return;
    const slot = event.target.closest && event.target.closest('.slot');
    const to = slot ? Number(slot.dataset.index) : -1;
    const from = state.drag.from;
    state.drag = null;
    if (to >= 0 && state.model.swap(from, to)) {
      afterBoardChange();
      advanceTutorial('swap');
    }
  });

  $('btnPlay').onclick = () => startLevel(Math.min(state.save.unlocked, TOTAL_LEVELS), false);
  $('btnDaily').onclick = async () => {
    if (state.save.dailyAdDate === today()) return toast('今天已经领过了');
    if (!(await showAd('每日首次观看，随机道具 ×1'))) return;
    state.save.dailyAdDate = today();
    giveRandomItem();
  };
  $('btnRank').onclick = () => {
    $('rankBody').innerHTML = `<p>我的积分 ${state.save.score}<br>最高第 ${state.save.maxLevel} 关</p><p>正式包接入微信 / 抖音关系链后展示好友榜。</p>`;
    show('rank', true);
  };
  $('btnNext').onclick = () => startLevel(state.playLevel + 1, false);
  $('btnDouble').onclick = async () => {
    if (state.doubled) return toast('本关已经加倍过了');
    if (!(await showAd('看完广告，本关积分 ×2'))) return;
    state.doubled = true;
    state.save.score += state.model.score;
    persist();
    $('winScore').textContent = `本关积分 ${state.model.score * 2} · 累计 ${state.save.score}`;
    toast('积分已加倍');
  };
  $('btnWinShare').onclick = shareLevel;
  $('btnRevive').onclick = async () => {
    if (state.revived) return toast('本关只能复活一次');
    if (!(await showAd('看完广告复活，清掉槽里 3 张'))) return;
    state.revived = true;
    state.model.revive();
    show('fail', false);
    afterBoardChange();
  };
  $('btnRetry').onclick = () => startLevel(state.playLevel, state.challenge);
  $('btnFailShare').onclick = shareLevel;
  $('privacyOk').onclick = () => {
    state.save.privacyAccepted = true;
    persist();
    show('privacy', false);
    showHome();
    bgm.start();
  };
  $('chkMusic').onchange = () => {
    state.save.music = $('chkMusic').checked;
    persist();
    if (state.save.music) bgm.start();
    else bgm.stop();
  };
  $('chkSound').onchange = () => {
    state.save.sound = $('chkSound').checked;
    persist();
  };
  $('chkVibrate').onchange = () => {
    state.save.vibrate = $('chkVibrate').checked;
    persist();
  };
  $('btnReplayGuide').onclick = () => {
    show('settings', false);
    startLevel(1, false);
  };
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.onclick = () => show(btn.dataset.close, false);
  });
}

function launchFromQuery() {
  const raw = new URLSearchParams(location.search).get('level');
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1 || id > TOTAL_LEVELS) return false;
  const challenge = id > state.save.unlocked;
  startLevel(id, challenge);
  if (challenge) toast('好友分享关 · 试玩不跳主线进度');
  return true;
}

async function boot() {
  const res = await fetch('../assets/data/idioms.json');
  state.bank = await res.json();
  bindUi();
  refreshHome();
  if (!state.save.privacyAccepted) {
    show('privacy', true);
    return;
  }
  if (!launchFromQuery()) showHome();
}

boot().catch((err) => {
  document.body.innerHTML = `<p style="padding:24px;color:#fff">加载失败：${err.message}。请用本地静态服务打开 preview/index.html。</p>`;
});
