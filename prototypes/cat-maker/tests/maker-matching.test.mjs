import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script } from 'node:vm';
import { photoMatchSource } from '../src/features/maker/photoMatch.ts';

const source = new URL('../src/features/maker/', import.meta.url);
const catalog = JSON.parse(readFileSync(new URL('catalog.json', source), 'utf8'));
const descriptors = JSON.parse(readFileSync(new URL('matchCatalog.json', source), 'utf8'));
const { matchDescribe, matchRank } = new Function(photoMatchSource + ';return {matchDescribe,matchRank}')();

test('every original has a valid, stable descriptor', () => {
  assert.equal(Object.keys(descriptors).length, catalog.length);
  for (const item of catalog) {
    const descriptor = descriptors[item.id];
    assert.equal(descriptor?.length, 36, item.id);
    assert.ok(descriptor.every(n => Number.isFinite(n) && n >= 0 && n <= 100), item.id);
    assert.equal(catalog[matchRank(descriptor, catalog, descriptors)[0]].id, item.id,
      'same descriptor should rank first: ' + item.id);
  }
});

test('spatial placement distinguishes otherwise identical coat colors', () => {
  const size = 32;
  function coat(reverse) {
    const pixels = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const k = 4 * (y * size + x);
      const light = (y < size / 2) === reverse;
      pixels.set(light ? [235, 230, 221, 255] : [24, 24, 26, 255], k);
    }
    return matchDescribe(pixels, size, size, false);
  }
  const a = coat(false), b = coat(true);
  const items = [{ id: 'a', tags: ['短毛'] }, { id: 'b', tags: ['長毛'] }];
  assert.deepEqual(matchRank(a, items, { a, b }), [0, 1]);
  assert.deepEqual(matchRank(b, items, { a, b }), [1, 0]);
  assert.deepEqual(matchRank(a, items, { a, b }, '長毛'), [0, 1]);
});

test('empty input returns no suggestions and ties retain catalog order', () => {
  assert.equal(matchDescribe(new Uint8ClampedArray(16), 2, 2, false), null);
  assert.deepEqual(matchRank(null, catalog, descriptors), []);
  const d = descriptors[catalog[0].id];
  const items = [{ id: 'x', tags: [] }, { id: 'y', tags: [] }];
  assert.deepEqual(matchRank(d, items, { x: d, y: d }), [0, 1]);
});

test('the WebView embeds the same matching code and keeps network access disabled', () => {
  const editor = readFileSync(new URL('editor.ts', source), 'utf8');
  const html = editor.slice(editor.indexOf('String.raw`') + 11, editor.lastIndexOf('</script></html>') + 16)
    .replace('__CATALOG__', () => JSON.stringify(catalog))
    .replace('/*__PHOTO_MATCH_SOURCE__*/', () => photoMatchSource)
    .replace('/*__PHOTO_MATCH_CATALOG__*/ {}', () => JSON.stringify(descriptors));
  assert.match(html, /connect-src 'none'/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 2);
  for (const [, script] of scripts) assert.doesNotThrow(() => new Script(script));
});
