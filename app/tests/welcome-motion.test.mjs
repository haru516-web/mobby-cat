import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickWelcomeMotion, WELCOME_MOTIONS } from '../src/features/deai/welcomeMotion.ts';

const ALL = ['roll', 'sleep', 'peekaboo', 'fall', 'angry', 'cover', 'hiss'];

test('お迎えの動きは、持っている動きから1つ。怒る・威嚇は選ばない', () => {
  const seen = new Set();
  for (let i = 0; i < WELCOME_MOTIONS.length; i++) seen.add(pickWelcomeMotion(ALL, null, () => i / WELCOME_MOTIONS.length));
  assert.deepEqual([...seen].sort(), [...WELCOME_MOTIONS].sort());
  assert.equal(pickWelcomeMotion(['angry', 'hiss']), null);
});

test('直前と同じ動きは外す。ほかに無ければ同じ動きを出す', () => {
  for (let i = 0; i < 20; i++) assert.notEqual(pickWelcomeMotion(ALL, 'roll', () => i / 20), 'roll');
  assert.equal(pickWelcomeMotion(['roll'], 'roll'), 'roll');
});
