// 第8弾: ゆるい生活音系。キック無し、タップ音+小さな鈴のBGM
const fs = require('fs');
const SR = 44100, DUR = 15, N = SR*DUR; const L = new Float32Array(N), R = new Float32Array(N);
const add = (t,d,fn,g=1) => { const s = Math.floor(t*SR), e = Math.min(N, Math.floor((t+d)*SR)); for (let i=s;i<e;i++){ const x = fn((i-s)/SR,(i-s)/(e-s))*g; L[i]+=x; R[i]+=x; } };
const hz = m => 440*Math.pow(2,(m-69)/12);
const marimba = (m,t,g=.2) => add(t,.6,x=>(Math.sin(2*Math.PI*hz(m)*x)+.25*Math.sin(2*Math.PI*hz(m)*4*x)*Math.exp(-30*x))*Math.exp(-7*x),g);
const pad = (m,t,d,g=.05) => add(t,d,(x,p)=>Math.sin(2*Math.PI*hz(m)*x)*Math.sin(Math.PI*p),g);
const pop = (t,g=.45,f=1) => add(t,.16,x=>Math.sin(2*Math.PI*(380*f+700*f*Math.exp(-28*x))*x)*Math.exp(-20*x),g);
const swish = (t,d,g=.12) => add(t,d,(x,p)=>(Math.random()*2-1)*Math.sin(Math.PI*p),g);
// 84bpm 風の緩いループ  Am F C G
const prog = [[57,60,64],[53,57,60],[48,52,55],[43,47,50]], mel = [76,72,74,72,69,72,67,64];
const beat = 60/84;
for (let b=0;b<22;b++){ const t=b*beat; if (t>=15) break;
  if (b%4===0) prog[(b/4)%4|0].forEach(m=>pad(m,t,beat*4,.045));
  marimba(prog[Math.floor(b/4)%4][b%3], t, .13); if (b%2===1) marimba(mel[b%8], t+beat*.5, .14); }
[1.11,2.11,3.21,4.10].forEach((t,i)=>pop(t,.5,1+.08*i));
pop(5.1,.4,.9); swish(6.9,2.0,.10);
[84,88,91].forEach((m,i)=>marimba(m,11.2+i*.09,.22)); marimba(96,11.5,.18);
const out = Buffer.alloc(N*4);
for (let i=0;i<N;i++){ const f=i>N-SR*.5?(N-i)/(SR*.5):1; const a=i<SR*.05?i/(SR*.05):1;
  out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.tanh(L[i])*30000*f*a)),i*4); out.writeInt16LE(Math.max(-32768,Math.min(32767,Math.tanh(R[i])*30000*f*a)),i*4+2); }
const h = Buffer.alloc(44); h.write('RIFF',0); h.writeUInt32LE(36+out.length,4); h.write('WAVEfmt ',8); h.writeUInt32LE(16,16); h.writeUInt16LE(1,20); h.writeUInt16LE(2,22); h.writeUInt32LE(SR,24); h.writeUInt32LE(SR*4,28); h.writeUInt16LE(4,32); h.writeUInt16LE(16,34); h.write('data',36); h.writeUInt32LE(out.length,40);
fs.writeFileSync(process.argv[2], Buffer.concat([h,out]));
