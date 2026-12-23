/**
 * The official logo, read from branding/ when the site is built. For pictures, which cannot link to a file: share cards and app icons.
 * Pages use src/components/Logo.astro. Nobody redraws, recolours, or stretches it here: only the outer <svg> tag is replaced, to place it.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** `light` has black letters, for light grounds. `dark` has white letters, for dark grounds. */
const FILE = { light: 'museo-logo_light-background', dark: 'museo-logo_dark-background', icon: 'museo-logo_icon' };
export type Variant = keyof typeof FILE;
export const official = (variant: Variant): string => readFileSync(resolve('branding', `${FILE[variant]}.svg`), 'utf8');

export function logo(variant: Variant, x: number, y: number, height: number): { svg: string; width: number } {
  const file = official(variant);
  const tag = /<svg [^>]*viewBox="0 0 ([\d.]+) ([\d.]+)"[^>]*>/.exec(file);
  if (!tag) throw new Error(`branding/${FILE[variant]}.svg does not start the way this file expects`);
  const width = (height * Number(tag[1])) / Number(tag[2]);
  return { width, svg: `<svg x="${x}" y="${y}" width="${width}" height="${height}" viewBox="0 0 ${tag[1]} ${tag[2]}">${file.slice(tag.index + tag[0].length)}` };
}

/** A home-screen icon. Phones cut it to a shape of their own, so the leaf lies on white, inside the part that is never cut. */
export function tileIcon(size: number, share: number): string {
  const inner = size * share;
  const at = (size - inner) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="#ffffff"/>${logo('icon', at, at, inner).svg}</svg>`;
}
