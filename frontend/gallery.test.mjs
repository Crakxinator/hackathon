// S13: daily prompt and gallery ordering (the IndexedDB parts are checked in the browser).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROMPTS, dailyPrompt, keepNewest, MAX_ITEMS } from './gallery.js';

test('S13: the daily prompt is stable within a day and changes the next day', () => {
  const morning = new Date(2026, 11, 13, 8, 0), night = new Date(2026, 11, 13, 23, 59), next = new Date(2026, 11, 14, 9, 0);
  assert.equal(dailyPrompt(morning), dailyPrompt(night));
  assert.notEqual(dailyPrompt(morning), dailyPrompt(next));
  assert.ok(PROMPTS.includes(dailyPrompt(new Date(1990, 0, 1))));
});

test('S13: prompts are short, hobby-friendly and unique', () => {
  assert.ok(PROMPTS.length >= 12);
  assert.equal(new Set(PROMPTS).size, PROMPTS.length);
  for (const p of PROMPTS) assert.ok(p.length <= 90, p);
});

test('S13: the gallery keeps the newest 12, newest first', () => {
  const items = Array.from({ length: 15 }, (_, i) => ({ id: i, created: 1000 + i }));
  const kept = keepNewest(items);
  assert.equal(kept.length, MAX_ITEMS);
  assert.deepEqual(kept.map((x) => x.id), [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
});
