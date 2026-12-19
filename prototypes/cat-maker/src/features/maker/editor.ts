import catalog from './catalog.json';
import matchCatalog from './matchCatalog.json';
import { photoMatchSource } from './photoMatch';

// Local, sandboxed canvas document. The host supplies only bundled cat art.
const template = String.raw`<!doctype html>
<html lang="ja"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'">
<title>うちの子をつくる｜にゃっコレ</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f2eb;color:#422e29;font:14px system-ui,sans-serif}main{max-width:490px;margin:auto;background:#fffdf9;min-height:100dvh;padding:0 16px 26px}button,.file{cursor:pointer;font:inherit;font-weight:650;color:inherit;background:#f4f0eb;border:0;border-radius:14px;padding:10px 12px;min-height:43px;-webkit-tap-highlight-color:transparent;touch-action:manipulation}button:disabled{opacity:.4}button:active{transform:scale(.97)}header,.row{display:flex;align-items:center;gap:7px}header{height:62px;justify-content:space-between}h1{font-size:19px;letter-spacing:.04em;margin:0}small{color:#886d60;font-size:12px}header button{background:transparent;padding:6px;font-size:13px}
#stage{position:relative;background:radial-gradient(ellipse at center,#fff9eb,#f7e4cd);border-radius:28px;display:grid;place-items:center;isolation:isolate}#stage:before{content:'';position:absolute;bottom:59px;width:52%;height:8%;background:#ae754338;filter:blur(7px);border-radius:50%;z-index:-1}
#cat{width:min(73%,34dvh);height:auto;display:block;cursor:pointer}#tag{position:absolute;top:14px;left:14px;font-size:11px;color:#916949}#play{background:#48322b;color:white;border-radius:25px;min-width:145px}#stage .row{padding:0 0 12px}#stage button+button{background:#fffaf0}
.file{background:#b7462e;color:white;display:block;text-align:center;margin:12px 0 5px;line-height:24px}#file{position:absolute;width:1px;height:1px;opacity:0}#file:focus-visible+label{outline:2px solid}#status{text-align:center;font-size:12px;line-height:1.6;color:#846552}
#photo{position:fixed;top:110px;left:12px;width:123px;z-index:2;background:white;box-shadow:0 5px 22px #45261040;border-radius:16px;padding:5px;overflow:hidden}#photo canvas{display:block;width:100%;cursor:crosshair;touch-action:none;border-radius:10px}#photo button{min-height:34px;padding:3px;flex:1;font-size:12px}#handle{text-align:center;touch-action:none;cursor:move;font-size:12px;padding:7px}#photo .row{margin-top:4px}
#models,#markings{margin-top:10px}#markings button{flex:1;font-size:13px}#models button{flex:1;font-size:13px;padding:5px}#parts{margin:10px 0;gap:4px;flex-wrap:wrap}#parts button{min-width:21%}#parts button,#sizes button,#modes button{flex:1;padding:8px 2px;font-size:13px}button[aria-pressed=true]{background:#fae3d7;color:#a23520;box-shadow:inset 0 0 0 1.5px #c34e34}
h2{font-size:14px;margin:14px 0 9px}#swatches,#samples{display:flex;flex-wrap:wrap;gap:6px}.color,#custom{border-radius:50%;width:calc((100% - 42px)/8);aspect-ratio:1;min-height:0;padding:0;border:1px solid #49281524;position:relative}#samples .color{width:42px}.color[aria-pressed=true]{outline:2px solid #b7462e;outline-offset:2px;box-shadow:none}
#custom{overflow:hidden;background:conic-gradient(#ff8d8d,#f4db88,#89ccaf,#94b8f5,#eca1dc,#ff8d8d);display:grid;place-items:center;font-size:20px}#picker{opacity:0;position:absolute;inset:0;width:100%;height:100%}
#details,#modes{margin-top:12px}#bottom{margin-top:17px;justify-content:space-between}#bottom button{font-size:12px}#bottom button:last-child{background:#e2eee4;color:#325d49}
dialog{width:min(95%,620px);border:0;border-radius:20px;background:#fffaf0;color:inherit;padding:14px}dialog::backdrop{background:#321b1877}#poses{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}#poses button{padding:0;background:#f3e6d5;position:relative}#poses canvas{display:block;width:100%}#poses span{position:absolute;left:6px;top:4px;font-size:12px}#poses button[aria-pressed=true]{outline:2px solid #bd4c34}#focus{width:100%;display:block} [hidden]{display:none!important}

#picks{display:flex;gap:6px;overflow:auto;padding:3px 1px;scroll-snap-type:x proximity}
#picks button,#choices button{background:#f7efe5;min-width:0;font-size:11px;padding:5px;overflow-wrap:anywhere;line-height:1.35}
#picks button{flex:0 0 26%;scroll-snap-align:start}
#choices{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;overflow:auto;max-height:56dvh}
#choices img,#picks img{display:block;width:100%;aspect-ratio:1}
#library input,#library select{border-radius:12px;border:1px solid #dfd5c9;background:white;color:inherit;padding:9px;font:inherit;min-width:0;flex:1}
#library input{width:100%;font-size:16px;margin-bottom:9px}
#browse,#aim{font-size:12px;padding:6px 9px}#browse{background:#e5efe6;color:#255644}
#pickTitle{margin-right:auto;font-size:12px}#breed{display:inline-block;max-width:146px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}
#models button{font-size:12px}
#toggle{width:100%;margin:9px 0;background:#dfeee5;color:#265a43}
#featureList{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
#featureList button{padding:6px}
#fine button{font-size:13px}#fine header{height:52px}
#posesPick{gap:3px;margin-top:10px}#posesPick button{flex:1;padding:3px;min-height:39px}#posesPick button:first-child{flex:1.6}
#detailPalette{display:flex;gap:6px;margin:6px 0 10px}
#fineColor{width:56px;height:42px;padding:0;border:0;background:none}
.slider{display:grid;grid-template-columns:72px 1fr 49px;align-items:center;font-weight:600;font-size:13px;height:41px}
.slider span{text-align:right}input[type=range]{width:100%;accent-color:#b7462e}
#adjust button{padding:5px;flex:1}#fine p{margin:6px 0;color:#826c5f;font-size:12px}
@media(max-height:760px){#cat{width:min(62%,30dvh)}}
main.fineMode #stage{position:sticky;top:0;z-index:1;box-shadow:0 4px 0 #fffdf9}
main.fineMode #cat{width:min(62%,29dvh)}
main.fineMode #stage:before{bottom:49px}
main.fineMode #fine button,main.fineMode #fine input{scroll-margin-top:calc(30dvh + 70px)}
main.fineMode #swap{display:none}
#fine #adjust{padding-bottom:25px}
#spectrum{max-width:400px}
#spectrum label{display:grid;grid-template-columns:76px 1fr;align-items:center;height:42px}
#sv{height:min(28dvh,225px);border-radius:14px;position:relative;touch-action:none;background:linear-gradient(to top,black,transparent),linear-gradient(to right,white,transparent),var(--h)}
#sv i{position:absolute;transform:translate(-50%,-50%);width:19px;height:19px;border:3px solid white;border-radius:100%;box-shadow:0 0 3px #000}
#hex{width:91px;font-size:16px;color:#432e26;border:1px solid #d7b490;padding:9px 4px;border-radius:10px}
#sample{width:42px;height:42px;border-radius:12px;border:1px solid #432e2622}
#useTint,#saveCat{background:#30634e;color:white;flex:1}
#hue{appearance:none;height:12px;border-radius:10px;background:linear-gradient(to right,red,yellow,lime,cyan,blue,magenta,red)}
#saveCat{position:sticky;bottom:8px;display:block;width:100%;z-index:1;box-shadow:0 3px 15px #36190820;margin-top:16px}
#fineColor{width:auto;padding:5px 12px;border:2px solid white;box-shadow:0 0 0 1px #b89779;text-shadow:0 0 4px #000;color:white}
#custom{font-size:12px;font-weight:bold}
#saveError{color:#992212;text-align:center}#guide{background:#fff1dc;border:1px solid #ead3ac;border-radius:18px;padding:12px 15px;margin:4px 0 10px}
#guideTop{display:flex;align-items:center;gap:10px;color:#805333;font-weight:700;font-size:12px}
#guideProgress{display:flex;gap:4px;flex:1}#guideProgress span{height:5px;flex:1;border-radius:8px;background:#e4d5be}
#guideProgress .done{background:#b7462e}#guideTitle{margin:6px 0 3px;font-size:19px}
#guideText{margin:0;line-height:1.55;font-size:13px;color:#644637}
#guideFeatureText{font-weight:700;color:#963f27;margin:8px 0 0}
#guideNav{position:sticky;bottom:0;z-index:4;background:#fffdf9;border-top:1px solid #eadcc8;padding:9px 0;display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#guideNav button{flex:1;min-width:70px;padding:9px 8px}
#guideNext,#guideNoPhoto,#guideEdit{background:#e0eee4;color:#285541}
#guideFinish{background:#e0eee4;color:#285541}
#guideActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}
#guideActions button{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:4px;text-align:left;min-height:62px;padding:10px 12px;background:#f4eee5;border:1px solid #e5d5bd}
#guideActions button strong{font-size:15px}#guideActions button small{font-weight:500;line-height:1.4}
main[data-mode="finish"] #guideActions{grid-template-columns:1fr}
main[data-mode="finish"] #guideActions button:first-child{background:#e0eee4;border-color:#aac8b2;color:#285541}
main[data-mode="finish"] #basic,main[data-mode="parts"] #fine,main[data-mode="base"] #photo{display:none!important}
main[data-mode="base"] #picks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));overflow:visible;gap:7px}
main[data-mode="base"] #picks button{width:100%;font-size:12px}
main[data-mode="base"] #models{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
main[data-mode="fur"] #fine > :not(:first-child){display:none!important}
main:not([data-mode="review"]) #stage .row{display:none}
button:focus-visible{outline:2px solid #9c442b;outline-offset:2px}
#guideSaveNote{font-size:12px;text-align:center;color:#73533e;margin:5px 0}
main[data-guide="0"] #stage .row,main[data-guide="0"] #toggle,main[data-guide="0"] #basic > :not(.file):not(#file):not(#status):not(#photo),
main[data-guide="1"] #basic > #file,main[data-guide="1"] #basic > .file,main[data-guide="1"] #basic > #parts,main[data-guide="1"] #basic > #fromPhoto,main[data-guide="1"] #basic > #heading,main[data-guide="1"] #basic > #swatches,main[data-guide="1"] #basic > #details,main[data-guide="1"] #basic > #bottom,main[data-guide="1"] #toggle,
main[data-guide="2"] #basic > #file,main[data-guide="2"] #basic > .file,main[data-guide="2"] #basic > #pickTitle,main[data-guide="2"] #basic > .row:has(#browse),main[data-guide="2"] #picks,main[data-guide="2"] #models,main[data-guide="2"] #markings,main[data-guide="2"] #toggle,
main[data-guide="3"] #toggle,main[data-guide="4"] #toggle,main[data-guide="4"] #basic,main[data-guide="0"] #saveCat,main[data-guide="1"] #saveCat,main[data-guide="2"] #saveCat,main[data-guide="3"] #saveCat{display:none!important}
main[data-guide="0"] #fine,main[data-guide="1"] #fine,main[data-guide="2"] #fine,main[data-guide="4"] #fine{display:none!important}
main[data-guide="3"] #basic{display:none!important}
main[data-guide="0"] #guideNext,main[data-guide="4"] #guideSkip{display:none}
main[data-guide="0"] .file{font-size:16px;padding:14px;margin-top:24px}
main[data-guide="3"] #stage{position:relative;top:auto}
main[data-guide="3"] #featureList{grid-template-columns:repeat(3,1fr)}
main[data-guide="4"] #saveCat{position:static}
</style>
<main>
<header><div><small>にゃっコレ　/　<span id="breed">メインクーン</span></small><h1>うちの子をつくる</h1></div><div class="row"><button id="swap">足を交換</button><button id="undo">↶ 戻す</button></div></header>
<section id="guide" aria-live="polite">
<div id="guideTop"><span id="guideCount"></span><div id="guideProgress"></div></div>
<h2 id="guideTitle"></h2><p id="guideText"></p><p id="guideFeatureText" hidden></p>
</section>
<div id="stage"><span id="tag">正面</span><canvas id="cat" width="512" height="512" aria-label="猫の胸や前足をタップして選択"></canvas>
<div class="row"><button id="play">▶　ごろごろ</button><button id="check">8コマを見る</button></div></div>
<section id="guideActions" aria-label="次にすること" hidden></section>
<button id="toggle">耳・足・目・鼻・しっぽを編集</button>
<section id="fine" hidden>
<label class="slider">毛の長さ<input type="range" id="fur" min="-100" max="100" value="0"><span id="furValue">0</span></label>
<div id="featureList"></div>
<header><b id="fineTitle"></b><button id="both">左右一緒に</button></header>
<div id="detailPalette"></div>
<div class="row"><button id="fineColor">自由色</button><button id="colorOff">色を外す</button><button id="featureOff">この部位を戻す</button></div>
<label class="slider">大きさ<input type="range" id="size" min="70" max="150"><span id="sizeValue"></span></label><label class="slider">横幅<input type="range" id="width" min="70" max="150"><span id="widthValue"></span></label><label class="slider" id="lengthRow">長さ<input type="range" id="length" min="60" max="170"><span id="lengthValue"></span></label><label class="slider" id="thickRow">太さ<input type="range" id="thick" min="60" max="180"><span id="thickValue"></span></label><label class="slider">傾き<input type="range" id="tilt" min="-35" max="35"><span id="tiltValue"></span></label><label class="slider">色の濃さ<input type="range" id="intensity" min="0" max="100"><span id="intensityValue"></span></label>
<div class="row" id="posesPick"></div>
<p id="maskState"></p>
<button id="position">このコマの位置を調整</button>
<div id="adjust" hidden><p>猫をタッチして点線を移動。範囲の変更と非表示は、このコマの選択部位だけに反映されます。</p>
<div class="row"><button id="smaller">縮小</button><button id="bigger">拡大</button><button id="invisible">適用しない</button><button id="autoPos">自動位置</button></div></div>
</section>
<section id="basic"><input type="file" id="file" accept="image/*"><label class="file" for="file">＋　うちの子の写真を選ぶ</label>
<div id="status" role="status">写真なしでも作れます。写真は端末内でのみ使用します。</div>
<aside hidden id="photo"><div id="handle">⠿　写真を移動</div><canvas id="ref"></canvas><div class="row"><button id="zoom">拡大</button><button id="fold">畳む</button><button id="clear" aria-label="写真を外す">×</button></div></aside>
<div class="row"><strong id="pickTitle">毛色・柄</strong><button id="aim" hidden>写真の猫を指定</button><button id="browse">全169種から選ぶ</button></div>
<div id="picks"></div><div class="row" id="models"></div><div id="markings" class="row" hidden></div><nav class="row" id="parts"></nav>
<div id="fromPhoto" hidden><h2>写真の色候補　<small>小窓の毛をタップしても選べます</small></h2><div id="samples"></div></div>
<h2 id="heading"></h2><div id="swatches"></div>
<div id="details"><div id="sizes" class="row"></div><div id="modes" class="row"></div></div>
<div class="row" id="bottom"><button id="reset">原画に戻す</button><button id="example">お試し　胸と左前足を白く</button></div>
<p><small><span id="instructions"></span>保存すると空いている部屋に登場します。満室なら名簿から出せます。写真は保存されません。</small></p>
</section>
<nav id="guideNav" aria-label="作成手順">
<button id="guideBack">← 戻る</button><button id="guideNoPhoto">写真なしで進む</button>
<button id="guideFinish" hidden>ごろごろを確認 →</button><button id="guideNext">次へ →</button>
<button id="guideEdit" hidden>見た目を直す</button>
</nav><p id="guideSaveNote" hidden>写真は保存されません。保存後もホームから編集できます。</p>
<div id="saveError" role="status"></div><button id="saveCat">この子を迎える</button></main>
<dialog id="library"><header><b>似ている子を探す</b><button id="dismiss">閉じる</button></header>
<input type="search" id="query" placeholder="名前や毛色で検索" aria-label="猫を検索">
<div class="row"><select id="hair" aria-label="毛の長さ"><option value="">毛の長さ</option><option>長毛</option><option>短毛</option><option>無毛系</option></select>
<select id="pattern" aria-label="柄や特徴"><option value="">柄や特徴</option><option>縞</option><option>三毛・サビ</option><option>斑点</option><option>白混じり</option><option>ポイント</option><option>折れ耳</option></select><button id="all">解除</button></div><p id="count"></p><div id="choices"></div></dialog>
<script>const allCats=__CATALOG__;</script><dialog id="spectrum">
<header><b id="spectrumTitle">自由色</b><button id="cancelTint">閉じる</button></header>
<div id="sv" role="group" aria-label="左右で鮮やかさ、上下で明るさを調整"><i></i></div>
<label>色相<input id="hue" type="range" min="0" max="359"></label>
<label>鮮やかさ<input id="sat" type="range" min="0" max="100"></label>
<label>明るさ<input id="val" type="range" min="0" max="100"></label>
<div class="row"><div id="sample"></div><input id="hex" aria-label="カラーコード" maxlength="7" spellcheck="false" autocapitalize="off"><button id="useTint">この色にする</button></div>
</dialog><dialog id="review"><header><b>ごろごろ　全8ポーズ</b><button id="close">閉じる</button></header><button id="reviewPlay" style="width:100%;margin-bottom:8px">▶ 全コマを再生</button><div id="poses"></div><canvas id="focus" hidden></canvas><p id="hint">タップで拡大できます</p></dialog>
<script>
'use strict';
const $=id=>document.getElementById(id);
const parts=['全身','胸','左前足','右前足','両前足','瞳','顔','後ろ足'];
// Coordinates in each original 256-unit pose. Each path is clipped to visible fur.
// Chest, cat's left, cat's right, then protected details (cx,cy,rx,ry).
const masks=[
['M87 144 Q128 159 169 144 Q170 189 151 205 Q129 216 104 205 Q87 191 87 144Z',
'M190 157 Q200 151 205 164 Q215 187 201 194 Q186 202 184 181Z',
'M31 161 Q43 148 55 166 L56 188 Q50 203 33 195 Q19 187 31 161Z',
[[98,111,15,15],[154,114,19.6,19.6],[125,130,17,10],[96,178,19,19],[140,184,10,10],[157,173,10,10],[78,64,20,29],[174,62,19,27]]],
['','M78 195 Q82 183 108 187 L105 207 Q75 212 78 195Z','M104 201 Q102 181 133 176 Q161 171 154 192 Q139 209 116 209 Q105 209 104 201Z',[[70,162,12,12],[105,142,15,15],[92,166,13,9]]],
['M121 145 Q140 154 163 147 L171 163 L137 187 L122 170Z',
'M130 129 Q137 107 158 116 Q178 132 157 144 Q126 155 130 129Z',
'M84 188 Q79 171 108 152 Q128 144 136 160 Q139 169 119 177 Q107 199 91 196Z',[[68,135,12,12],[100,113,14,14],[91,135,13,10],[142,178,12,12],[155,166,6,6],[165,156,7,7],[170,198,12,10]]],
['M107 151 L124 138 Q149 147 159 134 L162 157 L120 188 L112 174Z',
'M121 130 Q125 110 145 112 Q166 120 157 135 Q144 146 125 139Z',
'M67 187 Q70 164 92 153 Q110 146 114 165 Q99 184 92 198 Q72 207 67 187Z',[[66,141,12,12],[96,113,14,14],[87,137,13,10],[126,180,12,12],[139,167,7,7],[148,158,7,7],[182,179,11,12],[195,131,12,12]]],
['M118 143 L138 129 Q151 140 174 134 L177 152 L136 185 L126 168Z',
'M139 123 Q140 98 164 104 Q181 109 179 128 Q158 141 141 129Z',
'M84 183 Q92 150 111 141 Q132 135 127 161 L105 195 Q87 204 84 183Z',[[71,128,12,12],[102,102,14,14],[91,127,13,10],[142,172,12,12],[155,158,7,7],[165,148,7,7],[183,182,12,12],[200,135,12,12]]],
['M103 131 L133 117 Q149 131 174 121 L177 139 L120 174 L103 154Z',
'M134 111 Q136 92 159 93 Q179 96 178 116 Q160 127 139 119Z',
'M64 167 Q65 134 88 126 Q109 124 106 143 Q94 153 93 172 Q73 184 64 167Z',[[73,114,12,12],[107,94,14,14],[96,114,13,10],[123,159,12,12],[137,148,7,7],[148,139,7,7],[164,173,12,12],[198,132,12,12]]],
['M137 122 L148 117 L167 129 L149 134Z','','M115 110 Q125 84 145 94 Q163 107 145 118 L126 122Z',[[91,97,10,10],[109,105,7,6],[158,135,9,6]]],
['','','',[]],['','','',[]]
];
const canvas=(w,h=w)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
const ctx=c=>c.getContext('2d',{willReadFrequently:true});
const rgb=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16));
const hex=a=>'#'+Array.from(a,n=>Math.round(n).toString(16).padStart(2,'0')).join('');
const clamp=(x,a,b)=>Math.min(b,Math.max(x,a));
const cycle=[0,1,2,3,4,5,6,7,6,5,4,3,2,1];
let frames=[],selected=0,historyList=[],timer,pose=0,flash=0;
const blank=()=>Array.from({length:8},()=>({color:null,size:1,flat:false}));
let settings=blank();
function prepare(img,f){
 const w=f?256:512,c=canvas(w),g=ctx(c),m=masks[f];
 if(f)g.drawImage(img,(f-1)%4*w,Math.floor((f-1)/4)*w,w,w,0,0,w,w);
 else g.drawImage(img,0,0);
 const raw=g.getImageData(0,0,w,w),out=g.createImageData(w,w);
 const ids=new Uint8Array(w*w),depth=new Float32Array(w*w),protection=new Uint8Array(w*w);
 const layer=ctx(canvas(w));layer.scale(w/256,w/256);
 for(const [x,y,rx,ry] of m[3].slice(0,f===6?1:2)){layer.beginPath();layer.ellipse(x,y,rx,ry,0,0,7);layer.fill()}
 const eyes=layer.getImageData(0,0,w,w).data;
 for(const [x,y,rx,ry] of m[3]){layer.beginPath();layer.ellipse(x,y,rx,ry,0,0,7);layer.fill()}
 // Preserve small dark mechanical and facial details, avoiding a pale halo.
 const mask=()=>layer.getImageData(0,0,w,w).data;
 const guard=mask();
 for(let i=0;i<ids.length;i++){
  const k=i*4;
  const r=raw.data[k],g=raw.data[k+1],b=raw.data[k+2];
  const pink=r-g>35&&b>=g-8;
  if(eyes[k+3]||pink||guard[k+3]&&(r<132||g<114||r-g>32&&b>=g-9)||f===7&&r<70)protection[i]=1;
 }
 for(let id=1;id<=3;id++){
  if(!m[id-1])continue;
  layer.clearRect(0,0,256,256);layer.fill(new Path2D(m[id-1]));
  const a=mask(),list=[];let min=Infinity,max=-Infinity;
  for(let i=0;i<ids.length;i++)if(a[4*i+3]>127){
   ids[i]=id;list.push(i);
   let x=i%w,y=Math.floor(i/w);
   // Measure along the paw toward its shoulder; chest sizes grow down from the chin.
   let v=id===1?(f?x+y:y):!f?-y:f===1?x:id===2?x+y:y-x*.44;
   depth[i]=v;min=Math.min(min,v);max=Math.max(max,v)
  }
  for(const i of list)depth[i]=(depth[i]-min)/(max-min||1)
 }
 // Inward feather only, so fur edges cannot spill onto another part.
 const edge=new Float32Array(w*w);
 for(let i=0;i<ids.length;i++){
  if(!ids[i])continue;
  let d=1,limit=f?6:15;
  while(d<limit&&[i-d,i+d,i-w*d,i+w*d].every(k=>ids[k]===ids[i]))d++;
  edge[i]=Math.min(1,(d-.5)/limit*(1.08+.2*Math.sin(i*39.1)))
 }
 return {c,g,raw,out,ids,depth,protection,edge}
}
function render(){
 if(settings[0].base){frames=cache.get(settings[0].base);return generalRender()}
 frames=libraries[settings[0].model||0];
 if(settings[0].model===3)return tuxRender();if(settings[0].model)return darkRender();
 const colors=settings.map(s=>s.color&&rgb(s.color));
 for(const {c,g,raw,out,ids,depth,protection,edge} of frames){
  const a=raw.data,b=out.data;b.set(a);
  for(let i=0;i<ids.length;i++){
   let k=i*4;if(!a[k+3]||protection[i])continue;
   let id=ids[i],part=settings[id];
   if(!colors[id]||depth[i]>[.43,.74,1][part.size])id=0;
   if(!colors[id])continue;
   const lum=.3*a[k]+.6*a[k+1]+.1*a[k+2];
   for(let j=0;j<3;j++){
    let base=!colors[0]?a[k+j]:settings[0].flat?colors[0][j]:Math.min(255,colors[0][j]*(.24+.76*lum/178)+Math.max(0,lum-184)*.48);
    if(!id){b[k+j]=base;continue}
    if(part.flat){b[k+j]=colors[id][j];continue}
    let blend=edge[i]*(part.size===2?1:Math.min(1,([.43,.74][part.size]-depth[i])*7));
    let value=colors[id][j]*(.32+.68*lum/230);
    b[k+j]=base+(Math.min(255,value)-base)*blend
   }
  }
  g.putImageData(out,0,0)
 }
 finishRender()
}
function show(n){
 pose=n;const g=ctx($('cat'));g.clearRect(0,0,512,512);g.drawImage(frames[n].c,0,0,512,512);
 $('tag').textContent=n?'ごろごろ '+n+'/8':'正面';
 if(fineMode){anchorOverlay();return}if(settings[0].base)return;
 if(!n&&selected&&performance.now()<flash&&settings[0].model){
 const m=settings[0].model===3?[[98,100,14,14],null,null,[127,169,64,38],[200,167,14,18],[42,167,15,18]]:settings[0].model===1?longMap[0]:shortMap[0];
 g.save();g.scale(2,2);g.strokeStyle='#f27a39';g.lineWidth=2;
 for(const j of [[],[3],[4],[5],[4,5],[0],[2],[6,7]][selected]){
 g.beginPath();g.ellipse(...m[j],0,0,Math.PI*2);g.stroke()
 }g.restore()
 }else if(!n&&selected&&performance.now()<flash){
  g.save();g.scale(2,2);g.strokeStyle='#f27a39';g.lineWidth=2;
  for(let i=1;i<=3;i++)if(i===selected||selected===4&&i>1)g.stroke(new Path2D(masks[0][i-1]));
  g.restore()
 }
}
function stop(){clearInterval(timer);timer=null;flash=0;show(0);$('play').textContent='▶　ごろごろ'}
$('play').onclick=()=>{
 if(timer){stop();fineControls();return}placing=false;
 let i=0;show(1);timer=setInterval(()=>show(1+cycle[++i%14]),300);
 $('play').textContent='■　正面に戻る';fineControls()
};
function select(id){
 selected=id;stop();controls();flash=performance.now()+850;show(0);setTimeout(()=>show(pose),880)
}
$('cat').onclick=e=>{if(fineMode)return;
 if(pose)return stop();
 const r=$('cat').getBoundingClientRect(),x=(e.clientX-r.left)*256/r.width,y=(e.clientY-r.top)*256/r.height;
 if(settings[0].base){
  const z=frames[0].zones[Math.floor(y*2)*512+Math.floor(x*2)];
  return select(z||0)
 }
 if(settings[0].model===3&&y<145)return select(5);
 if(settings[0].model&&y<145)return select(Math.hypot(x-105,y-110)<19?5:6);
 if(settings[0].model&&settings[0].model!==3&&y>=205)return select(7);
 if(y>=145&&y<205&&x>20&&x<220)select(x<78?3:x>178?2:1);else select(0)
};
function edit(fn){
 historyList.push(structuredClone(settings));if(historyList.length>40)historyList.shift();
 flash=0;fn();render()
}
function update(obj){edit(()=>{for(let i of selected===4?[2,3]:[selected])Object.assign(settings[i],obj)})}
function paint(color){if(fineMode)finePaint(color);else update({color})}
$('swap').onclick=()=>{if(selected===2||selected===3)selected=5-selected;edit(()=>{[settings[2],settings[3]]=[settings[3],settings[2]]})};
$('undo').onclick=async()=>{if(historyList.length){
 const token=++pending,last=historyList.at(-1);
 if(last[0].base)await loadBase(last[0].base);
 if(token!==pending)return;
 settings=historyList.pop();selected=0;if(!fineMode||timer)stop();render();displayPicks()
}};
$('reset').onclick=()=>{stop();selected=0;const {base,model}=settings[0];edit(()=>{settings=blank();Object.assign(settings[0],{base,model})})};
$('example').onclick=()=>{stop();selected=2;edit(()=>{settings[3]=blank()[3];for(const id of [1,2])settings[id]={color:'#ffffff',size:2,flat:false}})};
function button(el,label,action,on){
 let b=document.createElement('button');b.textContent=label;b.onclick=action;
 if(on!=null)b.setAttribute('aria-pressed',on);el.append(b);return b
}
function options(id,labels,current,action){
 const el=$(id);el.replaceChildren();labels.forEach((s,i)=>button(el,s,()=>action(i),current===i))
}
function palette(el,colors){
 el.replaceChildren();
 for(const color of colors){
  let b=button(el,'',()=>paint(color));b.className='color';b.dataset.color=color;b.style.background=color;b.setAttribute('aria-label',color)
 }
}
palette($('swatches'),['#ffffff','#fff1d6','#eed0a6','#d79958','#a36741','#633f31','#392823','#eee9e3','#c6b8aa','#958579','#554842','#b5bcc4','#757e88','#424854','#222122']);
$('swatches').insertAdjacentHTML('beforeend','<button id="custom">自由色</button>');

function controls(){
 $('fur').value=settings[0].fur||0;$('furValue').textContent=settings[0].fur||0;
 const model=settings[0].model||0;
 if(!settings[0].base&&((!model&&selected>4)||(model===3&&selected>5)))selected=0;
 $('breed').textContent=names[model];
 options('models',['長毛・縞','長毛・黒系','短毛・黒系','ハチワレ'],settings[0].base?-1:model,i=>{
  if(guideReady&&guideMode==='base'){
   const index=allCats.findIndex(c=>c.id===modelsById[i]);
   if(index>=0){void pickCandidate(index);return}
  }
  pending++;stop();edit(()=>{if(settings[0].base){settings=blank();selected=0}settings[0].model=i});displayPicks()
 });
 const s=settings[selected===4?2:selected];
 const same=k=>selected!==4||s[k]===settings[3][k];
 $('undo').disabled=!historyList.length;
 $('swap').disabled=JSON.stringify(settings[2])===JSON.stringify(settings[3]);
 $('markings').hidden=model!==3;$('markings').replaceChildren();
 if(model===3){
  for(const [k,label] of [['dots','口元の黒い点'],['slim','細い鼻筋']])button($('markings'),label,()=>edit(()=>settings[0][k]=!settings[0][k]),!!settings[0][k]);
 }
 options('parts',model===3?parts.slice(0,6):model?parts:parts.slice(0,5),selected,select);
 $('heading').textContent=parts[selected]+'の色　'+(!same('color')?'左右別':s.color||'元の色');
 for(const b of document.querySelectorAll('.color'))b.setAttribute('aria-pressed',same('color')&&s.color===b.dataset.color);
 $('custom').style.outline=s.color?'2px solid '+s.color:'';
 $('sizes').hidden=!selected||selected===5||selected===6||(model===3&&selected===1); $('modes').hidden=selected===5||selected===6;
 options('sizes',selected===1?['小さめ','ふつう','広め']:['足先','靴下','長め'],same('size')?s.size:-1,i=>edit(()=>{for(const id of selected===4?[2,3]:[selected]){settings[id].size=i;settings[id].color||='#ffffff'}}));
 options('modes',[selected||model?'毛並みを残す':'縞を残す','指定色 100%','色を外す'],!same('color')||!same('flat')?-1:s.color?+s.flat:2,i=>i===2?paint(null):edit(()=>{for(const id of selected===4?[2,3]:[selected]){settings[id].flat=!!i;settings[id].color||='#ffffff'}}))
 generalControls()
}
let reviewTimer=null;
function stopReview(){
 clearInterval(reviewTimer);reviewTimer=null;
 $('reviewPlay').textContent='▶ 全コマを再生';
 $('focus').hidden=true;$('poses').hidden=false;$('hint').textContent='タップで拡大できます'
}
// 保存に使うコマを続けて表示し、動いたときの柄を確認する。
$('reviewPlay').onclick=()=>{
 if(reviewTimer)return stopReview();
 $('poses').hidden=true;$('focus').hidden=false;
 $('focus').width=256;$('focus').height=256;
 const g=ctx($('focus'));let i=0;
 const draw=()=>{const n=cycle[i++%cycle.length];g.clearRect(0,0,256,256);g.drawImage(frames[n+1].c,0,0,256,256);$('hint').textContent='ごろごろ '+(n+1)+'/8'};
 draw();reviewTimer=setInterval(draw,300);$('reviewPlay').textContent='■ 一覧に戻る'
};
$('check').onclick=()=>{
 stopReview();
 stop();fineControls();$('poses').replaceChildren();$('focus').hidden=true;$('hint').textContent='タップで拡大できます';
 frames.slice(1).forEach(({c},i)=>{
  const b=button($('poses'),'',()=>{
   $('poses').hidden=true;$('focus').hidden=false;
   $('focus').width=256;$('focus').height=256;ctx($('focus')).drawImage(c,0,0);
   $('hint').textContent=(i+1)+' / 8　タップで一覧に戻る'
  });b.innerHTML='<span>'+(i+1)+'</span>';b.append(c)
 });$('poses').hidden=false;$('review').showModal()
};
$('focus').onclick=stopReview;
$('close').onclick=()=>$('review').close();
$('review').addEventListener('close',stopReview);
// Sample the central area, with lower weight at the edges. Never infer body sides from a photo.
function extract(c){
 const g=ctx(canvas(64));g.drawImage(c,0,0,64,64);
 const a=g.getImageData(0,0,64,64).data,bins=new Map();
 for(let i=0;i<4096;i++){
  const k=i*4,x=i%64-32,y=(i>>6)-32;
  if(a[k+3]<180)continue;
  const key=(a[k]>>5)*64+(a[k+1]>>5)*8+(a[k+2]>>5),v=bins.get(key)||[0,0,0,0];
  const weight=Math.exp(-(x*x+y*y)/370);
  for(let j=0;j<3;j++)v[j]+=a[k+j]*weight;
  v[3]+=weight;bins.set(key,v)
 }
 const result=[];
 for(const v of [...bins.values()].sort((a,b)=>b[3]-a[3])){
  const c=v.slice(0,3).map(n=>n/v[3]);
  if(result.every(b=>Math.hypot(...b.map((n,i)=>n-c[i]))>45))result.push(c);
  if(result.length===6)break
 }
 return result.map(hex)
}
const photo=$('photo'),ref=$('ref');
let ticket=0,loading=0;
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 const url=URL.createObjectURL(file),key=++ticket;pending++;loading++;
 try{
  let im=new Image();im.src=url;await im.decode();if(key!==ticket)return false;
  let scale=Math.min(1,1200/Math.max(im.width,im.height));
  ref.width=Math.max(1,Math.round(im.width*scale));ref.height=Math.max(1,Math.round(im.height*scale));ctx(ref).drawImage(im,0,0,ref.width,ref.height);
  const colors=extract(ref);if(!colors.length)throw Error();
  palette($('samples'),colors);$('fromPhoto').hidden=photo.hidden=ref.hidden=false;
  $('fold').textContent='畳む';$('zoom').textContent='拡大';resizePhoto(false);move(innerWidth-photo.offsetWidth-5,innerHeight-photo.offsetHeight-12);
  aim=false;$('aim').textContent='写真の猫を指定';
  const guess=portrait(ref);
  portraitChoice=null;
  identify(undefined,guess?(guess.tux?'短毛':guess.long?'長毛':'短毛'):undefined);
  const bestMatch=allCats[ranked[0]],sampleSig=signature(ref);
  const nearExact=bestMatch&&sampleSig.reduce((sum,v,i)=>sum+Math.abs(v-bestMatch.sig[i]),0)<12;
  if(guess&&!nearExact){
   const id=guess.tux?'hachiware':guess.long?'maine-coon-black':'british-black';
   const idx=allCats.findIndex(c=>c.id===id);
   if(idx>=0){
    portraitChoice={id,guess,applied:false};
    ranked=[idx,...ranked.filter(i=>i!==idx)];displayPicks()
   }
  }
  // 最初の写真では候補を表示し、後からの写真選択では編集中の内容を保つ。
  if(guideStep===0&&!historyList.length&&ranked.length){
   if(portraitChoice)selectCandidate(ranked[0],true);
   else await chooseBase(ranked[0],true)
  }else{
   $('status').textContent='写真に近い候補を並べました。編集中の子はそのままです。選ぶとベースが変わります。'
  }
  return key===ticket
 }catch{$('status').textContent='写真を開けませんでした。JPEGやPNGをお試しください。';return false}finally{loading--;URL.revokeObjectURL(url)}
};
ref.onclick=e=>{
 const r=ref.getBoundingClientRect(),x=clamp(Math.floor((e.clientX-r.left)*ref.width/r.width),0,ref.width-1),y=clamp(Math.floor((e.clientY-r.top)*ref.height/r.height),0,ref.height-1);
 if(aim){
  aim=false;portraitChoice=null;$('aim').textContent='写真の猫を指定';
  identify([x,y]);$('fold').click();
  $('status').textContent='指定した猫の周辺から候補を並べました。似ている子を選んでください。';return
 }
 paint(hex(ctx(ref).getImageData(x,y,1,1).data.slice(0,3)));
 $('status').textContent=(settings[0].base?toneLabels:parts)[selected]+'に写真の色を反映しました。'
};
function move(x,y){photo.style.left=clamp(x,0,innerWidth-photo.offsetWidth)+'px';photo.style.top=clamp(y,0,innerHeight-photo.offsetHeight)+'px'}
function resizePhoto(big){
 photo.style.width=Math.max(116,Math.min(innerWidth-10,big?290:130,(innerHeight*.6)*ref.width/ref.height+10))+'px';
 ref.style.maxHeight=innerHeight*.61+'px';ref.style.width=Math.min(photo.clientWidth-10,innerHeight*.61*ref.width/ref.height)+'px';ref.style.margin='auto';move(photo.offsetLeft,photo.offsetTop)
}
$('zoom').onclick=()=>{const big=$('zoom').textContent==='拡大';ref.hidden=false;$('fold').textContent='畳む';resizePhoto(big);$('zoom').textContent=big?'縮小':'拡大'};
$('fold').onclick=()=>{ref.hidden=!ref.hidden;$('fold').textContent=ref.hidden?'開く':'畳む';move(photo.offsetLeft,photo.offsetTop)};
$('clear').onclick=()=>{ticket++;pending++;ranked=[];portraitChoice=null;aim=false;displayPicks();photo.hidden=$('fromPhoto').hidden=true;ref.width=ref.height=1;$('samples').replaceChildren();$('status').textContent='写真を外しました。選んだ色はそのままです。'};
$('handle').onpointerdown=e=>{
 const h=e.currentTarget,x=e.clientX-photo.offsetLeft,y=e.clientY-photo.offsetTop;
 h.setPointerCapture(e.pointerId);h.onpointermove=t=>move(t.clientX-x,t.clientY-y);h.onlostpointercapture=()=>h.onpointermove=null
};
window.onresize=()=>{if(!photo.hidden)resizePhoto($('zoom').textContent==='縮小')};
// Estimate two pale iris arcs surrounded by dark fur on a front-facing cat.
// All measurements below use eye spacing, not absolute photo coordinates.
function portrait(c){
 const w=288,h=Math.round(c.height*w/c.width);
 if(h<120||h>620)return null;
 const g=ctx(canvas(w,h));g.drawImage(c,0,0,w,h);
 const a=g.getImageData(0,0,w,h).data;
 const pixel=(x,y)=>4*(Math.round(y)*w+Math.round(x));
 const l=(x,y)=>a[pixel(x,y)+1];
 const candidates=[];
 for(let y=18;y<h*.63;y+=2)for(let x=18;x<w-18;x+=2){
  if(l(x,y)>62)continue;
  for(let r=4;r<=16;r++){
   let bright=0,dark=0,light=0;
   for(let j=0;j<12;j++){
    const angle=Math.PI*j/6,dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;
    const v=l(x+dx,y+dy);
    bright+=Math.min(135,v);
    light+=v>75;
    dark+=l(x+dx*1.7,y+dy*1.7)<49;
   }
   if(dark>=10&&light>=4)candidates.push({x,y,r,score:bright+dark*20})
  }
 }
 const list=candidates.sort((a,b)=>b.score-a.score).slice(0,140);
 let best=0,pair;
 for(const u of list)for(const v of list){
  let d=v.x-u.x;
  if(d<18||d>90||Math.abs(v.y-u.y)>.24*d||Math.abs(u.r-v.r)>3||d<1.75*(u.r+v.r)||d>3.6*(u.r+v.r))continue;
  const score=u.score+v.score-30*Math.abs(u.r-v.r)-Math.abs(u.y-v.y)*6;
  if(score>best){pair=[u,v];best=score}
 }
 if(!pair)return null;
 const [u,v]=pair,d=v.x-u.x,x=(v.x+u.x)/2,y=(v.y+u.y)/2;
 if(y+2*d>=h||x-d<0||x+d>=w)return null;
 const light=p=>p[0]*.3+p[1]*.6+p[2]*.1;
 function sample(cx,cy,rx,ry,q=.5,filter=()=>true){
  const values=[];
  for(let iy=Math.max(0,Math.floor(cy-ry));iy<=Math.min(h-1,cy+ry);iy++)
   for(let ix=Math.max(0,Math.floor(cx-rx));ix<=Math.min(w-1,cx+rx);ix++){
    const k=pixel(ix,iy),p=[a[k],a[k+1],a[k+2]];
    if(filter(p))values.push(p)
   }
  return values.sort((a,b)=>light(a)-light(b))[Math.floor(values.length*q)]
 }
 const eyes=pair.map(t=>sample(t.x,t.y,t.r+1,t.r+1,.78,p=>light(p)>75&&Math.max(...p)-Math.min(...p)>6)).filter(Boolean);
 const face=sample(x,y,.75*d,.55*d),body=sample(x,y+1.9*d,1.28*d,.63*d,.62);
 if(!eyes.length||light(face)>68)return null;
 const iris=eyes[0].map((_,i)=>eyes.reduce((s,p)=>s+p[i],0)/eyes.length);
 const tux=tuxCandidate(sample,light,x,y,d,iris,face,h);if(tux)return tux;
 const bg=sample(w/2,h*.91,w*.48,h*.06,.7);
 const background=p=>p&&bg&&p.every((v,i)=>Math.abs(v-bg[i])<6)&&light(p)>110;
 const bib=sample(x,y+2.88*d,.68*d,.6*d,.71)||body;
 const feet=sample(x,y+4*d,.55*d,.25*d,.25)||face;
 let across=0,along=0;
 for(let j=1.4*d;j<2.8*d&&y+j+2<h;j++)for(let i=-d;i<d;i++){
  across+=Math.abs(l(x+i,y+j)-l(x+i+2,y+j));
  along+=Math.abs(l(x+i,y+j)-l(x+i,y+j+2))
 }
 const long=across>along*1.16,smoke=!background(bib)&&light(bib)>light(face)+40&&light(body)>light(face)+20;
 return {face:hex(face),iris:hex(iris),body:hex(body),bib:hex(bib),feet:hex(background(feet)?face:feet),long,smoke}
}
// Manually registered landmarks in each original sheet (cat-left first).
// Eye, lens, head, chest, forepaws, hind paws, buttons. Center and radii.
const longMap=[
[[105,113,13,12],[154,114,18,18],[128,85,84,63],[127,185,60,56],[193,176,16,15],[57,176,16,15],[94,218,29,14],[157,218,28,14],[103,175,16,16],[145,181,8,8],[160,170,8,8]],
[[73,161,12,11],[106,137,15,15],[77,129,64,59],[132,172,34,34],[86,197,19,13],[125,194,24,15],[175,194,22,15],null,[130,174,10,9],[141,159,7,7]],
[[70,141,12,11],[99,116,15,15],[70,111,55,53],[145,165,46,39],[144,126,17,16],[112,177,20,23],[181,189,19,16],null,[141,173,11,10],[156,160,7,7],[164,146,7,7]],
[[66,146,12,11],[93,117,15,15],[66,112,56,57],[148,165,46,42],[143,125,18,16],[112,172,20,23],[200,143,18,24],[188,183,20,21],[141,176,11,10],[155,161,7,7],[162,147,7,7]],
[[70,149,12,11],[95,118,15,15],[67,114,57,59],[147,168,47,43],[140,117,17,16],[112,172,20,23],[188,140,20,24],[164,185,20,22],[129,176,11,10],[143,160,7,7],[155,148,7,7]],
[[80,143,12,11],[106,122,14,10],[68,116,60,51],[148,168,49,42],[144,134,18,14],[114,166,20,23],[186,140,20,23],[173,190,20,22],[146,178,10,10],[159,166,7,7],[165,153,7,7]],
[null,null,[65,103,54,49],[160,142,36,16],[134,114,17,13],[127,137,18,15],[181,127,17,16],[204,156,14,16],[147,150,9,6],[162,141,8,5]],
[null,null,[64,124,58,58],null,[137,118,17,10],null,[186,125,16,13]],
[[64,169,12,11],[93,142,15,15],[70,132,59,62],[128,177,38,35],[83,199,17,11],[110,198,19,13],[165,198,23,13],null,[129,168,10,9],[141,155,7,7]]
];
const shortMap=[
[[104,108,14,14],[157,109,19,19],[128,87,72,64],[128,185,58,55],[191,175,15,15],[55,175,15,15],[94,214,27,13],[157,214,28,13],[104,173,16,16],[145,179,9,9],[161,167,9,9]],
[[69,168,13,13],[109,143,18,18],[75,134,60,63],null,[85,202,17,13],[117,201,22,14],[173,200,22,16]],
[[71,139,13,13],[105,110,17,17],[74,103,59,58],[151,164,52,46],[154,125,19,17],[121,172,20,25],[192,194,21,16],null,[147,175,11,11],[166,158,7,7],[174,151,7,7]],
[[71,146,13,13],[103,116,17,17],[74,109,59,58],[149,167,50,44],[145,121,18,18],[118,173,20,24],[194,141,20,23],[177,183,22,22],[135,179,11,11],[153,164,8,8],[159,152,8,8]],
[[74,141,13,13],[104,108,17,17],[74,102,59,58],[150,163,52,45],[150,115,19,18],[119,169,20,24],[202,139,21,23],[177,182,22,22],[143,174,11,11],[158,158,8,8],[168,144,8,8]],
[[74,130,13,11],[101,108,14,9],[69,93,60,59],[148,163,50,42],[137,126,18,15],[111,158,20,25],[186,138,20,21],[171,185,21,23],[143,174,11,11],[160,161,7,7],[167,151,7,7]],
[null,null,[65,106,52,50],[158,141,33,16],[146,109,15,11],[126,134,20,15],[182,125,18,15],[204,154,16,17],[152,149,10,6],[166,142,8,5]],
[null,null,[63,119,54,56],null,[147,112,16,10],null,[191,119,19,13]],
[[73,159,13,13],[108,129,17,17],[76,123,60,60],null,[86,201,19,13],[122,198,24,15],[176,198,21,15]]
];
const libraries=[],names=['メインクーン','長毛・黒系','短毛・黒系','ハチワレ'];
function makeFrame(im,f,m){
 const w=f?256:512,c=canvas(w),g=ctx(c);
 if(f)g.drawImage(im,(f-1)%4*w,Math.floor((f-1)/4)*w,w,w,0,0,w,w);
 else g.drawImage(im,0,0);
 const raw=g.getImageData(0,0,w,w),out=g.createImageData(w,w);
 const n=w*w,zone=new Uint8Array(n),chest=new Float32Array(n),face=new Float32Array(n),foot=new Float32Array(n);
 for(let i=0;i<n;i++){
  const k=i*4;if(!raw.data[k+3])continue;
  const x=i%w*256/w,y=Math.floor(i/w)*256/w;
  const dist=j=>{const b=m[j];return b?((x-b[0])/b[2])**2+((y-b[1])/b[3])**2:99};
  if(dist(0)<1.1&&raw.data[k]-raw.data[k+2]>20){
   zone[i]=5;
   const e=m[0];foot[i]=clamp((((x-e[0])/e[2]-.13)**2+((y-e[1])/e[3]+.09)**2-.31)*7,0,1);
   continue
  }
  if(dist(0)<1.12||dist(1)<1.06||m.slice(8).some((_,j)=>dist(j+8)<1.04&&Math.abs(raw.data[k]-raw.data[k+2])<12)){zone[i]=9;continue}
  const d=Math.min(dist(4),dist(5),dist(6),dist(7));
  if(d<1.54){
   zone[i]=d===dist(4)?2:d===dist(5)?3:7;
   foot[i]=d
  }
  face[i]=clamp((1.32-dist(2))*1.7,0,1);
  if(!f){
    if(y<98)face[i]=1;
    face[i]=Math.max(face[i],clamp((167-y)/46,0,1)*clamp((96-Math.abs(x-128))/30,0,1))
  }
  chest[i]=dist(3)
 }
 return {c,g,raw,out,zone,chest,face,foot}
}
function darkRender(){
 const colors=settings.map(s=>s.color&&rgb(s.color));
 for(const [f,{c,g,raw,out,zone,chest,face,foot}] of frames.entries()){
  const a=raw.data,b=out.data;b.set(a);
  for(let i=0;i<zone.length;i++){
   const k=i*4,id=zone[i];if(!a[k+3]||id===9)continue;
   const lum=(a[k]*.3+a[k+1]*.6+a[k+2]*.1);
   if(id===5){
    if(colors[5])for(let j=0;j<3;j++)b[k+j]=colors[5][j]*(lum/158)*(j===0?1.06:j===2?.93:1)*(.06+.94*foot[i]);
    continue
   }
   const paw=id&&colors[id]?clamp(([.62,1,1.54][settings[id].size]-foot[i])*1.38,0,1):0;
   const head=colors[6]?face[i]:0;
   const bib=colors[1]?clamp(1-chest[i]/[.52,1,1.6][settings[1].size],0,1)*(1-head):0;
   const rise=f ? .72 : clamp((Math.floor(i/c.width)-276)/126,0,1);
   const tone=v=>v*(.45+Math.min(105,lum)/96)+Math.max(0,lum-46)*.45;
   for(let j=0;j<3;j++){
    let value=colors[0]?(settings[0].flat?colors[0][j]:tone(colors[0][j])):a[k+j];
    if(head)value+=(tone(colors[6][j])-value)*head;
    if(bib)value+=(settings[1].flat?colors[1][j]-value:tone(colors[1][j])*(.63+.62*rise)-value)*(settings[1].flat?1:bib*(.26+.74*rise));
    if(paw)value+=((settings[id].flat?colors[id][j]:tone(colors[id][j]))-value)*(settings[id].flat?1:paw);
    b[k+j]=value
   }
  }
  g.putImageData(out,0,0)
 }
 finishRender()
}
function applyPortrait(p){
 if(p.tux){
  settings=blank();Object.assign(settings[0],{model:3,dots:p.dots,slim:p.slim});
  settings[5].color=p.iris;
  if(p.socks){settings[2]={color:'#fffdfa',size:2,flat:false};settings[3]={color:'#fffdfa',size:0,flat:false}}
  return
 }
 settings=blank();settings[0].model=p.long?1:2;
 const color=(i,v)=>settings[i]={...settings[i],color:v,size:2,flat:false};
 color(0,p.smoke?p.body:p.face);color(6,p.face);color(5,p.iris);
 if(p.smoke)color(1,p.bib);
 for(const i of [2,3,7])color(i,p.feet)
}

// Hachiware anchors: visible eye, lens, nose, left foreleg and right foreleg.
// Final pose faces the other way; the legs are labelled from the cat's viewpoint.
const tuxMap=[
 [[196,200,28],[314,201],[250,229],[401,334,28,37],[83,334,31,37]],
 [[70,171,14],[118,142],[97,170],[84,203,16,12],[123,202,22,14]],
 [[72,142,14],[116,110],[99,136],[161,133,19,17],[110,167,18,18]],
 [[68,149,14],[106,114],[94,138],[150,117,17,16],[108,165,19,18]],
 [[73,137,14],[113,107],[98,126],[149,114,17,15],[94,165,18,18]],
 [[79,142,14],[111,108],[105,126],[149,124,15,15],[116,163,19,19]],
 [[104,98,9],null,null,[138,112,19,14],null],
 [null,null,null,null,null],
 [[142,141,14],[188,172],[158,165],[137,201,21,15],[170,204,15,12]]
];
function tuxFrame(im,f){
 const w=f?256:512,c=canvas(w),g=ctx(c);
 if(f)g.drawImage(im,(f-1)%4*w,Math.floor((f-1)/4)*w,w,w,0,0,w,w);else g.drawImage(im,0,0);
 const raw=g.getImageData(0,0,w,w),out=g.createImageData(w,w);
 const [eye,lens,nose,left,right]=tuxMap[f],n=w*w;
 const spots=new Float32Array(n),stripe=new Float32Array(n),iris=new Uint8Array(n),legs=new Uint8Array(n),height=new Float32Array(n);
 const angle=lens?Math.atan2(lens[1]-eye[1],lens[0]-eye[0]):0;
 const co=Math.cos(angle),si=Math.sin(angle),scale=lens?Math.hypot(lens[0]-eye[0],lens[1]-eye[1])/118:1;
 for(let i=0;i<n;i++){
  const k=i*4;if(!raw.data[k+3])continue;
  const x=i%w,y=Math.floor(i/w),r=raw.data[k],green=raw.data[k+1],b=raw.data[k+2];
  if(eye&&(x-eye[0])**2+(y-eye[1])**2<eye[2]**2&&green>b+13&&green>40)iris[i]=1;
  if(nose){
   const u=((x-nose[0])*co+(y-nose[1])*si)/scale,v=(-(x-nose[0])*si+(y-nose[1])*co)/scale;
   const hair=Math.sin(x*7.6+y*12.2)*.085+Math.sin(y*2.21+x*.73)*.075;
   const dist=((Math.abs(u)-37)/15)**2+((v-19+(Math.abs(u)-37)*.15)/10)**2;
   if(v>6&&Math.abs(u)>26&&green>105&&!(f===5&&u>0))spots[i]=clamp((1.12-dist+hair)*2.1,0,1);
   if(v< -9&&v> -130&&green>35&&Math.abs(u)<34&&r-b<55){
    const edge=8+(v+95)*.065+Math.max(0,v+41)*.34;
    stripe[i]=clamp((Math.abs(u)-edge+hair*8)/10,0,1)*clamp((-v-9)/14,0,1)*clamp((34-Math.abs(u))/9,0,1)*clamp((green-35)/90,0,1)
   }
  }
  for(const [side,p] of [[2,left],[3,right]]){
   if(!p)continue;
   const dx=(x-p[0])/p[2],dy=(y-p[1])/p[3];
   if(dx*dx+dy*dy<1.09&&r-b<65&&(!f||green>110)){
    legs[i]=side;
    height[i]=!f?dy:side===2?-dy:dy
   }
  }
 }
 return {c,g,raw,out,spots,stripe,iris,legs,height}
}
function tuxRender(){
 const colors=settings.map(s=>s.color&&rgb(s.color)),s=settings[0];
 for(const [f,{c,g,raw,out,spots,stripe,iris,legs,height}] of frames.entries()){
  const a=raw.data,b=out.data;b.set(a);
  for(let i=0;i<iris.length;i++){
   const k=i*4;if(!a[k+3])continue;
   const light=(a[k]+a[k+1]*2+a[k+2])/4;
   if(iris[i]&&colors[5]){
    for(let j=0;j<3;j++)b[k+j]=colors[5][j]*light/141;
    continue
   }
   const detail=Math.max(s.dots?spots[i]:0,s.slim?stripe[i]:0);
   const leg=legs[i];
   for(let j=0;j<3;j++){
    let val=a[k+j];
    if(detail)val+=((15+Math.max(0,light-180)*.34)-val)*detail;
    if(leg&&colors[leg]){
     const p=tuxMap[f][leg===2?3:4];
     const dx=(i%c.width-p[0])/p[2],dy=(Math.floor(i/c.width)-p[1])/p[3];
     const cutoff=[.24,-.13,-.68][settings[leg].size],v=(f>=2&&f<=5?-dy*.8+dx*.57:height[i]+dx*(f===8?.28:-.27))+Math.sin(i*i*.019)*.041;
     const falloff=clamp((1.06-dx*dx-dy*dy)*2.6,0,1);
     const noise=Math.sin(i*i*.0187)*4+Math.cos(i*i*.0082)*3;
     const white=clamp((v-cutoff)*4+.5,0,1);
     const shade=light<110 ? .84+light/390 : light/243;
     const target=colors[leg][j]*(settings[leg].flat?1:Math.max(.76,shade));
     const black=light>120?Math.max(10,light*.135+noise+dx*8):val;
     if(settings[leg].size===2){
      const fur=clamp((light-48)/152,0,1);
      if(!f)val+=((colors[leg][j]*(.78+.16*fur-.09*dx*dx)+noise)-val)*falloff*white;
      else if(light>135)val+=((colors[leg][j]*light/243)-val)*falloff
     }else val+=(black+(target-black)*white-val)*falloff
    }
    if(!leg&&!detail&&light>155&&Math.abs(a[k]-a[k+2])<42&&colors[1])val=light*colors[1][j]/240;
    if(!leg&&light<110&&colors[0]&&Math.abs(a[k]-a[k+2])<30){
     const x=i%c.width,y=Math.floor(i/c.width),p=tuxMap[f][1];
     if(!p||Math.hypot(x-p[0],y-p[1])>(f?21:44))val=light*(.67+colors[0][j]/100)
    }
    b[k+j]=val
   }
  }
  g.putImageData(out,0,0)
 }
 finishRender()
}
function tuxCandidate(sample,light,x,y,d,iris,face,h){
 const at=(dx,dy,w=.08,t=.08,q=.5)=>sample(x+d*dx,y+d*dy,w*d,t*d,q);
 const bridge=at(0,.12,.055,.1),muzzle=at(0,.67,.22,.08,.7),chest=at(0,1.36,.38,.22);
 if(!bridge||!muzzle||!chest||light(bridge)<133||light(muzzle)<143||light(chest)<132)return null;
 const dot=sign=>{
  const patch=at(sign*.39,.69,.11,.09,.34),top=at(sign*.39,.53,.09,.06,.65);
  return patch&&top&&light(patch)<86&&light(top)>126
 };
 const dots=dot(-1)&&dot(1);
 let width=0;for(let j=-.3;j<=.301;j+=.025)if(light(at(j,0,.01,.04))>130)width+=.025;
 
 let socks=false;
 if(y+d*3.8<h){
  // Allow the chest to lean away from the line between the eyes.
  for(let offset=-.38;offset<=.48;offset+=.06){
   const legAt=(dx,dy)=>at(offset+dx,dy,.105,.12);
   const left=legAt(.34,3.54),right=legAt(-.34,3.54),tip=legAt(-.34,4.01);
   if(left&&right&&tip&&light(left)>125&&light(right)<68&&light(tip)>130){socks=true;break}
  }
 }
 return {tux:true,iris:hex(iris),dots,slim:width<.27,socks:!!socks,width}
}

// Weighted fur-colour distribution and contrast from a central subject or a tapped region.
function signature(source,anchor){
 const g=ctx(canvas(64)),w=source.width,h=source.height;
 if(anchor){
  const side=Math.min(w,h)*.65;
  g.drawImage(source,clamp(anchor[0]-side/2,0,w-side),clamp(anchor[1]-side/2,0,h-side),side,side,0,0,64,64)
 }else g.drawImage(source,0,0,64,64);
 const a=g.getImageData(0,0,64,64).data;
 const bins=Array(11).fill(0);let total=0;
 for(let y=5;y<59;y++)for(let x=4;x<60;x++){
  const k=(y*64+x)*4;if(a[k+3]<180)continue;
  const r=a[k],b=a[k+2],green=a[k+1],l=(r+2*green+b)/4;
  const t=Math.exp(-((x-32)**2+(y-32)**2)/(anchor?420:235));
  total+=t;
  bins[Math.min(5,Math.floor(l/43))]+=t;
  bins[r-b>60?6:r-b>27?7:b>r+6?8:9]+=t;
  bins[10]+=t*Math.min(1,Math.abs(green-a[k+9])/50)
 }
 return bins.map(v=>Math.round(v*100/(total||1)))
}
const modelsById=['maine-coon','maine-coon-black','british-black','hachiware'];
/*__PHOTO_MATCH_SOURCE__*/
const photoMatchCatalog=/*__PHOTO_MATCH_CATALOG__*/ {};
let ranked=[],pending=0,aim=false,portraitChoice=null;
const cache=new Map();
function identify(crop,fur){
 const g=ctx(canvas(112)),w=ref.width,h=ref.height;
 const side=Math.min(w,h)*(crop ? .65 : 1);
 const cx=crop?crop[0]:w/2,cy=crop?crop[1]:h*.46;
 g.drawImage(ref,clamp(cx-side/2,0,w-side),clamp(cy-side/2,0,h-side),side,side,0,0,112,112);
 const q=matchDescribe(g.getImageData(0,0,112,112).data,112,112,true);
 ranked=matchRank(q,allCats,photoMatchCatalog,fur);
 displayPicks()
}
function selectCandidate(i,auto=false){
 const item=allCats[i],current=settings[0].base||modelsById[settings[0].model||0];
 if(current===item.id&&(!portraitChoice||portraitChoice.id!==item.id||portraitChoice.applied))return true;
 if(portraitChoice&&portraitChoice.id===item.id){
  pending++;stop();selected=0;edit(()=>applyPortrait(portraitChoice.guess));portraitChoice.applied=true;
  $('status').textContent=(auto?'写真からの候補　':'選択中　')+item.name+'　毛色や部位を調整できます。';
  displayPicks();return true
 }
 if(portraitChoice)portraitChoice.applied=false;
 return chooseBase(i,auto)
}
function thumbnail(el,i){
 const item=allCats[i],b=button(el,item.name,()=>pickCandidate(i),item.id===(settings[0].base||modelsById[settings[0].model||0]));
 const img=new Image();img.loading='lazy';img.alt='';img.dataset.id=item.id;b.prepend(img);thumbs.observe(img)
}
function displayPicks(){
 const el=$('picks');el.querySelectorAll('img').forEach(im=>thumbs.unobserve(im));el.replaceChildren();
 const source=ranked.length?ranked.slice(0,6):['chatora','mike-neko','saba-tora','shiro-neko','siamese-seal-point','sabi-neko'].map(id=>allCats.findIndex(c=>c.id===id));
 source.forEach(i=>thumbnail(el,i));
 $('pickTitle').textContent=ranked.length?'写真に近い候補（毛色・模様）':'似ている子を選ぶ';
 $('aim').hidden=!ranked.length
}
function browse(){
 const input=$('query').value.trim().toLowerCase(),area=$('choices');area.querySelectorAll('img').forEach(im=>thumbs.unobserve(im));area.replaceChildren();
 const list=(ranked.length?ranked:allCats.map((_,i)=>i)).filter(i=>{
  const c=allCats[i];return (!$('hair').value||c.tags.includes($('hair').value))&&(!$('pattern').value||c.tags.includes($('pattern').value))&&(c.name+c.id+c.tags.join('')).toLowerCase().includes(input)
 });
 if(input)list.sort((a,b)=>Number(allCats[b].name.includes(input))-Number(allCats[a].name.includes(input)));
 $('count').textContent=list.length?list.length+' 種類':'該当なし。条件を減らしてみてください。';
 list.forEach(i=>thumbnail(area,i));area.scrollTop=0
}
$('browse').onclick=()=>{browse();$('library').showModal()};
$('query').oninput=$('pattern').onchange=$('hair').onchange=browse;
$('all').onclick=()=>{for(const k of ['query','pattern','hair'])$(k).value='';browse()};
$('dismiss').onclick=()=>$('library').close();
$('aim').onclick=()=>{
 aim=!aim;$('aim').textContent=aim?'範囲指定をやめる':'写真の猫を指定';
 if(aim){ref.hidden=false;$('fold').textContent='畳む';resizePhoto(true);$('zoom').textContent='縮小';$('status').textContent='写真の猫をタップすると、その周辺の毛色と模様から候補を探します。'}
};
async function loadBase(id){
 if(cache.has(id))return cache.get(id);
 const item=allCats.find(c=>c.id===id);
 const images=await imagesFor(item.id);
 const list=Array.from({length:9},(_,f)=>{
  const w=f?256:512,c=canvas(w),g=ctx(c),im=images[+!!f];
  if(f)g.drawImage(im,(f-1)%4*im.width/4,Math.floor((f-1)/4)*im.height/2,im.width/4,im.height/2,0,0,w,w);
  else g.drawImage(im,0,0,w,w);
  const raw=g.getImageData(0,0,w,w),out=g.createImageData(w,w),zones=segment(raw,w,f);
  return {c,g,raw,out,zones}
 });
 if(cache.size>=3)cache.delete([...cache.keys()].find(key=>key!==settings[0].base));
 cache.set(id,list);return list
}
// Keep the pupil, camera, buttons, outlines and pink details. Only recolour a
// confident iris around a dark pupil. A hidden eye has no mask.
function segment(raw,w,f){
 const a=raw.data,z=new Uint8Array(w*w),scale=w/256;
 const lum=i=>(a[i*4]+a[i*4+1]*2+a[i*4+2])/4;
 const colored=i=>a[i*4+3]>225&&lum(i)>63&&Math.max(a[i*4],a[i*4+1],a[i*4+2])-Math.min(a[i*4],a[i*4+1],a[i*4+2])>20;
 let best=0,eye;
 for(let y=f?75:165;y<(f?193:266);y+=2)for(let x=f?40:150;x<(f?166:236);x+=2){
  const i=y*w+x;if(lum(i)>51||a[i*4+3]<220)continue;
  for(const r of f?[8,10,12]:[18,21,24]){
   let score=0,black=0,shine=0;
   for(const dx of [-.4,0,.4])for(const dy of [-.4,0,.4]){
    const v=lum(i+Math.round(dx*r)+w*Math.round(dy*r));
    if(v<48)black++
   }
   if(black<6)continue;
   for(let sy=-Math.floor(r*.81);sy<=Math.floor(r*.55);sy++)
    for(let sx=-Math.floor(r*.72);sx<=Math.floor(r*.8);sx++){
     const q=i+sy*w+sx;
     if(lum(q)>195&&a[q*4+3]>226&&Math.abs(a[q*4]-a[q*4+2])<52)shine++
    }
   if(shine<(f?2:5))continue;
   for(let n=0;n<16;n++){
    const t=n*Math.PI/8,dx=Math.cos(t),dy=Math.sin(t);
    const sample=k=>i+Math.round(dy*k)*w+Math.round(dx*k);
    if(colored(sample(r)))score+=1;
    if(lum(sample(r*.46))<53)score+=.32;
    if(lum(sample(r*1.36))<75)score+=.22
   }
   if(score>best){best=score;eye=[x,y,r]}
  }
 }
 // The sixth and seventh poses have severe occlusion. Keep their original detail.
 const found=f!==6&&f!==7&&best>(f===8?18:15.5);
 if(found)z.eye=eye.map(n=>n/scale);
 for(let i=0;i<z.length;i++){
  const k=i*4;if(!a[k+3])continue;
  const x=i%w,y=Math.floor(i/w),l=lum(i);
  if(found&&Math.hypot(x-eye[0],y-eye[1])<eye[2]*1.33){
   if(colored(i)&&Math.hypot(x-eye[0],y-eye[1])<eye[2]*1.21)z[i]=5;
   continue
  }
  if(l<33||a[k]-a[k+1]>28&&a[k+2]>a[k+1]-15)continue;
  if(found&&Math.hypot(x-eye[0]-scale*54,y-eye[1]+(f?23:0))<scale*21)continue;
  if(l<85&&Math.abs(a[k]-a[k+2])<10&&x/w>.27&&x/w<.76&&y/w>.48&&y/w<.83)continue;
  z[i]=l<110?1:l>193?3:2
 }
 return z
}
function generalRender(){
 const colors=settings.map(s=>s.color&&rgb(s.color));
 for(const {raw,out,g,zones} of frames){
  const a=raw.data,b=out.data;b.set(a);
  for(let i=0;i<zones.length;i++){
   const z=zones[i];if(!z)continue;
   const k=i*4,l=(a[k]+a[k+1]*2+a[k+2])/4;
   if(z===5){if(colors[5])for(let j=0;j<3;j++)b[k+j]=colors[5][j]*l/152;continue}
   const dark=clamp((131-l)/52,0,1),white=clamp((l-165)/55,0,1);
   for(let j=0;j<3;j++){
    const tint=(id,mid,original)=>colors[id]?settings[id].flat?colors[id][j]:colors[id][j]*(.29+.71*l/mid):original;
    const base=tint(0,165,a[k+j]);
    b[k+j]=dark*tint(1,85,base)+white*tint(3,225,base)+(1-dark-white)*tint(2,151,base)
   }
  }
  g.putImageData(out,0,0)
 }
 finishRender()
}
async function chooseBase(i,auto=false){loading++;try{return await applyBase(i,auto)}finally{loading--}}
async function applyBase(i,auto=false){
 const token=++pending,item=allCats[i],model=modelsById.indexOf(item.id);
 if($('library').open)$('library').close();
 stop();selected=0;
 try{
  if(model<0)await loadBase(item.id);
  if(token!==pending)return false;
  edit(()=>{settings=blank();if(model<0)settings[0].base=item.id;else settings[0].model=model});
  $('status').textContent=(auto?'毛色からの候補　':'選択中　')+item.name+'　ほかの候補も試せます。';
  displayPicks();if(guideMode!=='base')$('stage').scrollIntoView({block:'nearest'});return true
 }catch(err){if(token===pending){$('status').textContent='素材を開けませんでした。別の候補を選んでください。';console.error(err)}return false}
}
const toneLabels=['全体','暗い毛','中間色','明るい毛','','瞳'];
function generalControls(){
 const base=settings[0].base,custom=!!base;
 $('swap').hidden=$('example').hidden=custom;
 $('instructions').textContent=custom?'元の柄を保ち、毛の明るさごとに色を調整できます。瞳は識別できたコマに反映します。':'左右は猫から見た向きです。胸や前足をタップして編集できます。';
 if(!custom)return;
 $('breed').textContent=allCats.find(c=>c.id===base).name;
 $('markings').hidden=true;$('sizes').hidden=true;$('modes').hidden=false;
 $('parts').replaceChildren();for(const j of [0,1,2,3,5])button($('parts'),toneLabels[j],()=>select(j),selected===j);
 $('heading').textContent=toneLabels[selected]+'の色　'+(settings[selected].color||'元の色');
 options('modes',selected===5?['元の瞳に戻す']:['毛並みを残す','指定色 100%','色を外す'],selected===5?-1:settings[selected].color?+settings[selected].flat:2,i=>selected===5||i===2?paint(null):update({flat:!!i,color:settings[selected].color||'#ffffff'}))
}

const detailLabels=['右耳','左耳','目','鼻','右前足','左前足','右後ろ足','左後ろ足','しっぽ'];
const neutral=()=>({size:100,width:100,tilt:0,intensity:82,length:100,thick:100,color:null,corrections:{}});
let activePart=0,fineMode=false,placing=false,linked=false,dragStart=null;
const detailOf=i=>settings[0].detail?.[i]||neutral();
const footMap=[
 [[43,171,17,17],[201,171,17,17],[89,216,29,14],[159,216,29,14]],
 [[121,199,20,14],[84,199,15,12],[178,197,20,13],null],
 [[111,169,18,18],[151,128,18,15],[182,191,19,15],null],
 [[108,168,18,18],[145,122,17,15],[181,184,18,19],[200,139,18,21]],
 [[102,166,18,20],[147,117,17,15],[170,184,19,19],[192,137,19,21]],
 [[110,162,18,19],[149,123,16,15],[174,187,18,18],[191,138,18,20]],
 [[130,134,15,14],[142,112,15,11],[199,156,14,15],[181,123,15,12]],
 [null,null,null,null],[[117,199,19,13],[84,199,15,12],[174,197,19,13],null]
];
const tailMap=[[214,161,17,43],[217,192,16,22],[218,193,17,23],[222,190,15,25],[220,190,16,25],[216,190,16,25],[215,191,17,22],[216,194,17,21],[218,194,17,20]];
function anchors(f){
 const {base,model}=settings[0],frame=frames[f],short=model===2;
 let eye,lens,nose,feet=footMap[f].slice(),tail=tailMap[f];
 if(base){
  eye=frame.zones.eye;
  if(!f)eye||=[99,106,14];
 }else if(model===3){
  const unit=f?1:2,convert=p=>p&&p.map(v=>v/unit);
  const [e,l,n,left,right]=tuxMap[f].map(convert);
  eye=e;lens=l;nose=n;feet[0]=right;feet[1]=left;
 }else if(model){
  const m=(short?shortMap:longMap)[f];eye=m[0];lens=m[1];feet=[m[5],m[4],m[7],m[6]];
  if(!f)nose=short?[128,124]:[128,125]
 }else{
  const protect=masks[f][3];eye=protect[0];lens=protect[1];nose=protect[2];
  if(!f)nose=[125,125];
  if(f===6){eye=null;nose=null}
  feet=[
   [[41,180,16,16],[196,179,14,16],[88,220,28,13],[160,220,27,13]],
   [[128,193,22,13],[90,198,14,10],[177,195,20,12],null],
   [[108,173,20,19],[149,131,18,15],[170,198,18,12],null],
   [[90,175,19,19],[140,127,17,14],[181,179,20,21],[195,132,17,21]],
   [[105,168,19,22],[159,120,18,16],[183,182,20,22],[200,135,17,20]],
   [[85,151,19,19],[155,109,20,14],[164,173,19,20],[198,132,17,20]],
   [[137,108,16,12],null,null,[187,117,17,14]],
   [null,null,null,null],[null,null,null,null]
  ][f]
 }
 if(f===6||f===7){eye=null;nose=null}
 const mirror=f===8&&eye&&eye[0]>112;
 if(f===8&&base&&!eye)feet=[null,null,null,null];
 if(mirror){
  tail=[41,193,15,22];
  if(base)feet=[[168,200,18,12],[135,199,21,13],null,[76,198,18,13]]
 }
 if(model===3){
  if(f===1)feet[2]=[177,201,20,13];
  if(f===2)feet[2]=[184,193,18,15];
  if(f===3){feet[2]=[187,184,18,19];feet[3]=[199,137,16,19]}
  if(f===4){feet[2]=[175,184,17,19];feet[3]=[198,136,17,19]}
  if(f===5){feet[2]=[182,188,17,17];feet[3]=[196,134,14,17]}
  if(f===6)feet=[null,feet[1],null,[191,127,14,10]];
  if(f===8)feet=[feet[0],feet[1],null,[84,198,18,13]];
  tail=[[220,159,16,44],[222,195,17,23],[223,195,15,24],[226,185,14,26],[224,188,15,25],[222,191,15,25],[218,193,17,23],[221,194,16,23],[38,193,17,24]][f]
 }
 if(base&&/manx|bobtail|cymric|toybob/.test(base))tail=null;
 let ears=[null,null];
 if(!f){
  const top=frame.raw.data,points=[];
  for(const side of [0,1]){
   let hit;
   for(let y=15;y<94&&!hit;y++)for(let x=side?153:37;x<(side?219:103);x++){
    if(top[(y*2*512+x*2)*4+3]>180){hit=[clamp(x,side?167:55,side?193:89),y+18,23,24];break}
   }
   points.push(hit)
  }
  ears=points;
  if(model===1)ears=[[79,56,19,22],[178,56,19,22]];
  if(!model&&!base)ears=[[79,54,21,25],[174,54,21,25]]
 }else if(eye){
  const dx=lens?lens[0]-eye[0]:mirror?44:43,dy=lens?lens[1]-eye[1]:mirror?29:-28;
  const x=eye[0],y=eye[1];
  ears=[[x-dx*.25+dy*.9,y-dy*.25-dx*.9,15,16],[x+dx*1.18+dy*.91,y+dy*1.18-dx*.91,15,16]];
  if(mirror)ears.reverse()
 }else if(f===6||f===7||f===8)ears=[[65,92,14,16],null];
 if(eye&&!nose){
  if(!f)nose=[eye[0]+27,eye[1]+14];
  else{
   const dx=lens?lens[0]-eye[0]:mirror?44:43,dy=lens?lens[1]-eye[1]:mirror?29:-28;
   nose=[eye[0]+.48*dx-.24*dy,eye[1]+.48*dy+.24*dx]
  }
 }
 if(model===3&&f){
  ears=[null,[[29,151,13,15],[119,98,13,14]],[[31,126,13,15],[116,72,13,15]],[[27,139,13,14],[97,80,13,15]],[[36,130,13,15],[111,77,13,15]],[[34,151,13,15],[96,87,12,12]],[[64,114,11,13],null],[[69,91,14,14],null],[[163,97,14,14],[222,152,14,14]]][f]
 }
 const r=eye?eye[2]||12:0;
 return [...ears,eye?[eye[0],eye[1],r,r]:null,nose?[nose[0],nose[1],f?5.8:7,f?4.2:4.8]:null,...feet,tail]
}
function areaFor(id,f){
 const correction=detailOf(id).corrections[f];
 if(correction===null)return null;
 if(correction)return correction;
 return frames[f].areas[id]
}
// Per-pose coverage in source coordinates. Intersect each region with the
// visible silhouette, subtract closer parts and protect the camera and pads.
// Cache only the cropped mask. Position corrections invalidate that pose.
function partMask(frame,id,f,box){
 const unit=frame.c.width/256,raw=frame.raw.data,w=frame.c.width;
 const regions=frame.areas.map((_,i)=>areaFor(i,f));
 const key=JSON.stringify(regions);
 if(frame.maskKey!==key){frame.maskKey=key;frame.masks=[]}
 if(frame.masks[id])return frame.masks[id];
 const [cx,cy,rx,ry]=box.map(n=>n*unit);
 const radius=id===8?1.28:1.09;
 const left=Math.max(0,Math.floor(cx-radius*rx)),top=Math.max(0,Math.floor(cy-radius*ry));
 const width=Math.max(0,Math.min(w,Math.ceil(cx+radius*rx))-left);
 const height=Math.max(0,Math.min(w,Math.ceil(cy+radius*ry))-top);
 const mask=new Uint8Array(width*height);
 const priorities=[1,1,4,4,3,3,2,2,0];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const px=left+x,py=top+y,k=(py*w+px)*4;
  if(!raw[k+3])continue;
  const d=Math.hypot((px-cx)/rx,(py-cy)/ry);
  if(d>=radius)continue;
  const r=raw[k],g=raw[k+1],b=raw[k+2],l=(r+2*g+b)/4;
  if(id===2&&(l<42||l>236||Math.max(r,g,b)-Math.min(r,g,b)<12))continue;
  if(id>=4&&id<=7&&f&&r-g>49&&b>g-15)continue;
  let coverage=clamp((radius-d)/(id===8?.76:.33),0,1);
  for(let other=0;other<regions.length;other++){
   const p=regions[other];if(!p||id===other)continue;
   const delta=Math.hypot((px/unit-p[0])/p[2],(py/unit-p[1])/p[3]);
   if((priorities[other]>priorities[id]&&delta<.94)||(priorities[other]===priorities[id]&&delta<d)){coverage=0;break}
  }
  if(!f&&Math.hypot(px/unit-156,py/unit-108)<19)coverage=0;
  mask[y*width+x]=Math.round(coverage*255)
 }
 return frame.masks[id]={left,top,width,height,mask}
}
function tweak(frame,id,f){
 const part=detailOf(id),box=areaFor(id,f);
 if(!box||(!part.color&&part.size===100&&part.width===100&&!part.tilt))return;
 const coverage=partMask(frame,id,f,box);
 const {g,c}=frame,w=c.width,unit=w/256,[cx,cy,rx,ry]=box.map(v=>v*unit);
 const x0=Math.max(0,Math.floor(cx-rx*1.85)),x1=Math.min(w,Math.ceil(cx+rx*1.85));
 const y0=Math.max(0,Math.floor(cy-ry*1.85)),y1=Math.min(w,Math.ceil(cy+ry*1.85));
 if(x1<=x0||y1<=y0)return;
 const width=x1-x0,height=y1-y0,src=g.getImageData(x0,y0,width,height),dst=g.createImageData(width,height);
 const a=src.data,b=dst.data,col=part.color&&rgb(part.color);b.set(a);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const dx=(x+x0-cx)/rx,dy=(y+y0-cy)/ry,d=Math.sqrt(dx*dx+dy*dy);
  if(d>1.7)continue;
  const blend=clamp((1.67-d)/1.07,0,1);
  let weight=blend*blend*(3-2*blend);
  // Guard adjacent body parts while allowing the outer contour to move.
  for(let other=0;other<frame.areas.length;other++){
   if(id===other)continue;
   const p=areaFor(other,f);
   if(!p)continue;
   const distance=Math.hypot(((x+x0)/unit-p[0])/p[2],((y+y0)/unit-p[1])/p[3]);
   if(distance<d)weight*=clamp((distance-.7)/.5,0,1)
  }
  const u=x+rx*weight*(dx*(10000/(part.size*part.width)-1)+part.tilt/100*dy);
  const v=y+ry*weight*dy*(100/part.size-1);
  if(u<0||v<0||u>=width-1||v>=height-1)continue;
  const j=4*(y*width+x),sx=Math.floor(u),sy=Math.floor(v),k=4*(sy*width+sx);
  const ax=u-sx,ay=v-sy;
  for(let z=0;z<4;z++){
   const q=k+z;
   b[j+z]=(a[q]*(1-ax)+a[q+4]*ax)*(1-ay)+(a[q+width*4]*(1-ax)+a[q+width*4+4]*ax)*ay
  }
  if(!col||!b[j+3])continue;
  const l=(b[j]+2*b[j+1]+b[j+2])/4;
  const mx=x0+Math.round(u)-coverage.left,my=y0+Math.round(v)-coverage.top;
  if(mx<0||my<0||mx>=coverage.width||my>=coverage.height)continue;
  let alpha=coverage.mask[my*coverage.width+mx]/255*part.intensity/100;
  if(!alpha)continue;
  if(id===2&&(l<42||l>236||Math.max(b[j],b[j+1],b[j+2])-Math.min(b[j],b[j+1],b[j+2])<12))continue;
  if(id===3&&l<37)alpha*=.24;
  if(id>=4&&id<=7&&f&&b[j]-b[j+1]>49&&b[j+2]>b[j+1]-15)continue;
  const factor=id===2?l/154:id===3?.31+l/243:.45+l/310;
  for(let z=0;z<3;z++)b[j+z]+=(col[z]*factor-b[j+z])*alpha
 }
 g.putImageData(dst,x0,y0)
}
// 耳・しっぽの長さと、しっぽの太さ。付け根を固定して、先のほうへ伸び縮みさせる
function stretch(frame,id,f){
 const part=detailOf(id),box=areaFor(id,f),L=(part.length??100)/100,T=id===8?(part.thick??100)/100:1;
 if(!box||(L===1&&T===1))return;
 const {g,c}=frame,w=c.width,unit=w/256,[cx,cy,rx,ry]=box.map(v=>v*unit);
 const src=g.getImageData(0,0,w,w),a=src.data;
 let ox,oy;
 const face=id<2&&(frame.areas[2]||frame.areas[3]);
 if(face){ox=face[0]*unit;oy=face[1]*unit}else{
  let n=0;ox=oy=0;
  for(let y=0;y<w;y+=4)for(let x=0;x<w;x+=4)if(a[(y*w+x)*4+3]>128){ox+=x;oy+=y;n++}
  ox/=n||1;oy/=n||1
 }
 let ex=cx-ox,ey=cy-oy;const len=Math.hypot(ex,ey)||1;ex/=len;ey/=len;
 const r=1/Math.hypot(ex/rx,ey/ry),px=cx-ex*r*.8,py=cy-ey*r*.8;
 const dist=(x,y)=>Math.hypot((x-cx)/rx,(y-cy)/ry);
 const reach=Math.max(rx,ry)*1.7*Math.max(1,L,T)+r;
 const out=g.createImageData(w,w),b=out.data;b.set(a);
 for(let y=Math.max(0,Math.floor(cy-reach));y<Math.min(w,cy+reach);y++)
 for(let x=Math.max(0,Math.floor(cx-reach));x<Math.min(w,cx+reach);x++){
  const along=(x-px)*ex+(y-py)*ey;if(along<=0)continue;
  const across=-(x-px)*ey+(y-py)*ex;
  const grow=clamp(along/(r*.6),0,1),al=along/L,ac=across/(1+(T-1)*grow);
  const sx=px+ex*al-ey*ac,sy=py+ey*al+ex*ac;
  const d=Math.min(dist(x,y),dist(sx,sy));
  if(d>=1.55)continue;
  const m=clamp((1.55-d)/.4,0,1),u=x+(sx-x)*m,v=y+(sy-y)*m,j=(y*w+x)*4;
  if(u<0||v<0||u>=w-1||v>=w-1){b[j+3]=0;continue}
  const ix=Math.floor(u),iy=Math.floor(v),ax=u-ix,ay=v-iy,k=(iy*w+ix)*4;
  const wt=[(1-ax)*(1-ay),ax*(1-ay),(1-ax)*ay,ax*ay],at=[k,k+4,k+w*4,k+w*4+4];
  let alpha=0,rgbSum=[0,0,0];
  for(let q=0;q<4;q++){const qa=a[at[q]+3]*wt[q];alpha+=qa;for(let z=0;z<3;z++)rgbSum[z]+=a[at[q]+z]*qa}
  b[j+3]=alpha;if(alpha)for(let z=0;z<3;z++)b[j+z]=rgbSum[z]/alpha
 }
 g.putImageData(out,0,0)
}
// 毛の長さ：プラスは輪郭から毛を生やし、マイナスは毛先を刈る
function fur(frame,f){
 const v=(settings[0].fur||0)/100;if(!v)return;
 const {g,c}=frame,w=c.width,unit=w/256,src=g.getImageData(0,0,w,w),a=src.data;
 const alpha=(x,y)=>x<0||y<0||x>=w||y>=w?0:a[(y*w+x)*4+3];
 if(v<0){
  const k=Math.max(1,Math.round(-v*4*unit)),out=g.createImageData(w,w),b=out.data;b.set(a);
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   if(!alpha(x,y))continue;
   let m=255;
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]])m=Math.min(m,alpha(x+Math.round(dx*k),y+Math.round(dy*k)));
   b[(y*w+x)*4+3]=Math.min(alpha(x,y),m)
  }
  g.putImageData(out,0,0);return
 }
 let seed=f*7919+1;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 g.save();g.lineCap='round';g.lineWidth=.7*unit;
 const step=Math.max(1,Math.round(unit));
 for(let y=0;y<w;y+=step)for(let x=0;x<w;x+=step){
  if(alpha(x,y)<150)continue;
  const r=2*step;
  if(alpha(x+r,y)>40&&alpha(x-r,y)>40&&alpha(x,y+r)>40&&alpha(x,y-r)>40)continue;
  let nx=0,ny=0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const q=alpha(x+dx*r,y+dy*r);nx-=dx*q;ny-=dy*q}
  const l=Math.hypot(nx,ny);if(!l)continue;nx/=l;ny/=l;
  const ix=Math.round(x-nx*r),iy=Math.round(y-ny*r);if(alpha(ix,iy)<150)continue;
  const k=(iy*w+ix)*4,size=v*unit*(3+9*rnd()),turn=(rnd()-.5)*.9;
  const dx=nx*Math.cos(turn)-ny*Math.sin(turn),dy=nx*Math.sin(turn)+ny*Math.cos(turn);
  g.strokeStyle='rgba('+a[k]+','+a[k+1]+','+a[k+2]+',.6)';
  g.beginPath();g.moveTo(x-dx*unit,y-dy*unit);
  g.quadraticCurveTo(x+dx*size*.6,y+dy*size*.6,x+dx*size,y+dy*size+size*.25);g.stroke()
 }
 g.restore()
}
function shape(frame,f){
 for(const id of [0,1,8])stretch(frame,id,f);
 fur(frame,f)
}
function finishRender(){
 for(const [f,frame] of frames.entries()){
  frame.areas??=anchors(f);
  for(const key of Object.keys(settings[0].detail||{}))tweak(frame,+key,f);
  shape(frame,f)
 }
 show(pose);controls();fineControls()
}
function redrawDetail(){
 for(const [f,frame] of frames.entries()){
  frame.g.putImageData(frame.out,0,0);
  for(const key of Object.keys(settings[0].detail||{}))tweak(frame,+key,f);
  shape(frame,f)
 }
 show(pose)
}
function modify(fn){
 const details=settings[0].detail??={};
 for(const id of linked&&[0,1,4,5,6,7].includes(activePart)?[activePart,activePart^1]:[activePart]){
  const part=details[id]??=neutral();fn(part)
 }
}
function anchorOverlay(){
 if(!fineMode||timer||!placing)return;
 const box=areaFor(activePart,pose);if(!box)return;
 const g=ctx($('cat'));g.save();g.scale(2,2);g.beginPath();g.ellipse(...box,0,0,7);g.lineWidth=2.5;g.strokeStyle='#fff';g.stroke();g.lineWidth=1.5;g.setLineDash([4,2]);g.strokeStyle='#b74322';g.stroke();g.restore()
}
function fineControls(){
 $('fine').hidden=!fineMode;$('basic').hidden=fineMode;
 $('toggle').textContent=fineMode?'← 毛色・柄に戻る':'耳・足・目・鼻・しっぽを編集';
 if(!fineMode)return;
 const p=detailOf(activePart);
 options('featureList',detailLabels,activePart,i=>{activePart=i;placing=false;fineControls();show(pose)});
 $('both').hidden=![0,1,4,5,6,7].includes(activePart);
 $('both').setAttribute('aria-pressed',linked);
 $('fineColor').style.background=p.color||'#805436';
 $('fineTitle').textContent=detailLabels[activePart]+'の色と形';
 for(const k of ['size','width','length','thick','tilt','intensity']){
  $(k).value=p[k]??100;$(k+'Value').textContent=(p[k]??100)+(k==='tilt'?'':'%')
 }
 $('lengthRow').hidden=![0,1,8].includes(activePart);
 $('thickRow').hidden=activePart!==8;
 $('width').parentElement.hidden=activePart===8;
 options('posesPick',['正面','1','2','3','4','5','6','7','8'],timer?-1:pose,f=>{stop();show(f);fineControls()});
 $('position').setAttribute('aria-pressed',placing);
 $('adjust').hidden=!placing;
 $('maskState').textContent=timer?'再生中':areaFor(activePart,pose)?'左右は猫から見た向きです。':'このコマは対象外です。見えている場合は位置を指定できます。';
 $('cat').style.touchAction=placing?'none':'manipulation';
 $('fineColor').style.opacity=p.color?1:.6;
 for(const b of $('detailPalette').children)b.setAttribute('aria-pressed',p.color===b.dataset.color)
}
function finePaint(color){edit(()=>modify(p=>p.color=color))}
$('toggle').onclick=()=>{fineMode=!fineMode;document.querySelector('main').classList.toggle('fineMode',fineMode);placing=false;stop();$('cat').style.touchAction='manipulation';fineControls();$('stage').scrollIntoView({block:'start'})};
$('both').onclick=()=>{linked=!linked;fineControls()};
$('position').onclick=()=>{if(timer)stop();placing=!placing;fineControls();show(pose)};
$('fineColor').onchange=e=>finePaint(e.target.value);
$('colorOff').onclick=()=>finePaint(null);
$('featureOff').onclick=()=>edit(()=>modify(p=>Object.assign(p,neutral())));
$('invisible').onclick=()=>edit(()=>{const d=settings[0].detail??={};(d[activePart]??=neutral()).corrections[pose]=null});
$('autoPos').onclick=()=>edit(()=>{delete detailOf(activePart).corrections[pose]});
function locate(box){
 const d=settings[0].detail??={};(d[activePart]??=neutral()).corrections[pose]=box
}
for(const [key,factor] of [['smaller',.86],['bigger',1.16]])$(key).onclick=()=>{
 const a=areaFor(activePart,pose);if(a)edit(()=>locate([a[0],a[1],clamp(a[2]*factor,2,60),clamp(a[3]*factor,2,70)]))
};
function rememberFine(){historyList.push(structuredClone(settings));if(historyList.length>40)historyList.shift()}
function drag(e){
 const rect=$('cat').getBoundingClientRect(),a=areaFor(activePart,pose);
 const r=activePart===3?5:activePart===2?12:16;
 locate([clamp((e.clientX-rect.left)*256/rect.width,0,255),clamp((e.clientY-rect.top)*256/rect.height,0,255),a?.[2]||r,a?.[3]||r]);
 redrawDetail()
}
$('cat').onpointerdown=e=>{
 if(!fineMode||!placing||timer)return;
 rememberFine();e.currentTarget.setPointerCapture(e.pointerId);dragStart=e.pointerId;drag(e)
};
$('cat').onpointermove=e=>{if(dragStart===e.pointerId)drag(e)};
$('cat').onlostpointercapture=()=>{dragStart=null;fineControls();$('undo').disabled=false};
{
 let down=false;
 $('fur').oninput=e=>{
  if(!down){rememberFine();down=true}
  settings[0].fur=+e.target.value;$('furValue').textContent=e.target.value;redrawDetail()
 };
 $('fur').onchange=()=>{down=false;$('undo').disabled=false}
}
for(const k of ['size','width','length','thick','tilt','intensity']){
 let down=false;
 $(k).oninput=e=>{
  if(!down){rememberFine();down=true}
  const value=+e.target.value;modify(p=>p[k]=value);$(k+'Value').textContent=value+(k==='tilt'?'':'%');redrawDetail()
 };
 $(k).onchange=()=>{down=false;controls();fineControls()}
}
palette($('detailPalette'),['#fffdf8','#e8b97a','#965d3d','#272022','#f4939e','#9ab880','#55afcd','#a68cc4']);
for(const b of $('detailPalette').children)b.onclick=()=>finePaint(b.dataset.color);

let picked;
function setSpectrum(){
 const h=+$('hue').value,s=+$('sat').value/100,v=+$('val').value/100;
 $('sv').style.setProperty('--h','hsl('+h+' 100% 50%)');
 const dot=$('sv').firstElementChild;dot.style.left=s*100+'%';dot.style.top=(1-v)*100+'%';
 const color=hex([5,3,1].map(n=>{const k=(n+h/60)%6;return 255*v*(1-s*Math.max(0,Math.min(1,k,4-k)))}));
 previewTint(color)
}
function previewTint(color){
 picked=color;$('sample').style.background=color;$('hex').value=color;$('useTint').disabled=false;
}
function readColor(color){
 const [r,g,b]=rgb(color),v=Math.max(r,g,b),diff=v-Math.min(r,g,b);
 $('hue').value=diff?Math.round((360+60*(v===r?(g-b)/diff:v===g?2+(b-r)/diff:4+(r-g)/diff))%360):0;
 $('sat').value=v?Math.round(diff/v*100):0;$('val').value=Math.round(v/255*100);
 setSpectrum();previewTint(color)
}
function openTint(){
 const label=fineMode?detailLabels[activePart]:settings[0].base?toneLabels[selected]:parts[selected];
 $('spectrumTitle').textContent=label+'の色';
 readColor((fineMode?detailOf(activePart).color:settings[selected===4?2:selected].color)||'#c88268');
 $('spectrum').showModal()
}
for(const id of ['hue','sat','val'])$(id).oninput=setSpectrum;
$('hex').oninput=e=>{
 const m=/^#?([0-9a-f]{6})$/i.exec(e.target.value);
 if(m)readColor('#'+m[1].toLowerCase());else $('useTint').disabled=true
};
function pointTint(e){
 const r=$('sv').getBoundingClientRect();
 $('sat').value=Math.round(100*clamp((e.clientX-r.left)/r.width,0,1));
 $('val').value=Math.round(100*clamp(1-(e.clientY-r.top)/r.height,0,1));setSpectrum()
}
$('sv').onpointerdown=e=>{$('sv').setPointerCapture(e.pointerId);pointTint(e)};
$('sv').onpointermove=e=>{if($('sv').hasPointerCapture(e.pointerId))pointTint(e)};
$('cancelTint').onclick=()=>$('spectrum').close();
$('useTint').onclick=()=>{paint(picked);$('spectrum').close()};
$('custom').onclick=$('fineColor').onclick=openTint;
function send(data){
 const msg=JSON.stringify(data);
 if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(msg);
 else parent.postMessage(msg,'*')
}
const requests=new Map();
function asset(id,roll=false){
 const key=id+(roll?'/roll':'/still');
 if(requests.has(key))return requests.get(key).promise;
 let resolve,reject;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
 const timeout=setTimeout(()=>{requests.delete(key);reject(Error('読み込みタイムアウト'))},30000);
 requests.set(key,{promise,resolve,reject,timeout});send({type:'asset',id,roll});return promise
}
async function imagesFor(id){
 return Promise.all([false,true].map(async roll=>{const im=new Image();im.src=await asset(id,roll);await im.decode();return im}))
}
const thumbs=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
  const image=e.target;thumbs.unobserve(image);
  asset(image.dataset.id).then(src=>image.src=src).catch(()=>image.alt='読込失敗')
 }
});
window.receiveMaker=data=>{
 if(data.type==='asset'){
  const request=requests.get(data.key);if(!request)return;
  clearTimeout(request.timeout);
  if(data.src)request.resolve(data.src);else{requests.delete(data.key);request.reject(Error('読み込み失敗'))}
 }else if(data.type==='error'){
  $('saveError').textContent='保存できませんでした。空き容量を確認してください。';$('saveCat').disabled=false
 }else if(data.type==='start'&&!window.started){
  window.started=true;
  init(data.recipe).then(()=>{startGuide(!!data.recipe);document.querySelector('main').inert=false;send({type:'ready'})}).catch(()=>send({type:'failed'}))
 }
};
window.addEventListener('message',e=>{if(e.source===parent&&e.data?.maker)window.receiveMaker(e.data.maker)});
$('saveCat').onclick=()=>{
 if(!frames.length||loading){$('saveError').textContent='読み込みが終わったら、もう一度保存してください。';return}
 $('saveCat').disabled=true;
 try{
  const front=canvas(384),sheet=canvas(768,384);
  ctx(front).drawImage(frames[0].c,0,0,384,384);
  const g=ctx(sheet);frames.slice(1).forEach(({c},i)=>g.drawImage(c,i%4*192,Math.floor(i/4)*192,192,192));
  const id=settings[0].base||modelsById[settings[0].model||0];
  send({type:'save',profile:{id,recipe:JSON.stringify(settings),still:front.toDataURL(),roll:sheet.toDataURL()}})
 }catch{window.receiveMaker({type:'error'})}
};
async function init(recipe){
 const images=await imagesFor(modelsById[0]);
 libraries.push(masks.map((_,i)=>prepare(images[+!!i],i)));
 for(const [i,map] of [longMap,shortMap].entries()){
  const pair=await imagesFor(modelsById[i+1]);
  libraries.push(map.map((m,f)=>makeFrame(pair[+!!f],f,m)))
 }
 const tux=await imagesFor(modelsById[3]);
 libraries.push(tuxMap.map((_,f)=>tuxFrame(tux[+!!f],f)));
 if(recipe){settings=JSON.parse(recipe);if(settings[0].base)await loadBase(settings[0].base)}
 displayPicks();render()
}
// Choices lead directly to the next relevant screen. Changes are saved only on review.
const guideScreens={
 photo:['写真からはじめる','写真を選ぶと、似た毛色や模様の候補を探します。写真なしでも作れます。'],
 base:['似ている子を選ぶ','毛の長さや模様を見比べて、似ている子をタップしてください。全種類からも選べます。'],
 finish:['どこまで仕上げる？','選んだ子のまま動きを確認できます。気になるところがあれば、ここから調整できます。'],
 color:['毛色を合わせる','部位を選んで色をタップします。自由色から好きな色も作れます。'],
 parts:['調整する場所を選ぶ','変えたい場所だけ選んでください。左右は猫から見た向きです。'],
 detail:['部位を合わせる','色や大きさを動かすと、見えているコマに反映されます。'],
 fur:['毛の長さを合わせる','短めから長めまで、猫の姿を見ながら調整できます。'],
 review:['ごろごろを確認','動いたときの姿を確認します。よければ迎えましょう。あとからも編集できます。']
};
const guidePartHints=['右側の耳','左側の耳','瞳の色や大きさ','鼻の色や大きさ','右前足の形や色','左前足の形や色','右後ろ足の形や色','左後ろ足の形や色','しっぽの長さや太さ'];
let guideStep=0,guideMode='photo',guideFeature=0,guideReady=false;
const guideHistory=[];
function guideFine(on){
 if(fineMode!==on)$('toggle').click()
}
function guideChoice(title,hint,action){
 const b=document.createElement('button'),label=document.createElement('strong'),sub=document.createElement('small');
 b.type='button';label.textContent=title;sub.textContent=hint;b.append(label,sub);b.onclick=action;$('guideActions').append(b)
}
function drawGuide(){
 const main=document.querySelector('main'),progress=[0,1,2,2,3][guideStep];
 main.dataset.guide=String(guideStep);main.dataset.mode=guideMode;
 $('guideCount').textContent=(progress+1)+' / 4';
 $('guideTitle').textContent=guideMode==='detail'?detailLabels[guideFeature]+'を合わせる':guideScreens[guideMode][0];
 $('guideText').textContent=guideScreens[guideMode][1];
 $('guideProgress').replaceChildren();
 for(let i=0;i<4;i++){
  const dot=document.createElement('span');dot.className=i<=progress?'done':'';
  $('guideProgress').append(dot)
 }
 $('guideActions').replaceChildren();
 $('guideActions').hidden=guideMode!=='finish'&&guideMode!=='parts';
 if(guideMode==='finish'){
  guideChoice('このまま動きを確認 →','今の見た目でごろごろを見ます。',()=>nextGuide(4,'review'));
  guideChoice('毛色・模様を調整','部位ごとの色を選びます。',()=>nextGuide(2,'color'));
  guideChoice('耳・目・足・しっぽを調整','好きな部位の形や色を変えます。',()=>nextGuide(3,'parts'));
  guideChoice('別のベースを選ぶ','候補を選び直せます。',()=>nextGuide(1,'base'))
 }else if(guideMode==='parts'){
  guideChoice('毛の長さ','短め・長めを調整します。',()=>nextGuide(3,'fur'));
  detailLabels.forEach((label,i)=>guideChoice(label,guidePartHints[i],()=>nextGuide(3,'detail',i)))
 }
 $('guideBack').hidden=!guideHistory.length;
 $('guideNoPhoto').hidden=guideMode!=='photo';
 $('guideNext').hidden=!['base','color','parts','detail','fur'].includes(guideMode);
 $('guideNext').textContent=guideMode==='base'?'今の子で進む →':
  ['detail','fur'].includes(guideMode)?'ほかの部位を選ぶ':'ごろごろを確認 →';
 $('guideFinish').hidden=!['color','detail','fur'].includes(guideMode);
 $('guideFinish').textContent=guideMode==='color'?'耳・目・足も調整':'ごろごろを確認 →';
 $('guideEdit').hidden=guideMode!=='review';
 $('guideSaveNote').hidden=guideMode!=='review';
 $('guideFeatureText').hidden=guideMode!=='detail';
 $('guideFeatureText').textContent=guideMode==='detail'?'左右は猫から見た向きです。':'';
 if(guideMode==='photo')$('tag').textContent='完成イメージ'
}
function goGuide(step,mode,feature=0){
 // Cancel any unfinished base load when leaving a screen.
 pending++;stop();placing=false;guideStep=step;guideMode=mode;guideFeature=feature;
 guideFine(mode==='detail'||mode==='fur');
 if(mode==='detail'||mode==='fur'){
  activePart=feature;linked=false;fineControls();show(0)
 }
 if(mode==='color'){selected=0;controls()}
 drawGuide();window.scrollTo(0,0);
 if(mode==='review'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)$('play').click()
}
function nextGuide(step,mode,feature=0){
 if(guideMode===mode&&guideFeature===feature)return;
 guideHistory.push({step:guideStep,mode:guideMode,feature:guideFeature});
 goGuide(step,mode,feature)
}
function backGuide(){
 const prev=guideHistory.pop();if(prev)goGuide(prev.step,prev.mode,prev.feature)
}
function chooseOtherPart(){
 if(guideHistory.at(-1)?.mode==='parts')backGuide();else nextGuide(3,'parts')
}
async function pickCandidate(i){
 pending++;
 const mode=guideMode,choice=selectCandidate(i),token=pending,ok=await choice;
 if(ok!==false&&token===pending&&guideReady&&mode==='base'&&guideMode==='base')nextGuide(2,'finish')
}
$('guideNext').onclick=()=>{
 if(guideMode==='base')nextGuide(2,'finish');
 else if(guideMode==='detail'||guideMode==='fur')chooseOtherPart();
 else if(guideMode==='color'||guideMode==='parts')nextGuide(4,'review')
};
$('guideBack').onclick=backGuide;
$('guideNoPhoto').onclick=()=>nextGuide(1,'base');
$('guideEdit').onclick=()=>nextGuide(2,'finish');
$('guideFinish').onclick=()=>guideMode==='color'?nextGuide(3,'parts'):nextGuide(4,'review');
const loadPhoto=$('file').onchange;
$('file').onchange=async event=>{
 const loaded=await loadPhoto(event);
 if(loaded&&guideMode==='photo'&&!photo.hidden)nextGuide(1,'base')
};
$('featureList').addEventListener('click',()=>{
 if(guideMode==='detail'){guideFeature=activePart;drawGuide()}
});
function startGuide(existing){
 guideReady=true;guideHistory.length=0;
 $('saveCat').textContent=existing?'変更を保存する':'この子を迎える';
 goGuide(existing?4:0,existing?'review':'photo')
}

document.querySelector('main').inert=true;
 const handshake=setInterval(()=>{if(window.started)clearInterval(handshake);else send({type:'init'})},750);
 send({type:'init'});
</script></html>`;
export const editor = template.replace('__CATALOG__', JSON.stringify(catalog))
 .replace('/*__PHOTO_MATCH_SOURCE__*/', () => photoMatchSource)
 .replace('/*__PHOTO_MATCH_CATALOG__*/ {}', () => JSON.stringify(matchCatalog));
