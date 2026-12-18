// 第9弾: コミカルな「末路」ネタ。場面ごとにポップ音、ドン、しょんぼり下降音、締めのチャイム
const fs = require('fs');
const SR = 44100, DUR = 15, N = SR*DUR; const L = new Float32Array(N), R = new Float32Array(N);
const add = (t,d,fn,g=1) => { const s = Math.floor(t*SR), e = Math.min(N, Math.floor((t+d)*SR)); for (let i=s;i<e;i++){ const x = fn((i-s)/SR,(i-s)/(e-s))*g; L[i]+=x; R[i]+=x; } };
const hz = m => 440*Math.pow(2,(m-69)/12);
const mar = (m,t,g=.2) => add(t,.5,x=>(Math.sin(2*Math.PI*hz(m)*x)+.25*Math.sin(2*Math.PI*hz(m)*4*x)*Math.exp(-30*x))*Math.exp(-8*x),g);
const pop = (t,g=.5,f=1) => add(t,.16,x=>Math.sin(2*Math.PI*(380*f+700*f*Math.exp(-28*x))*x)*Math.exp(-20*x),g);
const kick = (t,g=.9) => add(t,.3,x=>Math.sin(2*Math.PI*(45+130*Math.exp(-28*x))*x)*Math.exp(-10*x),g);
const swish = (t,d,g=.1) => add(t,d,(x,p)=>(Math.random()*2-1)*Math.sin(Math.PI*p),g);
const wah = (t,m,d,g=.22) => add(t,d,(x,p)=>{ const f=hz(m)*(1-.06*p)*(1+.012*Math.sin(2*Math.PI*6*x)); return Math.tanh(2*Math.sin(2*Math.PI*f*x))*Math.sin(Math.PI*Math.min(1,p*1.4)) },g);
// 弾むBGM 110bpm
const beat = 60/110, bass=[45,45,48,43], mel=[72,76,79,76,74,72,71,67];
for (let b=0;b<34;b++){ const t=b*beat; if (t>=15) break;
  mar(bass[Math.floor(b/2)%4]+12*(b%2), t, .17); if (b%2===1) mar(mel[b%8], t+beat*.5, .13); if (b%4===0) kick(t,.28); }
// 場面転換 (2.8 / 5.6 / 8.6 / 11.6 / 13.0)
[2.8,5.6,8.6,11.6].forEach((t,i)=>{ swish(t-.12,.2,.12); pop(t,.55,1+.07*i); });
// 肉球どーん (cover全面 ~9.7)  → 「許す」
kick(9.65,1.1); add(9.65,.4,x=>(Math.random()*2-1)*Math.exp(-20*x)*.3,1); mar(84,10.5,.2); mar(91,10.62,.2);
// 30日目: しょんぼり下降(ワウワウ)
wah(11.7,60,.35); wah(12.05,59,.35); wah(12.4,58,.35); wah(12.75,56,.7,.2);
// CTA
swish(12.9,.15,.15); [84,88,91].forEach((m,i)=>mar(m,13.0+i*.09,.24)); mar(96,13.35,.2);
const out = Buffer.alloc(N*4);
for (let i=0;i<N;i++){ const f=i>N-SR*.4?(N-i)/(SR*.4):1; const a=i<SR*.03?i/(SR*.03):1;
  out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.tanh(L[i])*30000*f*a)),i*4); out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.tanh(R[i])*30000*f*a)),i*4+2); }
const h = Buffer.alloc(44); h.write('RIFF',0); h.writeUInt32LE(36+out.length,4); h.write('WAVEfmt ',8); h.writeUInt32LE(16,16); h.writeUInt16LE(1,20); h.writeUInt16LE(2,22); h.writeUInt32LE(SR,24); h.writeUInt32LE(SR*4,28); h.writeUInt16LE(4,32); h.writeUInt16LE(16,34); h.write('data',36); h.writeUInt32LE(out.length,40);
fs.writeFileSync(process.argv[2], Buffer.concat([h,out]));
