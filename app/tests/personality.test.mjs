import './pure-loader.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
const { TAP_REACTIONS, signatureOf, personalityOf, tapReaction } = await import('../src/data/catPersonality.ts');

// 迎えたばかり（親密度で解放される仕草がまだ無い）でも、性格でタップの反応が変わること
const locked = ['sleep', 'peekaboo', 'fall', 'cover'];
const sample = { amaenbo: 'ragdoll', tsundere: 'russian-blue', okorinbo: 'dragon-li', nebosuke: 'persian', yancha: 'abyssinian', bibiri: 'korat', ottori: 'british-shorthair' };

test('親密度が低くても、甘えん坊のほかは「ごろごろ」だけにならない', () => {
  for (const [type, id] of Object.entries(sample)) {
    assert.equal(personalityOf(id), type);
    const has = (k) => k === signatureOf(id) || !locked.includes(k);
    const seen = new Set(TAP_REACTIONS[type].map((_, i, list) => tapReaction(id, has, () => i / list.length)));
    if (type === 'amaenbo') assert.deepEqual([...seen], ['roll']);
    else assert.ok([...seen].some((k) => k !== 'roll'), `${type}: ${[...seen]}`);
  }
});
