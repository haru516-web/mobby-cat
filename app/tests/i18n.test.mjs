import './pure-loader.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { extractKeys, JP } from './i18n-keys.mjs';

const read = (name) => JSON.parse(fs.readFileSync(new URL(`../src/i18n/${name}.json`, import.meta.url), 'utf8'));
const dicts = { en: read('en'), ko: read('ko') };
const { setLanguage, tt, josa } = await import('../src/i18n/index.ts');
const slots = (s) => (s.match(/\{\d\}/g) ?? []).sort().join();
const kana = /[぀-ヿ一-龠]/;

test('every Japanese string in the app has English and Korean', () => {
  const keys = [...extractKeys().keys()];
  for (const [lang, dict] of Object.entries(dicts)) {
    assert.deepEqual(keys.filter((k) => dict[k] === undefined), [], `untranslated in ${lang}`);
    for (const [k, v] of Object.entries(dict)) {
      assert.equal(slots(v), slots(k), `${lang}: placeholders of ${k}`);
      assert.ok(!kana.test(v), `${lang}: Japanese left in ${k} -> ${v}`);
    }
  }
});

test('composed sentences are translated at display time', () => {
  setLanguage('en', dicts.en);
  for (const s of ['残り3回', 'サバトラ。101号室にいます', 'ベンガル, No.003', 'お気に入りに追加: ウクライナ・レフコイ', '「満月の夜」で出会えた', '最初に記録した電池：充電中', 'サバトラとベンガルを入れ替えました', 'お気に入りに追加: シャム（シールポイント）', 'シャム（シールポイント）, No.002', '1匹目　✎']) {
    assert.ok(!JP.test(tt(s)), `${s} -> ${tt(s)}`);
  }
  assert.equal(tt(' 部屋割り '), ' Rooms ');
  setLanguage('ja');
  assert.equal(tt('部屋割り'), '部屋割り');
});

test('Korean particles follow the preceding syllable', () => {
  assert.equal(josa('샴을(를) 랙돌을(를) 모비와(과) 방(으)로 서울(으)로'), '샴을 랙돌을 모비와 방으로 서울로');
});
