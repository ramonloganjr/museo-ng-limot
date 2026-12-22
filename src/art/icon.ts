/** The site mark: a paper peso with only its last eleven centavos inked. Drawn from the same tears as the lobby coin. */
import { wedges } from './coin.ts';

export function iconSvg(size = 64, bleed = false): string {
  const [kept, lost] = wedges([0.11, 0.89], 0.06, 7);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-128 -128 256 256"><rect x="-128" y="-128" width="256" height="256" fill="#e6c987"/><g transform="scale(${bleed ? 0.8 : 1})"><path d="${lost!.d}" fill="#f7f8f5"/><circle r="103" fill="none" stroke="#17203d" stroke-width="7"/><path d="${kept!.d}" fill="#17203d"/><path d="${kept!.d}" fill="#17203d" transform="translate(9 -14)"/></g></svg>`;
}
