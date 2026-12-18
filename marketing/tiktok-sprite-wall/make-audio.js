const fs = require('fs');
const SR = 44100, DUR = 15, N = SR * DUR; const L = new Float32Array(N);
const add = (t, d, fn, g = 1) => { const s = Math.floor(t * SR), e = Math.min(N, Math.floor((t + d) * SR)); for (let i = s; i < e; i++) L[i] += fn((i - s) / SR, (i - s) / (e - s)) * g; };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
const pizz = (m, t, g = .2) => add(t, .18, x => Math.sin(2 * Math.PI * hz(m) * x) * Math.exp(-22 * x), g);
const mar = (m, t, g = .2) => add(t, .5, x => (Math.sin(2 * Math.PI * hz(m) * x) + .25 * Math.sin(2 * Math.PI * hz(m) * 4 * x) * Math.exp(-30 * x)) * Math.exp(-8 * x), g);
const kick = (t, g = .5) => add(t, .28, x => Math.sin(2 * Math.PI * (45 + 130 * Math.exp(-28 * x)) * x) * Math.exp(-11 * x), g);
const pop = (t, g = .4, f = 1) => add(t, .16, x => Math.sin(2 * Math.PI * (380 * f + 700 * f * Math.exp(-28 * x)) * x) * Math.exp(-20 * x), g);
const swish = (t, d, g = .15) => add(t, d, (x, p) => (Math.random() * 2 - 1) * Math.sin(Math.PI * p), g);
const beat = 60 / 128, bass = [48, 43, 45, 41], mel = [72, 76, 74, 79, 72, 71, 69, 67];
for (let b = 0; b < 40; b++) { const t = b * beat; if (t >= 12) break;
  pizz(bass[Math.floor(b / 4) % 4] + (b % 2 ? 7 : 0), t, .22); pizz(mel[b % 8] + 12, t + beat * .5, .13); if (b % 2 === 0) kick(t, .3); }
kick(0, .7); pop(0, .5);
for (let i = 0; i < 12; i++) pop(6 + i * .12, .25, 1 + i * .05);
swish(5.8, .25); swish(11.8, .25);
[12.5, 12.8, 13.1, 13.4, 13.7].forEach((t, i) => pop(t, .3, 1.8 + i * .08));
[84, 88, 91, 96].forEach((m, i) => mar(m, 14.1 + i * .1, .25));
const out = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) { const f = i > N - SR * .3 ? (N - i) / (SR * .3) : 1; const v = Math.max(-1, Math.min(1, Math.tanh(L[i] * 1.3) * f));
  const s = Math.round(v * 32767); out.writeInt16LE(s, i * 4); out.writeInt16LE(s, i * 4 + 2); }
const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + out.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(out.length, 40);
fs.writeFileSync(process.argv[2], Buffer.concat([h, out]));
