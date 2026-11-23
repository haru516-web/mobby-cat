import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { shouldAskReview } = await import('../src/core/reviewPrompt.ts');

const owned = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`c${i}`, {}]));
test('review is asked only after 3+ days and 3+ cats', () => {
  assert.equal(shouldAskReview({ installDay: '2026-11-01', owned: owned(3) }, '2026-11-04'), true);
  assert.equal(shouldAskReview({ installDay: '2026-11-01', owned: owned(5) }, '2026-11-20'), true);
  assert.equal(shouldAskReview({ installDay: '2026-11-01', owned: owned(3) }, '2026-11-03'), false);
  assert.equal(shouldAskReview({ installDay: '2026-11-01', owned: owned(2) }, '2026-11-30'), false);
});
