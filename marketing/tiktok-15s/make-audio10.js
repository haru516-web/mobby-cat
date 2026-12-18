// 第10弾 完全自作コント「猫にダメって言うと」: ブザー/いびき/シャー/ぼよーん/ぴょこ/歓声/チャイム + コミカルBGM
const fs = require('fs');
const SR = 44100, DUR = 15, N = SR * DUR; const L = new Float32Array(N), R = new Float32Array(N);
const add = (t, d, fn, g = 1) => { const s = Math.floor(t * SR), e = Math.min(N, Math.floor((t + d) * SR)); for (let i = s; i < e; i++) { const x = fn((i - s) / SR, (i - s) / (e - s)) * g; L[i] += x; R[i] += x; } };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const mar = (m, t, g = .2) => add(t, .5, x => (Math.sin(2 * Math.PI * hz(m) * x) + .25 * Math.sin(2 * Math.PI * hz(m) * 4 * x) * Math.exp(-30 * x)) * Math.exp(-8 * x), g);
const pizz = (m, t, g = .2) => add(t, .18, x => Math.sin(2 * Math.PI * hz(m) * x) * Math.exp(-22 * x), g);
const pop = (t, g = .5, f = 1) => add(t, .16, x => Math.sin(2 * Math.PI * (380 * f + 700 * f * Math.exp(-28 * x)) * x) * Math.exp(-20 * x), g);
const kick = (t, g = .6) => add(t, .28, x => Math.sin(2 * Math.PI * (45 + 130 * Math.exp(-28 * x)) * x) * Math.exp(-11 * x), g);
const buzz = (t, f, d, g = .28) => add(t, d, (x, p) => Math.tanh(3 * Math.sin(2 * Math.PI * f * x)) * (p < .9 ? 1 : (1 - p) * 10), g);
const snore = (t, d, g = .3) => add(t, d, (x, p) => Math.sin(2 * Math.PI * (95 + 10 * Math.sin(2 * Math.PI * 1.3 * x)) * x) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 1.1 * x - 1.2)), g);
const hiss = (t, d, g = .35) => add(t, d, (x, p) => (Math.random() * 2 - 1) * Math.sin(Math.PI * Math.pow(p, .5)) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 30 * x)), g);
const boing = (t, g = .35) => add(t, .5, (x, p) => Math.sin(2 * Math.PI * (200 + 380 * Math.abs(Math.sin(2 * Math.PI * 3 * x))) * x) * Math.exp(-5 * x), g);
const swish = (t, d, g = .12) => add(t, d, (x, p) => (Math.random() * 2 - 1) * Math.sin(Math.PI * p), g);
// BGM: ちょこちょこしたピチカート 118bpm
const beat = 60 / 118, bass = [48, 43, 45, 41], mel = [72, 76, 74, 79, 72, 71, 69, 67];
for (let b = 0; b < 36; b++) { const t = b * beat; if (t >= 15) break;
  pizz(bass[Math.floor(b / 4) % 4] + (b % 2 ? 7 : 0), t, .22); if (b % 2 === 0) pizz(mel[(b / 2) % 8 | 0] + 12, t + beat * .5, .12); if (b % 4 === 0) kick(t, .22); }
// S0 hook: ブッブー!
buzz(0, 150, .32, .3); buzz(.42, 150, .5, .3); pop(0, .5);
// 場面転換 2.2 / 4.4 / 6.6 / 8.8 / 11.0
[2.2, 4.4, 6.6, 8.8, 11.0].forEach((t, i) => { swish(t - .1, .18, .14); pop(t, .5, 1 + .06 * i); });
snore(2.5, 1.9, .28);                                   // ① 寝たふり
hiss(4.7, .8, .4); kick(4.65, .7);                      // ② シャーッ
boing(6.9, .4); boing(7.7, .3);                         // ③ ぼよん
pop(9.6, .5, 1.3); pop(10.2, .45, 1.6);                 // ④ いないいない
[72, 76, 79, 84, 88, 91, 96].forEach((m, i) => mar(m, 11.0 + i * .1, .2)); // 全部かわいい
swish(12.4, .15, .15); [84, 88, 91].forEach((m, i) => mar(m, 12.5 + i * .09, .26)); mar(96, 12.85, .22); mar(100, 13.2, .2); // CTA
const out = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) { const f = i > N - SR * .4 ? (N - i) / (SR * .4) : 1; const a = i < SR * .02 ? i / (SR * .02) : 1;
  out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.tanh(L[i]) * 30000 * f * a)), i * 4); out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.tanh(R[i]) * 30000 * f * a)), i * 4 + 2); }
const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + out.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(out.length, 40);
fs.writeFileSync(process.argv[2], Buffer.concat([h, out]));
