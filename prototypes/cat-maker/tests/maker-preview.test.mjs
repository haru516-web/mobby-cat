import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script, runInNewContext } from 'node:vm';

const editor = readFileSync(new URL('../src/features/maker/editor.ts', import.meta.url), 'utf8');

test('the maker scripts parse in the WebView', () => {
  const scripts = [...editor.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 2);
  for (const [, script] of scripts) assert.doesNotThrow(() => new Script(script));
});

test('review plays all eight saved poses in order and stops without a timer', () => {
  const cycle = editor.match(/const cycle=(\[[^\]]+\]);/)?.[1];
  const review = editor.match(/(let reviewTimer=null;[\s\S]*?)\$\('check'\)\.onclick=/)?.[1];
  assert.ok(cycle && review);
  const elements = Object.fromEntries(['reviewPlay', 'focus', 'poses', 'hint'].map(id => [id, {}]));
  const drawn = [];
  let tick;
  const scope = {
    $: id => elements[id],
    ctx: () => ({ clearRect() {}, drawImage: frame => drawn.push(frame) }),
    frames: Array.from({ length: 9 }, (_, i) => ({ c: i })),
    setInterval: fn => { tick = fn; return 1; },
    clearInterval: () => { tick = undefined; },
  };
  runInNewContext(`const cycle=${cycle};\n${review}`, scope);
  elements.reviewPlay.onclick();
  for (let i = 0; i < 13; i++) tick();
  assert.deepEqual(drawn, [1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2]);
  elements.reviewPlay.onclick();
  assert.equal(tick, undefined);
  assert.equal(elements.poses.hidden, false);
  assert.equal(elements.focus.hidden, true);
});

function guideHarness(reducedMotion = false) {
  const elements = new Map();
  class Element {
    constructor() {
      this.dataset = {};
      this.children = [];
      this.listeners = {};
      this.hidden = false;
      this.onclick = null;
    }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    addEventListener(type, fn) { this.listeners[type] = fn; }
    click() { return this.onclick?.(); }
  }
  const get = id => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id);
  };
  const main = new Element();
  const scope = {
    $: get,
    document: { querySelector: () => main, createElement: () => new Element() },
    window: { scrollTo() {}, matchMedia: () => ({ matches: reducedMotion }) },
    photo: { hidden: false },
    selectCandidate: () => true,
  };
  get('file').onchange = async () => true;
  const guide = editor.match(/(\/\/ Choices lead directly[\s\S]*?)document\.querySelector\('main'\)\.inert=true;/)?.[1];
  assert.ok(guide);
  runInNewContext(
    `let fineMode=false,placing=false,activePart=0,linked=false,selected=0,pending=0;
     const detailLabels=['右耳','左耳','目','鼻','右前足','左前足','右後ろ足','左後ろ足','しっぽ'];
     function stop(){} function show(){} function controls(){} function fineControls(){}
     $('toggle').onclick=()=>{fineMode=!fineMode};
     ${guide}`, scope);
  return { get, main, scope, evaluate: code => runInNewContext(code, scope) };
}

test('choosing a base advances and the quick path reaches review without saving', async () => {
  const { get, main, evaluate } = guideHarness();
  evaluate('startGuide(false)');
  assert.equal(main.dataset.mode, 'photo');
  get('guideNoPhoto').click();
  assert.equal(main.dataset.mode, 'base');
  await evaluate('pickCandidate(2)');
  assert.equal(main.dataset.mode, 'finish');
  assert.equal(get('guideCount').textContent, '3 / 4');
  get('guideActions').children[0].click();
  assert.equal(main.dataset.mode, 'review');
  assert.equal(get('guideCount').textContent, '4 / 4');
  assert.equal(get('saveCat').textContent, 'この子を迎える');
  get('guideEdit').click();
  assert.equal(main.dataset.mode, 'finish');
  get('guideBack').click();
  assert.equal(main.dataset.mode, 'review');
});

test('parts can be selected in any order and returning preserves the path', () => {
  const { get, main, evaluate } = guideHarness(true);
  evaluate('startGuide(true)');
  assert.equal(main.dataset.mode, 'review');
  assert.equal(get('saveCat').textContent, '変更を保存する');
  get('guideEdit').click();
  get('guideActions').children[1].click();
  assert.equal(main.dataset.mode, 'color');
  get('guideFinish').click();
  assert.equal(main.dataset.mode, 'parts');
  get('guideActions').children[0].click();
  assert.equal(main.dataset.mode, 'fur');
  get('guideNext').click();
  assert.equal(main.dataset.mode, 'parts');
  get('guideActions').children[6].click();
  assert.equal(main.dataset.mode, 'detail');
  assert.equal(get('guideTitle').textContent, '左前足を合わせる');
  get('guideFinish').click();
  assert.equal(main.dataset.mode, 'review');
});

test('failed or superseded choices do not advance the guide', async () => {
  const { get, main, scope, evaluate } = guideHarness();
  evaluate('startGuide(false)');
  get('guideNoPhoto').click();
  scope.selectCandidate = () => false;
  await evaluate('pickCandidate(1)');
  assert.equal(main.dataset.mode, 'base');
  let resolve;
  scope.selectCandidate = () => new Promise(done => { resolve = done; });
  const pending = evaluate('pickCandidate(2)');
  get('guideBack').click();
  get('guideNoPhoto').click();
  resolve(true);
  await pending;
  assert.equal(main.dataset.mode, 'base');
});

test('a successfully loaded photo advances and an unsuccessful one stays put', async () => {
  const loaded = guideHarness();
  loaded.evaluate('startGuide(false)');
  await loaded.get('file').onchange({});
  assert.equal(loaded.main.dataset.mode, 'base');
  const failed = guideHarness();
  failed.evaluate('startGuide(false);');
  failed.scope.photo.hidden = true;
  await failed.get('file').onchange({});
  assert.equal(failed.main.dataset.mode, 'photo');
});
