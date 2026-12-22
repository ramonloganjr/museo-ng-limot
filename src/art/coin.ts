/**
 * The paper peso. A disc of carbon-copied engraving, torn into pieces whose
 * angles are the amounts themselves. If the data changes, the drawing changes.
 * This is a labelled placeholder: see docs/art-briefs.md, piece 1.
 */
export const R = 100;

/** Small seeded generator, so every build draws the same tears. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => (Math.round(n * 10) / 10).toString();
const polar = (r: number, turn: number): [number, number] => {
  const a = (turn - 0.25) * Math.PI * 2;
  return [r * Math.cos(a), r * Math.sin(a)];
};

/** Points of one torn edge from the centre to beyond the rim. Shared by both neighbours. */
function tear(turn: number, seed: number): [number, number][] {
  const rand = seeded(seed);
  const points: [number, number][] = [[0, 0]];
  const steps = 13;
  for (let i = 1; i <= steps; i++) {
    const r = ((R + 4) * i) / steps;
    // Paper fibres wander more toward the edge, so the jitter grows with radius.
    const wander = (rand() - 0.5) * (2.5 + r * 0.055);
    const [x, y] = polar(r, turn);
    const a = (turn - 0.25) * Math.PI * 2 + Math.PI / 2;
    points.push([x + Math.cos(a) * wander, y + Math.sin(a) * wander]);
  }
  return points;
}

export type Wedge = { d: string; from: number; to: number; mid: number };

/** Torn wedges, clockwise from `start` (in turns). `shares` must sum to 1. */
export function wedges(shares: number[], start = 0, seed = 7): Wedge[] {
  const edges: number[] = [start];
  for (const s of shares) edges.push(edges[edges.length - 1]! + s);
  const tears = shares.map((_, i) => tear(edges[i]!, seed + i * 31));
  tears.push(tears[0]!);
  return shares.map((share, i) => {
    const out = tears[i]!;
    const back = [...tears[i + 1]!].reverse();
    const [ox, oy] = out[out.length - 1]!;
    const [bx, by] = back[0]!;
    const arc = `A${R + 4} ${R + 4} 0 ${share > 0.5 ? 1 : 0} 1 ${f(bx)} ${f(by)}`;
    const d =
      `M${out.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}` + arc + `L${back.slice(1).map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
    void ox; void oy;
    return { d, from: edges[i]!, to: edges[i + 1]!, mid: (edges[i]! + edges[i + 1]!) / 2 };
  });
}

/** The engraving, drawn once in a <symbol> or <defs> and reused by every piece. */
export function engraving(): string {
  const rosette = Array.from({ length: 24 }, (_, i) => `<ellipse rx="71" ry="27" transform="rotate(${f(i * 7.5)})"/>`).join('');
  return (
    `<g fill="none" stroke="currentColor">` +
    `<circle r="98" stroke-width="2.6"/>` +
    `<circle r="93.4" stroke-width="4.6" stroke-dasharray="1.15 1.3"/>` +
    `<circle r="89" stroke-width=".9"/>` +
    `<circle r="86.4" stroke-width=".35"/>` +
    `<circle r="80" stroke-width="7.4" stroke-dasharray=".42 1.02"/>` +
    `<circle r="74" stroke-width=".9"/>` +
    `<g stroke-width=".34">${rosette}</g>` +
    `<circle r="40" stroke-width=".5"/>` +
    `</g>` +
    `<g fill="currentColor">` +
    // The numeral 1, cut by hand from straight strokes.
    `<path d="M-15-22L4-36H13V25H23V34H-19V25H-6V-19L-15-13Z"/>` +
    `</g>` +
    `<g fill="none" stroke="currentColor" stroke-width="2.5">` +
    // P I S O, set along the lower rim band.
    `<path d="M-23 53V41H-18.500A3.300 3.300 0 0 1-18.500 47.600H-23M-9 41V53M6 42.400C3 39.900-1.500 41.500 0 44.900 1.400 47.700 6.300 46.600 6 50.300 5.600 53.700 1 53.700-1.200 51.400"/><ellipse cx="17.500" cy="47" rx="5" ry="5.900"/>` +
    `</g>`
  );
}
