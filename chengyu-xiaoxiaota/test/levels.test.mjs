import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const bank = JSON.parse(readFileSync(join(root, 'assets/data/idioms.json'), 'utf8'));

function difficultyOf(levelId) {
  if (levelId <= 40) return 'easy';
  if (levelId <= 70) return 'medium';
  return 'hard';
}

function idiomCountOf(levelId) {
  if (levelId === 1) return 1;
  if (levelId <= 10) return 2;
  if (levelId <= 40) return 2 + (levelId % 2);
  if (levelId <= 70) return 3 + (levelId % 2);
  return 4 + (levelId % 2);
}

function buildLevel(levelId) {
  const difficulty = difficultyOf(levelId);
  const count = idiomCountOf(levelId);
  const pool = bank[difficulty];
  const start = ((levelId - 1) * 2) % pool.length;
  const idioms = [];
  const used = new Set();
  for (let i = 0; i < pool.length && idioms.length < count; i++) {
    const item = pool[(start + i) % pool.length];
    if (used.has(item.word)) continue;
    used.add(item.word);
    idioms.push(item);
  }
  return { difficulty, idioms };
}

for (let i = 1; i <= 100; i++) {
  const level = buildLevel(i);
  assert.equal(level.idioms.length, idiomCountOf(i), `level ${i} idiom count`);
  for (const item of level.idioms) {
    assert.equal(item.word.length, 4, item.word);
    assert.ok(item.pinyin);
    assert.ok(item.meaning);
  }
}

assert.equal(buildLevel(1).idioms[0].word, '一心一意');
assert.equal(difficultyOf(12), 'easy');
assert.equal(difficultyOf(61), 'medium');
assert.equal(difficultyOf(80), 'hard');

const words = [...bank.easy, ...bank.medium, ...bank.hard].map((item) => item.word);
assert.equal(new Set(words).size, words.length, 'idiom words must be unique');

console.log(`ok: 100 levels, ${words.length} idioms`);
