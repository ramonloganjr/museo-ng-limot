/** The peso's route: a pen line through every office, and how far along it each one sits. */
export type Point = { x: number; y: number };
export const STAGE = { w: 360, h: 640 };
/** Radius of the travelling coin, in stage units. */
export const COIN = 62;
/** Budget, five hands, fields. */
const NODES: Point[] = [
  { x: 84, y: 82 }, { x: 268, y: 150 }, { x: 92, y: 240 }, { x: 268, y: 322 }, { x: 92, y: 400 }, { x: 262, y: 494 }, { x: 92, y: 590 },
];

const cubic = (a: Point, b: Point, c: Point, d: Point, t: number): Point => {
  const u = 1 - t;
  return {
    x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
    y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
  };
};

export function route(stops: number) {
  if (stops + 2 !== NODES.length) throw new Error(`The route drawing has ${NODES.length - 2} offices, but the record has ${stops}. Redraw src/art/route.ts.`);
  let d = `M${NODES[0]!.x} ${NODES[0]!.y}`;
  const lengths = [0];
  for (let i = 1; i < NODES.length; i++) {
    const a = NODES[i - 1]!;
    const e = NODES[i]!;
    const across = e.x - a.x;
    const b = { x: Math.round(a.x + across * 0.5), y: Math.round(a.y + (i % 2 ? -26 : 12)) };
    const c = { x: Math.round(e.x - across * 0.16), y: Math.round(a.y + (e.y - a.y) * 0.22) };
    d += `C${b.x} ${b.y} ${c.x} ${c.y} ${e.x} ${e.y}`;
    let length = 0;
    let last = a;
    for (let s = 1; s <= 200; s++) {
      const p = cubic(a, b, c, e, s / 200);
      length += Math.hypot(p.x - last.x, p.y - last.y);
      last = p;
    }
    lengths.push(lengths[i - 1]! + length);
  }
  const total = lengths.at(-1)!;
  return { d, nodes: NODES, at: lengths.map((l) => l / total) };
}
