// 案内役つきスクショ（guide-v6）の素材を、今のアプリ（下部ナビ5つ）から撮る。開発用の表示が出ないように、サーバーは --no-dev で起動する。
// 使い方: preview の expo-web-store を起動してから  node capture-guide.mjs
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const app = join(dir, '../../app');
const out = join(dir, '../../.worktrees/store-guide/marketing/appstore-screenshots/guide-v6/source');
const raw = (n) => join(out, n + '.png');
mkdirSync(out, { recursive: true });
const URL_ = process.argv[2] ?? 'http://localhost:8083/';

const catalog = readFileSync(join(app, 'src/data/catalog.ts'), 'utf8');
const ids = [...catalog.matchAll(/\{ id: '([^']+)', name: '[^']+', rarity: \d, kind: '(\w+)'/g)].map((m) => ({ id: m[1], kind: m[2] }));

const HOME = ['scottish-fold', 'russian-blue', 'american-shorthair-calico', 'chatora', 'ragdoll-seal-mitted', 'munchkin'];
// 晴れた秋の平日の夜に、実際の条件（docs/cat-conditions.md）で同時にそろう子だけ
const REASONS = { ragdoll: '歩数が1,000歩以上', 'kuro-neko': '天気が晴れ', 'devon-rex-white': '秋（9〜11月）', lykoi: '歩数が5,000〜9,999歩', sokoke: '天気が晴れ', burmese: '天気が晴れ' };
const CANDIDATES = Object.keys(REASONS);
for (const id of [...HOME, ...CANDIDATES]) if (!ids.some((c) => c.id === id)) throw new Error('unknown cat ' + id);
// 図鑑は集めている途中の状態（わざと抜けを残す）
const owned = [...HOME, ...ids.filter((c, i) => c.kind === 'breed' && !HOME.includes(c.id) && !CANDIDATES.includes(c.id) && (i < 12 ? i % 5 !== 3 : i % 3 === 0)).slice(0, 36).map((c) => c.id)];

const b = await launch(join(tmpdir(), 'nyakolle-capture-guide'));
// web では歩数・位置情報を許可できないため、許可の案内だけ隠す（許可済みの iPhone と同じ表示にする）
const hidePerm = () => b.evaluate(`(()=>{for(const e of [...document.querySelectorAll('body *')].filter(e=>!e.children.length)){const t=e.textContent.trim();
  if(t.startsWith('許可しないと、ほとんど会えません')){const x=e.closest('[role=button]');if(x)x.style.display='none';}
  else if(t==='歩数と位置情報をオンにしてね')e.parentElement.style.display='none';}})()`);
const shot = b.shot;
b.shot = async (file) => {
  console.log('dev overlay:', await b.evaluate(`(()=>{let e=document.elementFromPoint(29,927);const path=[];for(let x=e;x&&x!==document.body;x=x.parentElement)path.push(x.tagName+'#'+x.id+'.'+String(x.className).slice(0,30));
    const hit=[...document.body.children].find(c=>c.id!=='root'&&c.contains(e));if(hit)hit.style.display='none';return hit?path.join(' < '):'none';})()`));
  await shot(file);
};
try {
  await b.viewport(440, 956, 3, true);
  // 条件の文（秋など）と合うように、前回のスクショと同じ 2026-11-30 の夜にする
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: '(()=>{const R=Date;const off=new R(2026,10,30,21,0).getTime()-R.now();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}}})()' });
  // 初回はバンドルに時間がかかる。アプリが起動して初期の記録を書き終えてから、試験用の記録を入れる
  await b.goto(URL_, 2000);
  for (let i = 0; i < 60 && !String(await b.text()).includes('タップしてはじめる'); i++) await sleep(1000);
  await sleep(5000);
  // 今のアプリと同じ形の記録：条件を満たした子は全員が候補で、届いた時点で全員ひらいている（game.tsx の opened: d.candidates）
  await b.evaluate(`(()=>{const p=n=>String(n).padStart(2,'0');const f=d=>d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
    const n=new Date();const d=new Date(n.getFullYear(),n.getMonth(),n.getDate());if(n.getHours()<20)d.setDate(d.getDate()-1);
    const y=new Date(d);y.setDate(y.getDate()-1);const today=f(d),yk=f(y),cal=f(n);const c=${JSON.stringify(CANDIDATES)};
    const owned={};for(const id of ${JSON.stringify(owned)})owned[id]={count:1,firstDay:yk,firstReason:''};
    localStorage.clear();localStorage.setItem('mobby-cat/state/v1',JSON.stringify({owned,tickets:2,installDay:'2026-10-01',installLock:false,starterChosen:true,tutorialDone:true,
      homeSlots:${JSON.stringify(HOME)},favorites:${JSON.stringify(HOME.slice(0, 3))},lastOpenDay:cal,streak:3,openDays:30,notifyEnabled:false,debugOffsetDays:0,homeGoods:{0:['cat-tower','cat-bed','cushion','scratcher']},
      days:{[today]:{candidates:c,eligible:c,reasons:${JSON.stringify(REASONS)},baseCount:c.length,extraPicks:[],opened:c},
            [yk]:{candidates:['scottish-fold'],reasons:{},baseCount:1,extraPicks:[],freePick:'scottish-fold',opened:['scottish-fold']}}}));})()`);
  await b.goto(URL_, 9000);
  await b.click('タップしてはじめる', { exact: false }); await sleep(7000);
  for (let i = 0; i < 8; i++) { await b.shot(raw('dbg-home-' + i)); await sleep(1700); }
  await b.click('マンション'); await sleep(3000); await b.shot(raw('06-mansion'));
  await b.click('コレクション'); await sleep(2500); await b.shot(raw('05-zukan'));
  await b.click('ショップ'); await sleep(2500); await b.shot(raw('07-shop-all'));
  const chip = async (name) => { await b.evaluate("document.querySelector('[aria-label=\"カテゴリ：" + name + "\"]').scrollIntoView({inline:'center',block:'nearest'})"); await sleep(500); await b.click('カテゴリ：' + name); await sleep(1500); };
  await chip('タワー・爪とぎ'); await b.shot(raw('07-shop-tower'));
  await chip('背景'); await b.shot(raw('07-shop-bg'));
  await b.click('出会い'); await sleep(2500); await hidePerm(); await sleep(500);
  await b.click('ラグドール'); await sleep(1000); await b.shot(raw('02-deai'));
  await b.click('無料でお迎えする'); await sleep(1500); await b.shot(raw('dbg-confirm'));
  await b.click('無料で迎える'); await sleep(9000); await b.shot(raw('03-omukae'));
} finally { await b.close(); }
