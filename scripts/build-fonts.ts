/**
 * Subsets the two typefaces. Run after changing scripts/glyphs.ts: npm run fonts
 * Archivo keeps its ₱ in a separate file, and Courier Prime has none, so ₱ ships as its own
 * tiny font and is mapped into both families in fonts.css.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';
import { GLYPHS, TYPEWRITER } from './glyphs.ts';

const read = (p: string) => readFileSync(`node_modules/${p}`);
const archivo = read('@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2');
const archivoExt = read('@fontsource-variable/archivo/files/archivo-latin-ext-standard-normal.woff2');
const courier = read('@fontsource/courier-prime/files/courier-prime-latin-400-normal.woff2');

type Axis = number | { min: number; max: number };
type Axes = { wght: Axis; wdth: Axis };
const range: Axes = { wght: { min: 400, max: 800 }, wdth: { min: 62, max: 100 } };
const make = (font: Buffer, text: string, targetFormat: 'woff2' | 'sfnt', variationAxes?: Axes) =>
  subsetFont(font, text, { targetFormat, noHinting: true, ...(variationAxes ? { variationAxes } : {}) });

for (const dir of ['src/assets/fonts', 'src/cards/fonts']) mkdirSync(dir, { recursive: true });
const jobs: [string, Promise<Uint8Array>][] = [
  ['src/assets/fonts/archivo.woff2', make(archivo, GLYPHS, 'woff2', range)],
  ['src/assets/fonts/peso.woff2', make(archivoExt, '₱', 'woff2', range)],
  ['src/assets/fonts/courier-prime.woff2', make(courier, TYPEWRITER, 'woff2')],
  // Fixed cuts for share cards, which are drawn outside the browser.
  ['src/cards/fonts/archivo-condensed.ttf', make(archivo, GLYPHS, 'sfnt', { wght: 800, wdth: 62 })],
  ['src/cards/fonts/archivo-text.ttf', make(archivo, GLYPHS, 'sfnt', { wght: 500, wdth: 100 })],
  ['src/cards/fonts/peso-condensed.ttf', make(archivoExt, '₱', 'sfnt', { wght: 800, wdth: 62 })],
  ['src/cards/fonts/peso-text.ttf', make(archivoExt, '₱', 'sfnt', { wght: 500, wdth: 100 })],
];
for (const [path, job] of jobs) {
  const bytes = await job;
  writeFileSync(path, bytes);
  console.log(path, `${(bytes.length / 1024).toFixed(1)} KB`);
}
