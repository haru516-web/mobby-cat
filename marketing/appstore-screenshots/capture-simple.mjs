// 文字や装飾を足さない App Store 用スクショ。今のアプリ画面を iPhone 6.9インチ（440x956 @3x = 1320x2868）で simple/ に撮る。
// 使い方: 開発サーバーを起動してから  node capture-simple.mjs [URL] [出力フォルダ]
// （URL の初期値は http://localhost:8082/、出力フォルダの初期値は simple）。見出し付きの仕上げは compose-store.mjs
import { mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const app = join(dir, '../../app');
const URL_ = process.argv[2] ?? 'http://localhost:8082/';
const OUT = join(dir, process.argv[3] ?? 'simple');
const out = (n) => join(OUT, n + '.png');
mkdirSync(OUT, { recursive: true });

const catalog = readFileSync(join(app, 'src/data/catalog.ts'), 'utf8');
const ids = [...catalog.matchAll(/\{ id: '([^']+)', name: '[^']+', rarity: \d, kind: '(\w+)'/g)].map((m) => ({ id: m[1], kind: m[2] }));

const HOME = ['scottish-fold', 'russian-blue', 'american-shorthair-calico', 'chatora', 'ragdoll-seal-mitted', 'munchkin'];
// 晴れた秋の平日の夜に、実際の条件（docs/cat-conditions.md）で同時にそろう子だけ
const REASONS = { ragdoll: '歩数が1,000歩以上', 'kuro-neko': '天気が晴れ', 'devon-rex-white': '秋（9〜11月）', lykoi: '歩数が5,000〜9,999歩', sokoke: '天気が晴れ', burmese: '天気が晴れ' };
const CANDIDATES = Object.keys(REASONS);
for (const id of [...HOME, ...CANDIDATES]) if (!ids.some((c) => c.id === id)) throw new Error('unknown cat ' + id);
// 図鑑は集めている途中の状態（わざと抜けを残す）。候補のうち1匹は「所持」の表示を見せる
const owned = [...HOME, ...ids.filter((c, i) => c.kind === 'breed' && !HOME.includes(c.id) && !CANDIDATES.includes(c.id) && (i < 12 ? i % 5 !== 3 : i % 3 === 0)).slice(0, 36).map((c) => c.id), 'sokoke'];

const b = await launch(join(tmpdir(), 'nyakolle-simple-chrome'));
// web では歩数・位置情報を許可できないため、許可の案内だけ隠す（許可済みの iPhone と同じ表示にする）
const hidePerm = () => b.evaluate(`(()=>{for(const e of document.querySelectorAll('[aria-label^="歩数と位置情報を許可しないと"]'))e.style.display='none';})()`);
// 開発サーバーだけに出る表示（#root の外の重ね物）を消す
const hideDev = () => b.evaluate(`(()=>{for(const c of document.body.children)if(c.id!=='root'&&!['SCRIPT','NOSCRIPT','STYLE'].includes(c.tagName)&&!c.querySelector('[role=dialog]')&&c.getAttribute('role')!=='dialog'&&!c.innerText.trim())c.style.display='none';})()`);
// 画像の読み込みが落ち着くまで待つ
const settle = async () => {
  let last = -1, same = 0;
  for (let i = 0; i < 60 && same < 4; i++) {
    await sleep(700);
    const n = await b.evaluate(`performance.getEntriesByType('resource').length+[...document.images].filter(i=>!i.complete).length*100000`);
    same = n === last && n < 100000 ? same + 1 : 0;
    last = n;
  }
};
const shot = async (n) => { await settle(); await hidePerm(); await hideDev(); await sleep(500); await b.shot(out(n)); };
try {
  await b.viewport(440, 956, 3, true);
  // 初回はバンドルに時間がかかる。アプリが起動して初期の記録を書き終えてから、試験用の記録を入れる
  await b.goto(URL_, 2000);
  for (let i = 0; i < 60 && !String(await b.text()).includes('タップしてはじめる'); i++) await sleep(1000);
  await sleep(5000);
  await b.evaluate(`(()=>{const p=n=>String(n).padStart(2,'0');const f=d=>d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
    const n=new Date();const d=new Date(n.getFullYear(),n.getMonth(),n.getDate());if(n.getHours()<20)d.setDate(d.getDate()-1);
    const y=new Date(d);y.setDate(y.getDate()-1);const today=f(d),yk=f(y),cal=f(n);const c=${JSON.stringify(CANDIDATES)};
    const owned={};for(const id of ${JSON.stringify(owned)})owned[id]={count:1,firstDay:yk,firstReason:''};
    localStorage.clear();localStorage.setItem('mobby-cat/state/v1',JSON.stringify({owned,tickets:2,installDay:'2026-10-01',installLock:false,starterChosen:true,tutorialDone:true,
      homeSlots:${JSON.stringify(HOME)},favorites:${JSON.stringify(HOME.slice(0, 3))},lastOpenDay:cal,streak:3,openDays:30,notifyEnabled:false,debugOffsetDays:0,
      days:{[today]:{candidates:c,eligible:c,reasons:${JSON.stringify(REASONS)},baseCount:c.length,extraPicks:[],opened:c},
            [yk]:{candidates:['scottish-fold'],reasons:{},baseCount:1,extraPicks:[],freePick:'scottish-fold',opened:['scottish-fold']}}}));})()`);
  await b.goto(URL_, 9000);
  await b.click('タップしてはじめる', { exact: false }); await sleep(5000);
  await shot('01-home');
  await b.click('出会い'); await settle();
  await b.click('ラグドール'); await shot('02-deai');
  await b.click('無料でお迎えする'); await sleep(1500);
  await b.click('無料で迎える'); await sleep(14000);
  await shot('03-omukae');
  await b.click('閉じる'); await sleep(1500);
  await b.click('マンション'); await shot('04-mansion');
  await b.click('コレクション'); await settle(); await b.click('すべて'); await shot('05-zukan');
} finally { await b.close(); }
