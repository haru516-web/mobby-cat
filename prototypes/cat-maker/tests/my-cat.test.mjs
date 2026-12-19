import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import ts from 'typescript';

const root = new URL('../src/features/maker/', import.meta.url);
const require = createRequire(new URL('profile.ts', root));
const { outputText } = ts.transpileModule(readFileSync(new URL('profile.ts', root), 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, esModuleInterop: true },
});
const api = {};
new Function('exports', 'require', outputText)(api, require);

test('each selectable cat has both a portrait and a roll sheet', () => {
  assert.equal(api.breeds.size, 169);
  for (const id of api.breeds) {
    for (const dir of ['cats', 'cat-roll']) {
      assert.ok(existsSync(new URL('../assets/' + dir + '/' + id + '.webp', import.meta.url)), id);
    }
  }
});

test('custom colours and per-pose exclusions survive serialisation without accepting photo data', () => {
  const parts = Array.from({ length: 8 }, () => ({ color: null, size: 1, flat: false }));
  const detail = { color: '#48a9fd', size: 110, width: 85, tilt: -4, intensity: 77, corrections: { 1: [70, 152, 12, 11], 7: null } };
  Object.assign(parts[0], { base: 'mike-neko', detail: { 2: detail } });
  const valid = () => api.validRecipe(JSON.stringify(parts), 'mike-neko');
  assert.ok(valid());
  assert.equal(api.validRecipe(JSON.stringify(parts), 'hachiware'), false);
  parts[0].photo = 'data:image/jpeg;base64,AA';
  assert.equal(valid(), false);
  delete parts[0].photo;
  detail.corrections[3] = [0,0,0,0];
  assert.equal(valid(), false);
  delete detail.corrections[3];
  detail.color = 'not a colour';
  assert.equal(valid(), false);
});
