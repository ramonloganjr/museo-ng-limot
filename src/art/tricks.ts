/**
 * One diagram per trick, drawn from what an outsider could see. Three numbered moments each.
 * `s1` to `s3` say which moment a part belongs to. `put`, `line`, and `grow` say how it arrives.
 * The same drawing is used on the pages and on the share card. Its words are the trick's `steps`.
 */
import { BOX_INK, BOX_PAPER } from './inks.ts';

const W = 360;
export const TRICK_BOX = [0, 0, W, 240] as const;
const PAPER = BOX_PAPER;
/** What to look at: the money that went the wrong way. The only colour in a drawing. */
const MARK = BOX_INK;

const n = (i: 1 | 2 | 3, x: number, y: number) => `<g class="s${i} put"><circle cx="${x}" cy="${y}" r="12" fill="currentColor" stroke="none"/><text x="${x}" y="${y + 5.5}" text-anchor="middle" font-size="15" font-weight="700" fill="${PAPER}" stroke="none">${i}</text></g>`;
const put = (i: 1 | 2 | 3, art: string) => `<g class="s${i} put">${art}</g>`;
const line = (i: 1 | 2 | 3, d: string, more = '') => `<path class="s${i} line" pathLength="1" d="${d}" ${more}/>`;
const sheet = (x: number, y: number, w: number, h: number) => `<path d="M${x} ${y}h${w - 12}l12 12v${h - 12}h-${w}z" fill="${PAPER}"/><path d="M${x + w - 12} ${y}v12h12"/>`;
const rows = (x: number, y: number, w: number, count: number, gap = 9) => Array.from({ length: count }, (_, i) => `M${x} ${y + i * gap}h${w * (i % 3 === 2 ? 0.6 : 1)}`).join('');
const person = (x: number, y: number, s = 1) => `M${x - 7 * s} ${y}a${7 * s} ${7 * s} 0 1 0 ${14 * s} 0a${7 * s} ${7 * s} 0 1 0 -${14 * s} 0M${x - 12 * s} ${y + 32 * s}v-${10 * s}q0-${12 * s} ${12 * s}-${12 * s}t${12 * s} ${12 * s}v${10 * s}`;
const grass = (x: number, y: number, w: number) => { let d = `M${x} ${y}h${w}`; for (let i = 6; i < w; i += 9) d += `M${x + i} ${y}q-1-6 ${(i % 4) - 2}-${8 + ((i * 7) % 9)}`; return d; };
const house = (x: number, y: number, w: number, h: number) => `M${x} ${y}v-${h}h${w}v${h}M${x - 5} ${y - h}l${w / 2 + 5}-${h * 0.42} ${w / 2 + 5} ${h * 0.42}M${x + w * 0.4} ${y}v-${h * 0.5}h${w * 0.2}v${h * 0.5}`;
const bill = (x: number, y: number) => `<rect x="${x}" y="${y}" width="42" height="22" fill="${PAPER}"/><circle cx="${x + 21}" cy="${y + 11}" r="6"/>`;
const DASH = 'stroke-dasharray="5 5"';

