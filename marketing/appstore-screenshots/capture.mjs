// web の開発サーバーから、今のアプリ画面を iPhone 6.9インチ（440x956 @3x = 1320x2868）で raw/ に撮る。
// 使い方: 開発サーバーを起動してから  node capture.mjs [URL]   （URL の初期値は http://localhost:8082/）
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const app = join(dir, '../../app');
const raw = (n) => join(dir, 'raw', n + '.png');
mkdirSync(join(dir, 'raw'), { recursive: true });
const URL_ = process.argv[2] ?? 'http://localhost:8082/';

// カメラ画面の仮の映像（実写に差し替える前提）
const y4m = join(tmpdir(), 'nyakolle-cam.y4m');
if (!existsSync(y4m)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-i', join(app, 'assets/ui/bg/photo-japan.png'),
  '-vf', 'scale=-2:1440,crop=1080:1440,format=yuv420p', '-t', '1', '-r', '10', y4m]);

const catalog = readFileSync(join(app, 'src/data/catalog.ts'), 'utf8');
const ids = [...catalog.matchAll(/\{ id: '([^']+)', name: '[^']+', rarity: \d, kind: '(\w+)'/g)].map((m) => ({ id: m[1], kind: m[2] }));

const HOME = ['scottish-fold', 'russian-blue', 'american-shorthair-calico', 'chatora', 'ragdoll-seal-mitted', 'munchkin'];
// 晴れた秋の平日の夜に、実際の条件（docs/cat-conditions.md）で同時にそろう子だけ
const REASONS = { ragdoll: '歩数が1,000歩以上', 'kuro-neko': '天気が晴れ', 'devon-rex-white': '秋（9〜11月）', lykoi: '歩数が5,000〜9,999歩', sokoke: '天気が晴れ', burmese: '天気が晴れ' };
const CANDIDATES = Object.keys(REASONS);
for (const id of [...HOME, ...CANDIDATES]) if (!ids.some((c) => c.id === id)) throw new Error('unknown cat ' + id);
// 図鑑は集めている途中の状態（わざと抜けを残す）
const owned = [...HOME, ...ids.filter((c, i) => c.kind === 'breed' && !HOME.includes(c.id) && !CANDIDATES.includes(c.id) && (i < 12 ? i % 5 !== 3 : i % 3 === 0)).slice(0, 36).map((c) => c.id)];

const b = await launch(join(tmpdir(), 'nyakolle-capture-chrome'), ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${y4m}`]);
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
      homeSlots:${JSON.stringify(HOME)},favorites:${JSON.stringify(HOME.slice(0, 3))},lastOpenDay:cal,streak:3,openDays:30,notifyEnabled:false,debugOffsetDays:0,
      days:{[today]:{candidates:c,eligible:c,reasons:${JSON.stringify(REASONS)},baseCount:c.length,extraPicks:[],opened:c},
            [yk]:{candidates:['scottish-fold'],reasons:{},baseCount:1,extraPicks:[],freePick:'scottish-fold',opened:['scottish-fold']}}}));})()`);
  await b.goto(URL_, 9000);
  await b.click('タップしてはじめる', { exact: false }); await sleep(7000);
  await b.shot(raw('home'));
  await b.click('コレクション'); await sleep(2500); await b.shot(raw('zukan'));
  await b.click('出会い'); await sleep(2500); await hidePerm(); await sleep(500); await b.shot(raw('deai'));
  // 2段とも見える位置まで候補を送る
  console.log(await b.evaluate(`(()=>{const s=[...document.querySelectorAll('div')].filter(e=>e.scrollHeight>e.clientHeight+20&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.clientHeight>0&&e.innerText.includes('ラグドール'));
    if(!s.length)return 'no scroller';s[0].scrollTop=s[0].scrollHeight;return {top:s[0].scrollTop,max:s[0].scrollHeight-s[0].clientHeight};})()`));
  await sleep(800); await b.shot(raw('deai-scrolled'));
  await b.click('ラグドール'); await sleep(800); await b.shot(raw('deai-selected'));
  await b.click('無料でお迎えする'); await sleep(1500); await b.shot(raw('confirm'));
  await b.click('やめる'); await sleep(800);
  await b.click('ホーム'); await sleep(1500);
  await b.click('さつえい'); await sleep(4000);
  // 一度動かすと、操作の案内アイコンが消える
  const m = (type, x, y) => b.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 });
  await m('mousePressed', 220, 500); for (let i = 1; i <= 8; i++) { await m('mouseMoved', 220, 500 + i * 3); await sleep(30); } await m('mouseReleased', 220, 524); await sleep(800);
  await b.shot(raw('camera'));
} finally { await b.close(); }
