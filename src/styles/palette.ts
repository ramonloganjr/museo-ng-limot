/**
 * The design tokens, for places that have no stylesheet: share cards, the app icon, and the manifest.
 * Read from the same file the pages use, so a picture can never keep an old colour.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve('src/styles/tokens.css'), 'utf8');
export type Theme = 'light' | 'dark' | 'deep';
export function token(name: string, theme: Theme = 'light'): string {
  const from = theme === 'deep' ? css.slice(css.indexOf('.on-deep {')) : css;
  // Either one value for both schemes, or a light and a dark one on the same line.
  const found = new RegExp(`--${name}: (?:(#[0-9a-f]{6})|var\\(--day, (#[0-9a-f]{6})\\) var\\(--night, (#[0-9a-f]{6})\\));`).exec(from);
  const value = found?.[1] ?? found?.[theme === 'dark' ? 3 : 2];
  if (!value) throw new Error(`tokens.css has no ${theme} colour --${name}`);
  return value;
}
