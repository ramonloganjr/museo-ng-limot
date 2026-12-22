/**
 * npm run sample:sounds. Makes the three wordless sample recordings from scratch, always the same.
 * There is no voice in them on purpose: a made-up voice in a museum of testimony would be a fake witness.
 * Needs ffmpeg to pack the sound as MP3. The packed files are kept in the repository, so nobody else needs it.
 */
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const RATE = 22_050;
let seed = 7;
const rand = () => { seed = (seed * 1_103_515_245 + 12_345) & 0x7fffffff; return seed / 0x7fffffff; };
const noise = () => rand() * 2 - 1;
type Track = Float32Array;
const blank = (seconds: number): Track => new Float32Array(Math.round(seconds * RATE));
const at = (seconds: number) => Math.round(seconds * RATE);
/** Straight lines between [second, value] points. */
const curve = (points: [number, number][]) => (t: number) => {
  const i = points.findIndex(([x]) => x > t);
  if (i === 0) return points[0]![1];
  if (i < 0) return points.at(-1)![1];
  const [[a, from], [b, to]] = [points[i - 1]!, points[i]!];
  return from + ((to - from) * (t - a)) / (b - a);
};
/** Adds noise between two frequencies, as loud as `level` says at each moment. */
function hiss(track: Track, low: number, high: number, level: (t: number) => number) {
  const [k1, k2] = [1 - Math.exp((-2 * Math.PI * high) / RATE), 1 - Math.exp((-2 * Math.PI * low) / RATE)];
  let [a, b, c] = [0, 0, 0];
  for (let i = 0; i < track.length; i++) { const n = noise(); a += k1 * (n - a); b += k1 * (a - b); c += k2 * (b - c); track[i]! += (b - c) * level(i / RATE) * 3; }
}
/** One struck thing: a ring that dies away. `bend` lets the pitch rise, as a bubble's does. */
function ring(track: Track, when: number, hertz: number, decay: number, level: number, bend = 0) {
  let phase = 0;
  for (let i = 0, from = at(when); i < decay * 6 * RATE && from + i < track.length; i++) {
    const t = i / RATE;
    phase += (2 * Math.PI * hertz * (1 + bend * t)) / RATE;
    track[from + i]! += Math.sin(phase) * Math.exp(-t / decay) * Math.min(1, t * 900) * level;
  }
}
function rainOnTin(track: Track, perSecond: (t: number) => number, level: number) {
  for (let i = 0; i < track.length; i++) if (rand() < perSecond(i / RATE) / RATE) { const hit = (0.3 + rand() * 0.7) * level; for (const h of [1100, 2350, 3900]) ring(track, i / RATE, h * (0.8 + rand() * 0.45), 0.004 + rand() * 0.012, hit / (h / 1100)); }
}
const swell = (from: number, to: number, peak: number) => (t: number) => (t < from || t > to ? 0 : Math.sin((Math.PI * (t - from)) / (to - from)) ** 0.7 * peak);
const sum = (...parts: ((t: number) => number)[]) => (t: number) => parts.reduce((n, p) => n + p(t), 0);

const sounds: Record<string, () => Track> = {
  'ulan-sa-yero': () => {
    const s = blank(24);
    rainOnTin(s, curve([[0, 5], [6, 14], [7, 60], [12, 160], [13, 420], [24, 520]]), 0.34);
    hiss(s, 700, 6000, curve([[0, 0], [6, 0.02], [12, 0.14], [13.5, 0.5], [24, 0.55]]));
    hiss(s, 25, 130, (t) => (t < 17 ? 0 : Math.min(1, (t - 17) * 3) * Math.exp(-(t - 17) / 1.7) * (1.6 + Math.sin(t * 9) * 0.5) * 2.2));
    return s;
  },
  'tubig-sa-hagdan': () => {
    const s = blank(26);
    hiss(s, 120, 900, (t) => (0.1 + 0.42 * Math.max(0, Math.sin(t * 2.1)) ** 2) * curve([[0, 0.8], [12, 1.2], [20, 0.9], [26, 0.6]])(t));
    for (let t = 5; t < 12; t += 0.12 + rand() * 0.34) ring(s, t, 260 + rand() * 420, 0.03 + rand() * 0.03, 0.34, 6);
    for (let k = 0; k < 9; k++) { const t = 12.2 + k * 0.92 + rand() * 0.1; hiss(s, 300, 3200, swell(t, t + 0.42, 0.75)); ring(s, t + 0.1, 210, 0.05, 0.3, 4); }
    for (const t of [21.3, 21.95, 22.6]) { ring(s, t, 165, 0.055, 0.95); ring(s, t, 410, 0.02, 0.5); }
    return s;
  },
  kinabukasan: () => {
    const s = blank(25);
    const sweeps = [...Array.from({ length: 8 }, (_, i) => 0.3 + i * 1.08), ...Array.from({ length: 5 }, (_, i) => 14.8 + i * 1.12)];
    hiss(s, 1300, 5200, sum(...sweeps.map((t) => swell(t, t + 0.62, 0.6))));
    hiss(s, 250, 2600, (t) => (t < 9.4 || t > 13.6 ? 0 : Math.min(1, (t - 9.4) * 5) * Math.exp(-(t - 9.4) / 1.5) * 1.3));
    for (let t = 9.6; t < 12.6; t += 0.07 + rand() * 0.16) ring(s, t, 380 + rand() * 700, 0.02, 0.16, 7);
    for (const t of [20.8, 22, 23.3]) { ring(s, t, 980, 0.03, 0.5, 5); ring(s, t + 0.05, 1500, 0.02, 0.24, 4); }
    return s;
  },
};
for (const [id, make] of Object.entries(sounds)) {
  const s = make();
  const top = s.reduce((n, v) => Math.max(n, Math.abs(v)), 0);
  const pcm = Buffer.alloc(s.length * 2);
  // Fades keep the start and the end from clicking.
  s.forEach((v, i) => pcm.writeInt16LE(Math.round(Math.tanh((v / top) * 1.5) * 0.86 * Math.min(1, i / 900, (s.length - i) / 9000) * 32_767), i * 2));
  const file = join('content/voices', `${id}.mp3`);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', '-', '-codec:a', 'libmp3lame', '-b:a', '40k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_id3v1', '0', file], { input: pcm });
  if (r.status !== 0) throw new Error(`ffmpeg could not write ${file}: ${r.error?.message ?? r.stderr.toString()}`);
}
const { status } = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/voice.ts', ...Object.keys(sounds)], { stdio: 'inherit' });
process.exit(status ?? 1);
