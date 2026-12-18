// 15秒のBGM/SFXをWAVとして合成（外部素材なし）
const fs = require('fs');
const SR = 44100, DUR = 15, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
const add = (t, d, fn, g = 1, pan = 0) => {
  const s = Math.floor(t * SR), e = Math.min(N, Math.floor((t + d) * SR));
  for (let i = s; i < e; i++) { const x = fn((i - s) / SR, (i - s) / (e - s)) * g; L[i] += x * (1 - pan) ; R[i] += x * (1 + pan); }
};
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const bell = (m, t, g = .25) => add(t, 0.7, (x, p) => (Math.sin(2*Math.PI*hz(m)*x) + .3*Math.sin(2*Math.PI*hz(m)*2*x)) * Math.exp(-5*x), g);
const kick = (t, g = .7) => add(t, .22, (x) => Math.sin(2*Math.PI*(50 + 110*Math.exp(-30*x))*x) * Math.exp(-14*x), g);
const hat = (t, g = .12) => add(t, .05, (x) => (Math.random()*2-1) * Math.exp(-70*x), g);
const bass = (m, t, d, g = .3) => add(t, d, (x) => Math.tanh(2*Math.sin(2*Math.PI*hz(m)*x)) * Math.exp(-3*x), g);
const pop = (t, g = .5) => add(t, .18, (x) => Math.sin(2*Math.PI*(300 + 900*Math.exp(-25*x))*x) * Math.exp(-18*x), g);
const sparkle = (t) => [84, 88, 91, 96].forEach((m, i) => bell(m, t + i*.06, .22));

// 0-1.9: 充電が減るチクタク + 上昇ライザー
for (let i = 0; i < 12; i++) add(i*0.15, .03, (x) => Math.sin(2*Math.PI*1800*x) * Math.exp(-120*x), .18);
add(0, 1.9, (x, p) => Math.sin(2*Math.PI*(180 + 1100*p*p)*x) * p * .5, .25);
// 1.9 インパクト
kick(1.9, .9); sparkle(1.9);
// 3.0- ビート (140BPM) とペンタトニックのメロディ
const beat = 60/140, scale = [72, 74, 76, 79, 81, 84];
const mel = [0,2,4,2, 3,4,5,4, 2,3,4,2, 0,2,3,1];
for (let t = 3.0, k = 0; t < 14.9; t += beat, k++) {
  kick(t, k % 2 ? .5 : .7); hat(t + beat/2);
  if (k % 4 === 0) bass(48 + [0,5,7,5][(k/4|0)%4], t, beat*3.5);
  bell(scale[mel[k % 16]], t, .2);
}
// カット位置のポップ音
[2.4, 6.4, 7.4, 8.4, 9.4, 10.9, 12.4].forEach(t => pop(t, .45));
// 13.0 CTAのチャイム
sparkle(13.0); sparkle(13.3);
for (let t = 2.6, g = .8; t < 5.4; t += .16, g *= .96) kick(t, g);
kick(0.02, 1);
// 終端フェード
let peak = 0;
for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / (SR*0.4)); L[i] *= f; R[i] *= f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
const g = 0.89 / peak, buf = Buffer.alloc(44 + N*4);
buf.write('RIFF',0); buf.writeUInt32LE(36+N*4,4); buf.write('WAVEfmt ',8); buf.writeUInt32LE(16,16); buf.writeUInt16LE(1,20); buf.writeUInt16LE(2,22);
buf.writeUInt32LE(SR,24); buf.writeUInt32LE(SR*4,28); buf.writeUInt16LE(4,32); buf.writeUInt16LE(16,34); buf.write('data',36); buf.writeUInt32LE(N*4,40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(L[i]*g*32767), 44+i*4); buf.writeInt16LE(Math.round(R[i]*g*32767), 46+i*4); }
fs.writeFileSync(process.argv[2], buf);
