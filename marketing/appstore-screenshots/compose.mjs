// App Store スクリーンショットの試作を 1320x2868（iPhone 6.9インチ）で書き出す。
// 使い方: node compose.mjs   （raw/ のアプリ画面と app/assets の猫を重ねる。猫は catalog.ts の実在の子だけ）
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const app = join(dir, '../../app');
const url = (p) => pathToFileURL(p).href;
const raw = (n) => url(join(dir, 'raw', n + '.png'));
const cat = (id) => url(join(app, 'assets/cats', id + '.webp'));
const ui = (p) => url(join(app, 'assets/ui', p));
const font = url(join(app, 'node_modules/@expo-google-fonts/m-plus-rounded-1c/900Black/MPLUSRounded1c_900Black.ttf'));
mkdirSync(join(dir, 'out'), { recursive: true });

const css = `
@font-face{font-family:R;src:url('${font}')}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1320px;height:2868px;overflow:hidden;font-family:R;background:#7a3d17;position:relative}
.screen{position:absolute;left:0;width:1320px;display:block}
.band{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:linear-gradient(180deg,#ffab3d,#f2701d);border-top:14px solid #fff3d6;box-shadow:0 -18px 50px rgba(60,25,5,.45)}
.band:before{content:'';position:absolute;inset:0;opacity:.13;background:url('${ui('icon/paw.png')}') 0 0/150px}
.l{position:relative;white-space:nowrap;line-height:1.2;color:#fff;-webkit-text-stroke:26px #4a2108;paint-order:stroke fill;
  filter:drop-shadow(0 10px 0 rgba(74,33,8,.45))}
.y{color:#ffe84d}
.note{position:absolute;font-size:34px;color:#5b3216}
.tag{position:absolute;right:30px;top:30px;background:#d0021b;color:#fff;font-size:46px;padding:16px 28px;border-radius:16px;z-index:9}
`;

const lines = (arr) => arr.map(([t, size]) => `<div class="l" style="font-size:${size}px">${t}</div>`).join('');
// 画面を拡大・上へずらして、主役を大きく見せる。帯は下に固定
const screenSlide = ({ img, top = 0, zoom = 1, band = 640, text, extra = '' }) =>
  `<img class="screen" src="${img}" style="top:${top}px;width:${1320 * zoom}px;left:${(1320 - 1320 * zoom) / 2}px">${extra}
   <div class="band" style="height:${band}px">${lines(text)}</div>`;

// 1枚目：このアプリの芯（暮らしの条件で、出会う猫が変わる）。条件は docs/cat-conditions.md にある実際のもの
const rows = [
  ['icon/paw.png', '1,000歩以上<br>歩いた', 'ragdoll', 'ラグドール'],
  ['icon/sun.png', '天気が<br>晴れ', 'kuro-neko', '黒猫'],
  ['icon/sparkle-rare.png', '季節が<br>秋', 'devon-rex-white', 'デボンレックス（ホワイト）'],
];
const hero = `
<img src="${ui('bg/room-home-full.png')}" style="position:absolute;width:1320px;height:2868px;object-fit:cover">
<div style="position:absolute;inset:0;background:rgba(255,240,214,.72)"></div>
<div style="position:absolute;left:0;right:0;top:80px;display:flex;flex-direction:column;gap:46px;align-items:center">
${rows.map(([icon, cond, id, name]) => `
  <div style="width:1240px;height:610px;border-radius:70px;background:#fffaf0;border:10px solid #e8a24a;box-shadow:0 18px 0 rgba(122,61,23,.22);display:flex;align-items:center;position:relative">
    <div style="width:560px;display:flex;flex-direction:column;align-items:center;gap:26px">
      <img src="${ui(icon)}" style="height:170px;width:190px;object-fit:contain">
      <div style="font-size:78px;line-height:1.25;text-align:center;color:#4a2108">${cond}</div>
    </div>
    <div style="width:0;height:0;border-top:70px solid transparent;border-bottom:70px solid transparent;border-left:92px solid #f2701d"></div>
    <div style="flex:1;display:flex;flex-direction:column;align-items:center">
      <img src="${cat(id)}" style="width:490px;height:490px;object-fit:contain">
      <div style="font-size:${name.length > 8 ? 38 : 50}px;color:#4a2108;margin-top:-6px">${name}</div>
    </div>
  </div>`).join('')}
  <div style="font-size:38px;color:#5b3216;margin-top:-12px">※出会いの条件は、猫ごとに複数あります（上はその1つ）</div>
</div>
<div class="band" style="height:710px">${lines([['歩数や天気で', 150], ['<span class="y">出会う猫</span>が変わる', 138]])}</div>`;

const slides = {
  '01-hook': hero,
  '02-20ji': screenSlide({ img: raw('deai'), top: -912, zoom: 1.096, text: [['毎晩<span class="y">20時</span>', 180], ['猫が届く', 180]] }),
  // お迎えを決める瞬間（確認の画面）を大きく
  '03-omukae': screenSlide({ img: raw('confirm'), top: -530, zoom: 1.14, text: [['気になる子を', 156], ['<span class="y">1匹無料</span>でお迎え', 138]] }),
  '04-zukan': screenSlide({ img: raw('zukan'), top: -130, text: [['<span class="y">250匹以上</span>の', 156], ['猫図鑑をうめよう', 138]] }),
  '05-heya': screenSlide({ img: raw('home'), top: -652, text: [['お部屋でくつろぐ', 138], ['<span class="y">うちの子</span>たち', 156]] }),
  '06-photo': screenSlide({ img: raw('camera'), top: -640, text: [['猫と<span class="y">いっしょに</span>', 150], ['写真が撮れる', 156]],
    extra: '<div class="tag">仮の背景：実写に差し替え</div>' }),
};

const profile = join(tmpdir(), 'nyakolle-shots-chrome');
const b = await launch(profile, ['--allow-file-access-from-files'], 9334);
try {
  await b.viewport(1320, 2868, 1);
  for (const [name, body] of Object.entries(slides)) {
    const html = join(dir, 'out', name + '.html');
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><body>${body}</body>`);
    await b.goto(url(html), 600);
    const bad = await b.evaluate(`(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
      const broken=[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src);
      const wide=[...document.querySelectorAll('.l')].filter(e=>e.getBoundingClientRect().width>1280).map(e=>e.textContent);
      return {broken,wide,font:document.fonts.check('100px R')};})()`);
    if (bad.broken.length || bad.wide.length || !bad.font) console.log(name, JSON.stringify(bad));
    await sleep(500);
    await b.shot(join(dir, 'out', name + '.png'));
    rmSync(html);
  }
  // 検索結果に近い小ささで並べた確認用の一覧
  await b.viewport(1980, 720, 1);
  const sheet = join(dir, 'out', 'sheet.html');
  writeFileSync(sheet, `<!doctype html><body style="margin:0;background:#111;width:1980px;height:720px;display:flex;justify-content:space-around;align-items:center">${Object.keys(slides).map((n) => `<img src="${n}.png" style="width:310px;border-radius:30px">`).join('')}</body>`);
  await b.goto(url(sheet), 1500);
  await b.shot(join(dir, 'out', 'overview.png'));
  rmSync(sheet);
} finally { await b.close(); }
