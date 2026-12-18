// App Store 用の見出し付きスクショを 1320x2868（iPhone 6.9インチ）で store/ に書き出す。
// 上に短い見出し、下にアプリ画面を丸ごと（切らず・描き足さず）縮めて置く。
// 使い方: node capture-simple.mjs [URL] store/raw  で画面を撮ってから  node compose-store.mjs
import { writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const app = join(dir, '../../app');
const url = (p) => pathToFileURL(p).href;
const font = url(join(app, 'node_modules/@expo-google-fonts/mochiy-pop-one/400Regular/MochiyPopOne_400Regular.ttf'));
const paw = url(join(app, 'assets/ui/icon/paw.png'));

// [出力名, 元の画面, 見出し2行]。<b> は色を変える言葉。内容はアプリの実際の仕様に合わせる
const SLIDES = [
  ['01-deai', '02-deai', ['歩数や天気で', '<b>出会う猫</b>が変わる']],
  ['02-omukae', '03-omukae', ['<b>1日1匹</b>', '無料でお迎え']],
  ['03-zukan', '05-zukan', ['<b>250匹以上</b>の', '猫図鑑を集めよう']],
  ['04-home', '01-home', ['お部屋でくつろぐ', '<b>うちの子</b>たち']],
  ['05-mansion', '04-mansion', ['仲間がふえると', '<b>お部屋</b>もふえる']],
];

const W = 1056; // 画面の幅。高さは元の比率のまま
const H = Math.round(W * 2868 / 1320);
const css = `
@font-face{font-family:T;src:url('${font}')}
*{margin:0;padding:0;box-sizing:border-box}
body{width:1320px;height:2868px;overflow:hidden;position:relative;font-family:T;background:linear-gradient(180deg,#fff6e3 0,#ffe3b3 36%,#f7a64a 100%)}
.paws{position:absolute;inset:0;opacity:.08;background:url('${paw}') 0 0/170px}
.head{position:absolute;left:0;right:0;top:0;height:532px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;color:#4a2108}
.l{white-space:nowrap;font-size:112px;line-height:1.45}
.l b{font-weight:400;color:#e25f00}
.screen{position:absolute;left:${(1320 - W) / 2}px;top:532px;width:${W}px;height:${H}px;border-radius:84px;display:block;
  outline:12px solid #fffaf0;box-shadow:0 30px 70px rgba(74,33,8,.38)}
`;

const profile = join(tmpdir(), 'nyakolle-store-chrome');
const b = await launch(profile, ['--allow-file-access-from-files'], 9336);
try {
  await b.viewport(1320, 2868, 1);
  for (const [name, raw, lines] of SLIDES) {
    const html = join(dir, 'store', name + '.html');
    writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>${css}</style><body><div class="paws"></div>
      <div class="head">${lines.map((t) => `<div class="l">${t}</div>`).join('')}</div>
      <img class="screen" src="${url(join(dir, 'store/raw', raw + '.png'))}"></body>`);
    await b.goto(url(html), 600);
    const bad = await b.evaluate(`(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
      return {broken:[...document.images].filter(i=>!i.naturalWidth).length,wide:[...document.querySelectorAll('.l')].filter(e=>e.scrollWidth>1240).length,font:document.fonts.check('100px T')};})()`);
    if (bad.broken || bad.wide || !bad.font) throw new Error(name + ' ' + JSON.stringify(bad));
    await sleep(500);
    await b.shot(join(dir, 'store', name + '.png'));
    rmSync(html);
  }
  // 小さく並べた確認用の一覧
  await b.viewport(1650, 720, 1);
  const sheet = join(dir, 'store', 'sheet.html');
  writeFileSync(sheet, `<!doctype html><body style="margin:0;background:#111;width:1650px;height:720px;display:flex;justify-content:space-around;align-items:center">${SLIDES.map(([n]) => `<img src="${n}.png" style="width:310px;border-radius:24px">`).join('')}</body>`);
  await b.goto(url(sheet), 1500);
  await b.shot(join(dir, 'store', 'overview.png'));
  rmSync(sheet);
} finally { await b.close(); }
