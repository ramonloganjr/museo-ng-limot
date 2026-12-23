import { token } from '../styles/palette.ts';

/** The site mark: a peso with only its last eleven centavos inked. The slice is the lobby's own number. */
const KEPT = 0.11;
const at = (r: number, turn: number) => { const a = (turn - 0.25) * Math.PI * 2; return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`; };
const slice = (r: number) => `M0 0V-${r}A${r} ${r} 0 0 1 ${at(r, KEPT)}Z`;

/** Drawn on a square from -12 to 12, like every other icon. */
export const mark = `<circle r="10" fill="none" stroke="currentColor" stroke-width="2"/><path d="${slice(10)}" fill="currentColor"/>`;

export function iconSvg(size = 64, bleed = false): string {
  const corner = bleed ? 0 : 56;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-128 -128 256 256"><rect x="-128" y="-128" width="256" height="256" rx="${corner}" fill="${token('accent')}"/><circle r="74" fill="#ffffff" fill-opacity=".16"/><circle r="74" fill="none" stroke="#ffffff" stroke-width="14"/><path d="${slice(74)}" fill="#ffffff"/></svg>`;
}
