/** Text on a share card: the two cuts of the site's type, how wide a line is, and the largest size that fits a box. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const file = (name: string) => resolve('src/cards/fonts', `${name}.ttf`);
export const FONTS = ['inter-display', 'inter-text', 'peso-display', 'peso-text'].map(file);
export const options = { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Inter' } };

export type Cut = 'display' | 'text';
/** Tracking is a share of the size, and tighter the larger the letters are, as in tokens.css. */
const CUT: Record<Cut, { weight: number; track: (size: number) => number; leading: number }> = {
  display: { weight: 700, track: (size) => -0.028 * Math.min(1, Math.max(0.3, (size - 14) / 76)), leading: 1.08 },
  text: { weight: 500, track: () => -0.006, leading: 1.4 },
};
const escaped = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** Advance widths read straight from the font file, which is far quicker than asking the renderer. */
function advances(name: string): (ch: string) => number | undefined {
  const b = readFileSync(file(name));
  const at = (tag: string) => { for (let i = 0; i < b.readUInt16BE(4); i++) if (b.toString('latin1', 12 + i * 16, 16 + i * 16) === tag) return b.readUInt32BE(20 + i * 16); throw new Error(`${name} has no ${tag} table`); };
  const [cmap, hhea, hmtx, head] = [at('cmap'), at('hhea'), at('hmtx'), at('head')];
  const longs = b.readUInt16BE(hhea + 34);
  const em = b.readUInt16BE(head + 18);
  let sub = -1;
  for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) { const o = cmap + b.readUInt32BE(cmap + 8 + i * 8); if (b.readUInt16BE(o) === 4) sub = o; }
  if (sub < 0) throw new Error(`${name} has no usable character map`);
  const n = b.readUInt16BE(sub + 6);
  return (ch) => {
    const code = ch.codePointAt(0)!;
    for (let i = 0; i < n; i += 2) {
      if (code > b.readUInt16BE(sub + 14 + i)) continue;
      const first = b.readUInt16BE(sub + 16 + n + i);
      if (code < first) return undefined;
      const delta = b.readUInt16BE(sub + 16 + n * 2 + i);
      const slot = sub + 16 + n * 3 + i;
      const range = b.readUInt16BE(slot);
      const glyph = range === 0 ? (code + delta) & 0xffff : (b.readUInt16BE(slot + range + (code - first) * 2) + delta) & 0xffff;
      return glyph === 0 ? undefined : b.readUInt16BE(hmtx + Math.min(glyph, longs - 1) * 4) / em;
    }
    return undefined;
  };
}
const FACES: Record<Cut, ((ch: string) => number | undefined)[]> = { display: [advances('inter-display'), advances('peso-display')], text: [advances('inter-text'), advances('peso-text')] };

/** Width at a size. A character no card font can draw stops the build. */
export function width(text: string, cut: Cut, size: number): number {
  let sum = 0;
  for (const ch of text) {
    const w = FACES[cut][0]!(ch) ?? FACES[cut][1]!(ch);
    if (w === undefined) throw new Error(`Share cards cannot draw "${ch}" in "${text}"`);
    sum += w + CUT[cut].track(size);
  }
  return sum * size;
}

/** The largest size at which one line is no wider than `w`. */
export const across = (text: string, w: number, max: number): number => { let size = max; while (width(text, 'display', size) > w) size -= 1; return size; };

export type Set = { lines: string[]; size: number; leading: number; cut: Cut };
/** The largest size, in steps of 2, at which the text fits the box. */
export function fit(text: string, cut: Cut, box: { w: number; h: number; from: number; to: number }): Set {
  const { leading } = CUT[cut];
  for (let size = box.from; size >= box.to; size -= 2) {
    const lines: string[] = [];
    for (const word of text.split(' ')) {
      const longer = lines.length ? `${lines.at(-1)} ${word}` : word;
      if (lines.length && width(longer, cut, size) <= box.w) lines[lines.length - 1] = longer;
      else lines.push(word);
    }
    if (lines.length * size * leading <= box.h && lines.every((l) => width(l, cut, size) <= box.w)) return { lines, size, leading, cut };
  }
  throw new Error(`A share card cannot fit this text: "${text}"`);
}

/** One line. `y` is where the letters stand. */
export const line = (x: number, y: number, text: string, cut: Cut, size: number, fill: string, anchor: 'start' | 'middle' | 'end' = 'start'): string =>
  `<text x="${x}" y="${Math.round(y)}" font-family="Inter" font-weight="${CUT[cut].weight}" font-size="${size}" letter-spacing="${(size * CUT[cut].track(size)).toFixed(2)}" fill="${fill}"${anchor === 'start' ? '' : ` text-anchor="${anchor}"`}>${escaped(text)}</text>`;
/** Capital letters are this share of the size, so a block can be placed by the top of its letters. */
export const CAPS = 0.727;
/** `y` is the top of the first line's capitals. */
export const block = (x: number, y: number, set: Set, fill: string): string => set.lines.map((l, i) => line(x, y + set.size * (CAPS + i * set.leading), l, set.cut, set.size, fill)).join('');
/** Where the letters of the last line stand. */
export const foot = (y: number, set: Set): number => y + set.size * (CAPS + (set.lines.length - 1) * set.leading);