export const TRICK_ART: Record<string, string> = {
  // A finished paper, a payment, and a field with nothing on it.
  'ghost-project': [
    put(1, sheet(24, 38, 104, 142) + `<rect x="38" y="54" width="60" height="44"/><path d="${house(54, 92, 28, 16)}"/><path d="${rows(38, 114, 76, 4)}M40 166q8-16 13-4t12-4 14 3 16-4"/>`), n(1, 24, 38),
    put(2, bill(146, 88) + bill(153, 97) + bill(160, 106)), line(2, 'M148 146h52m-9-7l9 7-9 7'), n(2, 181, 70),
    put(3, `<path d="${house(252, 180, 66, 56)}" ${DASH}/>`), put(3, `<path d="${grass(224, 180, 122)}"/>`), n(3, 236, 84),
  ].join(''),
  // Three names, one address, no office.
  'pekeng-ngo': [
    put(1, [[20, 'M20 0l8 16H12z'], [134, 'M12 1h16v15H12z'], [248, 'M11 9a9 8 0 1 0 18 0a9 8 0 1 0-18 0']].map(([x, mark]) => `${sheet(x as number, 24, 92, 62)}<path transform="translate(${x} 34)" d="${mark}"/><path d="${rows((x as number) + 36, 48, 42, 3)}"/>`).join('')), n(1, 20, 24),
    line(2, 'M66 86q2 36 104 44'), line(2, 'M180 86v44'), line(2, 'M294 86q-2 36-104 44'), put(2, `<rect x="140" y="130" width="80" height="24" fill="${PAPER}"/><path d="M152 142h56"/>`), n(2, 128, 142),
    put(3, `<path d="M172 154v64M188 154v64"/><path d="${grass(50, 218, 260)}"/><path d="M76 218v-34M292 218v-34M76 188q40 8 88 2M196 190q50 6 96-2"/>`), n(3, 56, 190),
  ].join(''),
  // One sack, two prices. The gap is the loss, so it is the only colour in the drawing.
  overpricing: [
    `<path d="M20 206h320"/>`,
    put(1, `<path d="M52 206q-8-30 4-46h30q12 16 4 46z" fill="${PAPER}"/><path d="M58 160q13-14 26 0M56 172h30"/>`), `<rect class="s1 grow" x="108" y="146" width="44" height="60" fill="${PAPER}"/>`, n(1, 130, 128),
    put(2, `<path d="M204 206q-8-30 4-46h30q12 16 4 46z" fill="${PAPER}"/><path d="M210 160q13-14 26 0M208 172h30"/>`), `<rect class="s2 grow" x="260" y="36" width="44" height="170" fill="${PAPER}"/>`, n(2, 282, 20),
    line(3, 'M152 146h108'), `<g class="s3 put" stroke="${MARK}"><path d="M260 146h44v-110h-44zM260 60l24-24M260 84l44-44M260 108l44-44M260 132l44-44M268 146l36-36M292 146l12-12" fill="none"/><path d="M316 36h10v110h-10"/></g>`, n(3, 342, 91),
  ].join(''),
  // Three envelopes, one winner, one owner.
  'lutong-bidding': [
    put(1, [22, 132, 242].map((x) => `<rect x="${x}" y="32" width="96" height="60" fill="${PAPER}"/><path d="M${x} 32l48 34 48-34"/>`).join('')), n(1, 22, 32),
    put(2, '<path d="M180 78l5 9 10 1-7 7 2 10-10-5-10 5 2-10-7-7 10-1z" fill="currentColor"/><path d="M172 103l-5 15 13-6 13 6-5-15"/>'), n(2, 214, 104),
    line(3, 'M176 172Q80 160 70 92'), line(3, 'M180 168v-46'), line(3, 'M184 172Q280 160 290 92'), put(3, `<path d="${person(180, 184, 1.3)}" fill="${PAPER}"/>`), n(3, 146, 196),
  ].join(''),
  // A wide payment, a thin wall, and a part that turns back.
  kickback: [
    '<g transform="translate(0 28)">',
    put(1, `<path d="M18 92l34-22 34 22zM24 92v50M42 92v50M62 92v50M80 92v50M16 142h72" fill="${PAPER}"/><path d="M96 98h108v44H96z" fill="${PAPER}"/><path d="M128 120h36m-10-8l10 8-10 8"/>`), n(1, 150, 80),
    put(2, `<path d="M204 124h62v18h-62z" fill="${PAPER}"/><path d="M272 96h64v72h-64zM272 120h64M272 144h64M304 96v24M288 120v24M320 120v24M304 144v24" fill="${PAPER}"/>`), n(2, 304, 78),
    line(3, 'M204 104h26q14 0 14-16V44q0-16-16-16H52q-16 0-16 14v12m-8-9l8 9 8-9'), put(3, `<g stroke="${MARK}">${bill(146, 17)}</g>`), n(3, 216, 28), '</g>',
  ].join(''),
  // Eight lines on the payroll, three people at work, one hand collecting the rest.
  'ghost-employee': [
    put(1, sheet(20, 26, 96, 188) + `<path d="${Array.from({ length: 8 }, (_, i) => `M34 ${52 + i * 20}h40M84 ${52 + i * 20}h18`).join('')}"/>`), n(1, 20, 26),
    put(2, `<path d="${[158, 200, 242].map((x) => person(x, 50)).join('')}" fill="${PAPER}"/>`), n(2, 280, 62),
    put(3, `<path d="${[158, 196, 234, 272, 310].map((x) => person(x, 118)).join('')}" ${DASH}/>`), line(3, 'M158 154q0 20 62 34M196 154q0 18 30 30M234 154v28M272 154q0 18-30 30M310 154q0 20-62 34'), put(3, `<path d="${person(234, 192, 1.1)}" fill="${PAPER}"/>`), n(3, 146, 196),
  ].join(''),
  // Two walls cut open, then the same two from the street.
  'tinipid-na-materyales': [
    put(1, `<path d="M34 146V24h84v122z" fill="${PAPER}"/>`), line(1, 'M48 24v122M62 24v122M76 24v122M90 24v122M104 24v122M34 42h84M34 60h84M34 78h84M34 96h84M34 114h84M34 132h84'), n(1, 34, 24),
    put(2, `<path d="M236 146V24h40v122z" fill="${PAPER}"/>`), line(2, 'M256 24v122M236 84h40'), n(2, 236, 24),
    `<path d="M14 146h332"/>`,
    put(3, [22, 202].map((x) => `<path d="M${x} 220v-52h136v52zM${x} 185h136M${x} 203h136M${x + 45} 168v17M${x + 90} 168v17M${x + 22} 185v18M${x + 68} 185v18M${x + 112} 185v18M${x + 45} 203v17M${x + 90} 203v17" fill="${PAPER}"/>`).join('') + '<path d="M172 190h16M172 198h16"/>'), n(3, 180, 170),
  ].join(''),
};
