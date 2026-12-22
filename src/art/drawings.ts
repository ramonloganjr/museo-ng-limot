/** Placeholder drawings, generated from data and a fixed seed. Briefs for the real ones: docs/art-briefs.md */
import { seeded } from './coin.ts';

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** A pencil rubbed back and forth. Used as a mask, it brings ink back the way a rubbing does. */
export function rubbing(x: number, y: number, w: number, h: number, rows: number, seed = 3): string {
  const rand = seeded(seed);
  let d = `M${f(x)} ${f(y + h * 0.04)}`;
  for (let i = 0; i <= rows; i++) {
    const right = i % 2 === 0;
    // Strokes slant and miss a little, so bare paper shows between them until the end.
    const at = y + (h * (i + (right ? 0.15 : 0.95))) / rows + (rand() - 0.5) * (h / rows) * 0.6;
    d += `L${f(right ? x + w + rand() * 8 : x - rand() * 8)} ${f(at)}`;
  }
  return d;
}

/** The registered address: grass, survey stakes, and the dashed outline of an office that is not there. */
export function vacantLot(): { ground: string; grass: string; stakes: string; missing: string } {
  const rand = seeded(29);
  let ground = 'M0 292';
  for (let x = 60; x <= 1200; x += 60) ground += `Q${x - 30} ${f(288 + rand() * 9)} ${x} ${f(290 + rand() * 5)}`;
  let grass = '';
  for (let i = 0; i < 230; i++) {
    const x = rand() * 1200;
    const base = 293 + rand() * 16;
    const tall = 8 + rand() * rand() * 46;
    grass += `M${f(x)} ${f(base)}q${f((rand() - 0.5) * 6)}-${f(tall * 0.6)} ${f((rand() - 0.5) * 14)}-${f(tall)}`;
  }
  const at = [310, 520, 730, 940];
  const stakes = at.map((x) => `M${x} 300l${f(rand() * 4 - 2)}-58`).join('') + `M${at[0]} 254Q415 268 520 253T730 255T940 252`;
  const missing = 'M352 288V84H898V288M352 84L625 26L898 84M566 288V196H684V288M412 128H520V182H412ZM730 128H838V182H730ZM500 60H750';
  return { ground, grass, stakes, missing };
}

/** A made-up signature that belongs to nobody. */
export const SCRIBBLE = 'M4 44C14 8 30 2 30 20C30 40 10 58 8 46C6 34 40 30 48 34C56 38 44 50 50 48C60 44 60 30 66 34C72 38 62 50 70 46C82 40 84 10 92 8C98 8 84 48 92 48C102 48 104 28 114 32C122 36 108 50 118 48C132 44 140 26 190 30C160 36 120 52 60 60C100 54 150 50 204 52';

/** One rice seedling, repeated by a pattern. */
export const SEEDLING = 'M5 9.5V4.6M5 6.6Q2 5.800 1.700 2.600M5 5.400Q7.800 4.600 8.300 1.200M5 4.600Q4.700 2.400 5.400.700';
