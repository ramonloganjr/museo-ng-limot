/**
 * Subsets Inter to the characters the site prints. Run after changing scripts/glyphs.ts: npm run fonts
 * One variable file carries every weight and both optical sizes: open shapes for text, tighter ones for headlines.
 * Inter keeps ₱ in another file, so ₱ ships as its own tiny font and is mapped into the same family in tokens.css.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';
import { GLYPHS } from './glyphs.ts';

const read = (p: string) => readFileSync(`node_modules/@fontsource-variable/inter/files/${p}`);
const latin = read('inter-latin-opsz-normal.woff2');
const latinExt = read('inter-latin-ext-opsz-normal.woff2');

type Axis = number | { min: number; max: number };
type Axes = { wght: Axis; opsz: Axis };
const range: Axes = { wght: { min: 400, max: 700 }, opsz: { min: 14, max: 32 } };
const make = (font: Buffer, text: string, targetFormat: 'woff2' | 'sfnt', variationAxes: Axes) =>
  subsetFont(font, text, { targetFormat, noHinting: true, variationAxes });

for (const dir of ['src/assets/fonts', 'src/cards/fonts']) mkdirSync(dir, { recursive: true });
const jobs: [string, Promise<Uint8Array>][] = [
  ['src/assets/fonts/inter.woff2', make(latin, GLYPHS, 'woff2', range)],
  ['src/assets/fonts/inter-peso.woff2', make(latinExt, '₱', 'woff2', range)],
  // Fixed cuts for share cards, which are drawn outside the browser.
  ['src/cards/fonts/inter-display.ttf', make(latin, GLYPHS, 'sfnt', { wght: 700, opsz: 32 })],
  ['src/cards/fonts/inter-text.ttf', make(latin, GLYPHS, 'sfnt', { wght: 500, opsz: 14 })],
  ['src/cards/fonts/peso-display.ttf', make(latinExt, '₱', 'sfnt', { wght: 700, opsz: 32 })],
  ['src/cards/fonts/peso-text.ttf', make(latinExt, '₱', 'sfnt', { wght: 500, opsz: 14 })],
];
for (const [path, job] of jobs) {
  const bytes = await job;
  writeFileSync(path, bytes);
  console.log(path, `${(bytes.length / 1024).toFixed(1)} KB`);
}
