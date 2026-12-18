// 第7弾: 0秒目から音あり(肉球どん!)。S4(8.15-12.3s)は元動画の音を使うのでBGMを下げる
const fs = require('fs');
const SR = 44100, DUR = 15, N = SR*DUR; const L = new Float32Array(N), R = new Float32Array(N);
const duck = t => (t > 8.1 && t < 12.3) ? 0.35 : 1;
const add = (t, d, fn, g=1, nd=false) => { const s = Math.floor(t*SR), e = Math.min(N, Math.floor((t+d)*SR));
  for (let i = s; i < e; i++) { const x = fn((i-s)/SR, (i-s)/(e-s)) * g * (nd ? 1 : duck(i/SR)); L[i] += x; R[i] += x; } };
const hz = m => 440*Math.pow(2,(m-69)/12);
const bell = (m,t,g=.2) => add(t,.8,x=>(Math.sin(2*Math.PI*hz(m)*x)+.3*Math.sin(2*Math.PI*hz(m)*2*x))*Math.exp(-5*x),g);
const kick = (t,g=.6,nd) => add(t,.28,x=>Math.sin(2*Math.PI*(45+130*Math.exp(-28*x))*x)*Math.exp(-11*x),g,nd);
const hat = (t,g=.07) => add(t,.05,x=>(Math.random()*2-1)*Math.exp(-70*x),g);
const pop = (t,g=.5) => add(t,.18,x=>Math.sin(2*Math.PI*(300+900*Math.exp(-25*x))*x)*Math.exp(-18*x),g);
const whoosh = (t,d=.35,g=.25) => add(t,d,(x,p)=>(Math.random()*2-1)*Math.sin(Math.PI*p)*.5,g,true);
const sparkle = t => [84,88,91,96].forEach((m,i)=>bell(m,t+i*.06,.2));
// 0秒目: 肉球どん! + 柔らかいドスン
kick(0,1,true); add(0,.5,x=>(Math.random()*2-1)*Math.exp(-22*x)*.35,1,true); bell(60,0,.25);
whoosh(.25,1.6,.3);            // 肉球がひいていく
sparkle(1.95); pop(1.95,.55);  // 部屋が見える
for (let b = 0; b < 30; b++) { const t = 1.95 + b*.5; if (t >= 15) break;
  kick(t,.4); hat(t+.25); bell([79,81,84,81,79,76,79,72][b%8],t,.15); [[48,52,55],[43,47,50],[45,48,52],[41,45,48]][Math.floor(b/2)%4].forEach(m=>bell(m,t,.07)); }
whoosh(5.4,.4); pop(5.45,.5);  // コレクション
whoosh(8.1,.4);                // 実写パート
whoosh(12.2,.3); kick(12.3,.9,true); sparkle(12.3); bell(96,13.3,.25); bell(100,13.5,.25); bell(103,13.7,.3);
const out = Buffer.alloc(N*4);
for (let i=0;i<N;i++){ const f = i>N-SR*.4?(N-i)/(SR*.4):1;
  out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.tanh(L[i])*32000*f)),i*4); out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.tanh(R[i])*32000*f)),i*4+2); }
const h = Buffer.alloc(44); h.write('RIFF',0); h.writeUInt32LE(36+out.length,4); h.write('WAVEfmt ',8); h.writeUInt32LE(16,16); h.writeUInt16LE(1,20); h.writeUInt16LE(2,22); h.writeUInt32LE(SR,24); h.writeUInt32LE(SR*4,28); h.writeUInt16LE(4,32); h.writeUInt16LE(16,34); h.write('data',36); h.writeUInt32LE(out.length,40);
fs.writeFileSync(process.argv[2], Buffer.concat([h,out]));
