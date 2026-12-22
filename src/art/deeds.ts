/**
 * The work itself, one mark at a time, laid out from the record's own numbers.
 * `part` is what the person found or did, and the rest is what it stands among. Placeholder drawings: see docs/art-briefs.md
 */
import type { Deed } from '../data/schema.ts';

export const MARK = 20;
const seat = 'M6 3v8h8M14 11h-8M6 7h1.500';
export const MARKS: Record<Deed['drawing']['mark'], { part: string; rest: string }> = {
  // Without legs, and with them.
  chair: { part: `<path d="${seat}"/>`, rest: `<path d="${seat}M6 11v6M14 11v6"/>` },
  // Signed, and not signed.
  page: { part: '<path d="M4 2.500h12v15H4zM6.500 6h7M6.500 8.500h7M6.500 11h4"/><path d="M8.500 15q1-3 2 0t1.500-1l2.500.500" stroke-width="1.500"/>', rest: '<path d="M4 2.500h12v15H4zM6.500 6h7M6.500 8.500h7M6.500 11h4"/>' },
  box: { part: '<path d="M3 6.500h14v10H3zM3 6.500l2-3h10l2 3M10 3.500v7"/>', rest: '<path d="M3 6.500h14v10H3z"/>' },
  // With a name on it, and with none.
  card: { part: '<path d="M5 2h10v16H5zM7 5h6"/><path d="M7 9h6M7 12h6M7 15h6"/>', rest: '<path d="M5 2h10v16H5z"/><path d="M7 5h6M7 9h6M7 12h6M7 15h6" stroke-dasharray=".8 1.200" opacity=".7"/>' },
};
export type Run = { x: number; y: number; w: number; h: number };
/** At most three rectangles cover any run of marks: the end of one row, the full rows, and the start of the last. */
export function run(from: number, to: number, across: number): Run[] {
  const out: Run[] = [];
  let at = from;
  while (at < to) {
    const col = at % across;
    const row = Math.floor(at / across);
    const rows = col === 0 ? Math.floor((to - at) / across) : 0;
    const n = rows > 0 ? rows * across : Math.min(across - col, to - at);
    out.push({ x: col * MARK, y: row * MARK, w: (rows > 0 ? across : n) * MARK, h: Math.max(1, rows) * MARK });
    at += n;
  }
  return out;
}
export function layout(d: Deed['drawing'], across: number) {
  const [all, part] = [Math.round(d.whole / d.per), Math.round(d.part / d.per)];
  return { box: `0 0 ${across * MARK} ${Math.ceil(all / across) * MARK}`, part: run(0, part, across), rest: run(part, all, across) };
}
