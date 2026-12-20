// 案内役つきスクショ（guide-v6）の素材を、今のアプリ（下部ナビ5つ）から撮る。開発用の表示が出ないように、サーバーは --no-dev で起動する。
// 使い方: preview の expo-web-store を起動してから  node capture-guide.mjs [ja|en|ko]
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const app = join(dir, '../../app');
const lang = process.argv[2] ?? 'ja';
const out = join(dir, '../../.worktrees/store-guide/marketing/appstore-screenshots/guide-v6', lang, 'source');
// 画面の文言は日本語で書いて、撮る言語の辞書で引き直す
const dict = lang === 'ja' ? null : JSON.parse(readFileSync(join(dir, '../../app/src/i18n', lang + '.json'), 'utf8'));
const T = (s) => { if (!dict) return s; if (dict[s] == null) throw new Error('no translation: ' + s); return dict[s]; };
const raw = (n) => join(out, n + '.png');
mkdirSync(out, { recursive: true });
const URL_ = process.argv[3] ?? 'http://localhost:8083/';

const catalog = readFileSync(join(app, 'src/data/catalog.ts'), 'utf8');
const ids = [...catalog.matchAll(/\{ id: '([^']+)', name: '[^']+', rarity: \d, kind: '(\w+)'/g)].map((m) => ({ id: m[1], kind: m[2] }));

const HOME = ['scottish-fold', 'russian-blue', 'american-shorthair-calico', 'chatora', 'ragdoll-seal-mitted', 'munchkin'];
// 晴れた秋の平日の夜に、実際の条件（docs/cat-conditions.md）で同時にそろう子だけ
const REASONS = { ragdoll: '歩数が1,000歩以上', 'kuro-neko': '天気が晴れ', 'devon-rex-white': '秋（9〜11月）', lykoi: '歩数が5,000〜9,999歩', sokoke: '天気が晴れ', burmese: '天気が晴れ' };
const CANDIDATES = Object.keys(REASONS);
for (const id of [...HOME, ...CANDIDATES]) if (!ids.some((c) => c.id === id)) throw new Error('unknown cat ' + id);
// 図鑑は集めている途中の状態（わざと抜けを残す）
const owned = [...HOME, ...ids.filter((c, i) => c.kind === 'breed' && !HOME.includes(c.id) && !CANDIDATES.includes(c.id) && (i < 12 ? i % 5 !== 3 : i % 3 === 0)).slice(0, 36).map((c) => c.id)];

const b = await launch(join(tmpdir(), 'nyakolle-capture-guide-' + lang), [], { ja: 9333, en: 9334, ko: 9335 }[lang]);
// web では歩数・位置情報を許可できないため、許可の案内だけ隠す（許可済みの iPhone と同じ表示にする）
const hidePerm = () => b.evaluate(`(()=>{for(const e of [...document.querySelectorAll('body *')].filter(e=>!e.children.length)){const t=e.textContent.trim();
  if(t===${JSON.stringify(T('許可しないと、ほとんど会えません（押すと設定へ）'))}){const x=e.closest('[role=button]');if(x)x.style.display='none';}
  else if(t===${JSON.stringify(dict ? dict['歩数と位置情報（天気）をオンにしてね'] ?? '' : '歩数と位置情報（天気）をオンにしてね')})e.parentElement.style.display='none';}})()`);
const shot = b.shot;
b.shot = async (file) => {
  console.log('dev overlay:', await b.evaluate(`(()=>{let e=document.elementFromPoint(29,927);const path=[];for(let x=e;x&&x!==document.body;x=x.parentElement)path.push(x.tagName+'#'+x.id+'.'+String(x.className).slice(0,30));
    const hit=[...document.body.children].find(c=>c.id!=='root'&&c.contains(e));if(hit)hit.style.display='none';return hit?path.join(' < '):'none';})()`));
  await shot(file);
};
try {
  await b.viewport(440, 956, 3, true);
  // 端末の言語を差し替える（本番ビルドでは ?lang= が効かないため）
  const locale = { ja: 'ja-JP', en: 'en-US', ko: 'ko-KR' }[lang];
  await b.send('Emulation.setUserAgentOverride', { userAgent: await b.evaluate('navigator.userAgent'), acceptLanguage: locale });
  // 条件の文（秋など）と合うように、前回のスクショと同じ 2026-11-30 の夜にする
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: '(()=>{const R=Date;const off=new R(2026,10,30,21,0).getTime()-R.now();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}}})()' });
  // 初回はバンドルに時間がかかる。アプリが起動して初期の記録を書き終えてから、試験用の記録を入れる
  await b.goto(URL_, 2000);
  for (let i = 0; i < 60 && !String(await b.text()).includes(T('タップしてはじめる')); i++) await sleep(1000);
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
  await b.click(T('タップしてはじめる'), { exact: false }); await sleep(7000);
  for (let i = 0; i < 8; i++) { await b.shot(raw('dbg-home-' + i)); await sleep(1700); }
  await b.click(T('マンション')); await sleep(3000); await b.shot(raw('06-mansion'));
  await b.click(T('コレクション')); await sleep(2500); await b.shot(raw('05-zukan'));
  await b.click(T('出会い')); await sleep(2500); await hidePerm(); await sleep(500);
  await b.click(T('{0}を見る').replace('{0}', T('ラグドール'))); await sleep(2500); for (let i = 0; i < 5; i++) { await b.shot(raw('dbg-deai-' + i)); await sleep(1300); }
  await b.click(T('無料でお迎えする')); await sleep(1500); await b.shot(raw('dbg-confirm'));
  await b.click(T('無料で迎える')); await sleep(9000);
  // 名前つけは「あとで」で閉じて、お迎えカードを撮る
  await b.click(T('あとで')); await sleep(1500);
  // 演出が続いていたら、とばしてカードにする
  try { await b.click(T('演出をとばしてカードを見る')); } catch {}
  await sleep(5000); await b.shot(raw('03-omukae'));
} finally { await b.close(); }
