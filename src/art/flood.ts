/**
 * A cut through the river, the wall, and the village, drawn from four numbers. The page prints it finished.
 * The script calls the same functions between two pages, so the moving picture can never disagree with the still one.
 * Placeholder drawing: see docs/art-briefs.md
 */
export type Scene = { wall: number; steel: 'none' | 'thin' | 'full'; broken: boolean; river: number; village: number };
export const FLOOD_BOX = [0, 0, 1440, 400] as const;
const GROUND = 300;
const METRE = 48;
/** Where the river sits on an ordinary day: inside its banks. */
export const CALM = -0.7;
export const level = (metres: number): number => (metres === 0 ? CALM : metres);
const y = (m: number) => Math.round((GROUND - m * METRE) * 10) / 10;

/** `river` is a level from `level()`, so it can pass smoothly from inside the banks to above them. */
export function water(river: number, village: number, wall: number, broken: boolean): string {
  const [r, v] = [y(river), y(village)];
  if (broken) return `M0 ${r}H650C720 ${r} 740 ${v} 900 ${v}H1440V400H0Z`;
  if (river > wall) return `M0 ${r}H700C742 ${r} 768 ${Math.min(v, r + 26)} 800 ${v}H1440V400H0Z`;
  return `M0 ${r}H690V400H0ZM750 ${v}H1440V400H750Z`;
}
export function wall(height: number): string {
  return height <= 0 ? 'M680 300H760V300H680Z' : `M680 300L690 ${y(height)}H750L760 300Z`;
}
/** The same wall in two pieces that still touch, and then the two pieces after it gives way. Equal points, so one can turn into the other. */
export function cracked(height: number): string {
  const top = y(height);
  return `M680 300L686 ${y(0.95)}L706 ${y(1.25)}L722 ${y(0.85)}L754 ${y(1.1)}L760 300ZM686 ${y(0.95)}L690 ${top}L750 ${top}L754 ${y(1.1)}L722 ${y(0.85)}L706 ${y(1.25)}Z`;
}
export function fallen(height: number): string {
  const long = height * METRE;
  return `M680 300L686 ${y(0.55)}L706 ${y(0.85)}L722 ${y(0.4)}L754 ${y(0.6)}L760 300ZM776 ${y(0.75)}L${776 + long * 0.62} ${y(1.2)}L${790 + long * 0.66} ${y(0.2)}L792 ${y(-0.05)}L786 ${y(0.25)}L770 ${y(0.45)}Z`;
}
export function steel(height: number, kind: Scene['steel']): string {
  if (kind === 'none' || height <= 0.2) return '';
  const top = y(height) + 7;
  const up = kind === 'full' ? [698, 709, 720, 731, 742] : [712];
  let d = up.map((x) => `M${x} 300V${top}`).join('');
  for (let m = 0.4; m < height - 0.2; m += kind === 'full' ? 0.42 : 1.3) d += `M${kind === 'full' ? 692 : 700} ${y(m)}H${kind === 'full' ? 748 : 726}`;
  return d;
}
/** The wall in the plan. It stays dashed on every page, so the missing part can always be seen. */
export const planned = (height: number): string => `M680 300L690 ${y(height)}H750L760 300`;

export const BANK = 'M-9 300H110L170 372H590L650 300H1449V409H-9Z';
const house = (x: number) => `M${x} 300V200H${x + 112}V300ZM${x - 14} 203L${x + 56} 152L${x + 126} 203ZM${x + 18} 300V246H${x + 46}V300M${x + 66} 236H${x + 94}V262H${x + 66}Z`;
export const HOUSES = [836, 1068, 1262].map(house).join('');
export const PALM = 'M984 300Q996 240 986 186M986 186Q962 168 946 188M986 186Q966 152 940 158M986 186Q984 150 1004 142M986 186Q1010 160 1030 174M986 186Q1012 178 1022 202';
export const gauge = (): { pole: string; marks: { m: number; y: number }[] } => ({ pole: `M486 372V${y(5)}${[0, 1, 2, 3, 4, 5].map((m) => `M476 ${y(m)}H496`).join('')}`, marks: [1, 2, 3, 4, 5].map((m) => ({ m, y: y(m) })) });
export const RAIN = Array.from({ length: 84 }, (_, i) => { const x = (i * 197) % 1500; const top = (i * 83) % 190; return `M${x} ${top}l-9 ${22 + ((i * 7) % 18)}`; }).join('');
