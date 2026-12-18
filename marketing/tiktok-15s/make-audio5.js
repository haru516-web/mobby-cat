// 7.5s以降のSFX/BGM (最初の7.5sは元動画の音をそのまま使う)
const fs = require('fs');
const SR = 44100, DUR = 15, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
const add = (t, d, fn, g = 1) => { const s = Math.floor(t*SR), e = Math.min(N, Math.floor((t+d)*SR));
  for (let i = s; i < e; i++) { const x = fn((i-s)/SR, (i-s)/(e-s)) * g; L[i] += x; R[i] += x; } };
const hz = m => 440 * Math.pow(2, (m-69)/12);
const bell = (m, t, g=.22) => add(t, .8, x => (Math.sin(2*Math.PI*hz(m)*x) + .3*Math.sin(2*Math.PI*hz(m)*2*x)) * Math.exp(-5*x), g);
const pop = (t, g=.5) => add(t, .18, x => Math.sin(2*Math.PI*(300+900*Math.exp(-25*x))*x) * Math.exp(-18*x), g);
const kick = (t, g=.6) => add(t, .22, x => Math.sin(2*Math.PI*(50+110*Math.exp(-30*x))*x) * Math.exp(-14*x), g);
const hat = (t, g=.08) => add(t, .05, x => (Math.random()*2-1)*Math.exp(-70*x), g);
const sparkle = t => [84,88,91,96].forEach((m,i) => bell(m, t+i*.06, .2));
const whoosh = (t, d=.35) => add(t, d, (x,p) => (Math.random()*2-1)*Math.sin(Math.PI*p)*.5, .25);
// 軽快なBGM 7.5s〜 (120BPM) C-G-Am-F ペンタ
const chords = [[60,64,67],[55,59,62],[57,60,64],[53,57,60]], mel = [79,81,84,81,79,76,79,72];
for (let b = 0; b < 15; b++) { const t = 7.5 + b*.5; if (t >= 15) break;
  kick(t, .45); hat(t+.25);
  chords[Math.floor(b/2)%4].forEach(m => bell(m-12, t, .08));
  bell(mel[b%8], t, .16); }
whoosh(7.4); pop(7.55, .6); sparkle(7.5);        // ホーム画面
whoosh(9.9); pop(9.95, .6); sparkle(9.9);        // コレクション
whoosh(12.2); kick(12.3, .9); sparkle(12.3);     // アイコン+CTA
bell(96, 13.3, .25); bell(100, 13.5, .25); bell(103, 13.7, .3);
const out = Buffer.alloc(N*4);
for (let i = 0; i < N; i++) { let f = i > N - SR*.4 ? (N-i)/(SR*.4) : 1;
  out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.tanh(L[i])*32000*f)), i*4);
  out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.tanh(R[i])*32000*f)), i*4+2); }
const h = Buffer.alloc(44); h.write('RIFF',0); h.writeUInt32LE(36+out.length,4); h.write('WAVEfmt ',8); h.writeUInt32LE(16,16);
h.writeUInt16LE(1,20); h.writeUInt16LE(2,22); h.writeUInt32LE(SR,24); h.writeUInt32LE(SR*4,28); h.writeUInt16LE(4,32); h.writeUInt16LE(16,34); h.write('data',36); h.writeUInt32LE(out.length,40);
fs.writeFileSync(process.argv[2], Buffer.concat([h,out]));
