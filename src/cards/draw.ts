/**
 * Share cards, 1200 by 630. Drawn from the records at build time, never edited by hand.
 * A card for sample records always carries the SAMPLE DATA band, because a card travels without its page.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join, resolve } from 'node:path';
import { Worker } from 'node:worker_threads';
import { Resvg } from '@resvg/resvg-js';
import { engraving, wedges } from '../art/coin.ts';
import { ACROSS, BUILDING, SQUARE } from '../art/buildings.ts';
import { BANK, fallen, HOUSES, PALM, planned, RAIN, water } from '../art/flood.ts';
import { waterline } from '../art/waterline.ts';
import { TRICK_ART } from '../art/tricks.ts';
import { lifetime, FIRST_YEAR } from '../data/lifetime.ts';
import { caseClock, chargeState } from '../data/legal.ts';
import { unbuilt } from '../data/wing.ts';
import type { Room } from '../data/schema.ts';
import { anySample, ask, caseById, content, deeds, exhibits, featured, floors, lessons, lifetimeCases, palusot, prices, published, rooms, story, today, tricks, voices, yearOf, years } from '../data/site.ts';
import { formatDate, formatNumber, howMany, peso, plural } from '../i18n/format.ts';
import { LANGS, plain, type Lang } from '../i18n/text.ts';
import { STATUS, ui } from '../i18n/ui.ts';

const W = 1200;
const H = 630;
const INK = '#17203d';
const PAPER = '#f7f8f5';
const FOLDER = '#e6c987';
const BLUE = '#2b4ba0';
const RED = '#9e1b1b';
const FAMILY = 'Archivo SemiBold';
const FONTS = ['archivo-condensed', 'archivo-text', 'peso-condensed', 'peso-text'].map((f) => resolve('src/cards/fonts', `${f}.ttf`));
const options = { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: FAMILY } };

type Cut = 'narrow' | 'text';
const attrs = (cut: Cut) => (cut === 'narrow' ? `font-family="${FAMILY}" font-weight="800" font-stretch="extra-condensed" word-spacing="6"` : `font-family="${FAMILY}" font-weight="500" font-stretch="normal"`);
const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

/** Advance widths read straight from the font file, which is far quicker than asking the renderer. */
function advances(name: string): (ch: string) => number | undefined {
  const b = readFileSync(resolve('src/cards/fonts', `${name}.ttf`));
  const at = (tag: string) => { for (let i = 0; i < b.readUInt16BE(4); i++) if (b.toString('latin1', 12 + i * 16, 16 + i * 16) === tag) return b.readUInt32BE(20 + i * 16); throw new Error(`${name} has no ${tag} table`); };
  const [cmap, hhea, hmtx, head] = [at('cmap'), at('hhea'), at('hmtx'), at('head')];
  const longs = b.readUInt16BE(hhea + 34);
  const em = b.readUInt16BE(head + 18);
  let sub = -1;
  for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) { const o = cmap + b.readUInt32BE(cmap + 8 + i * 8); if (b.readUInt16BE(o) === 4) sub = o; }
  if (sub < 0) throw new Error(`${name} has no usable character map`);
  const n = b.readUInt16BE(sub + 6);
  return (ch) => {
    const code = ch.codePointAt(0)!;
    for (let i = 0; i < n; i += 2) {
      if (code > b.readUInt16BE(sub + 14 + i)) continue;
      const first = b.readUInt16BE(sub + 16 + n + i);
      if (code < first) return undefined;
      const delta = b.readUInt16BE(sub + 16 + n * 2 + i);
      const slot = sub + 16 + n * 3 + i;
      const range = b.readUInt16BE(slot);
      const glyph = range === 0 ? (code + delta) & 0xffff : (b.readUInt16BE(slot + range + (code - first) * 2) + delta) & 0xffff;
      return glyph === 0 ? undefined : (b.readUInt16BE(hmtx + Math.min(glyph, longs - 1) * 4) * 100) / em;
    }
    return undefined;
  };
}
const FACES: Record<Cut, ((ch: string) => number | undefined)[]> = { narrow: [advances('archivo-condensed'), advances('peso-condensed')], text: [advances('archivo-text'), advances('peso-text')] };
/** Width at 100px. A character no card font can draw stops the build. */
function width(text: string, cut: Cut): number {
  let sum = 0;
  for (const ch of text) {
    const w = FACES[cut][0]!(ch) ?? FACES[cut][1]!(ch);
    if (w === undefined) throw new Error(`Share cards cannot draw "${ch}" in "${text}"`);
    sum += w;
  }
  return sum;
}
function wrap(text: string, cut: Cut, size: number, max: number): string[] {
  const space = cut === 'narrow' ? 26 : 26;
  const lines: string[] = [];
  let line: string[] = [];
  let used = 0;
  for (const word of text.split(' ')) {
    const w = width(word, cut);
    if (line.length && ((used + space + w) * size) / 100 > max) { lines.push(line.join(' ')); line = []; used = 0; }
    used += (line.length ? space : 0) + w;
    line.push(word);
  }
  if (line.length) lines.push(line.join(' '));
  return lines;
}
/** The largest size at which the text fits the box. */
function fit(text: string, cut: Cut, max: number, height: number, from: number, to: number, leading = cut === 'narrow' ? 1 : 1.35) {
  for (let size = from; size >= to; size -= 2) {
    const lines = wrap(text, cut, size, max);
    if (lines.length * size * leading <= height && lines.every((l) => (l.split(' ').reduce((n, w) => n + width(w, cut) + 26, -26) * size) / 100 <= max)) return { lines, size, leading };
  }
  throw new Error(`A share card cannot fit this text: "${text}"`);
}
const block = (x: number, y: number, f: ReturnType<typeof fit>, cut: Cut, fill = INK) =>
  f.lines.map((l, i) => `<text x="${x}" y="${Math.round(y + f.size * 0.76 + i * f.size * f.leading)}" font-size="${f.size}" fill="${fill}" ${attrs(cut)}>${esc(l)}</text>`).join('');
const bottom = (y: number, f: ReturnType<typeof fit>) => y + f.lines.length * f.size * f.leading;

const PAD = 64;
const TOP = 74;
function frame(lang: Lang, sample: boolean, body: string, background = PAPER, ink = INK): string {
  const t = ui(lang);
  const band = sample ? `<rect width="${W}" height="54" fill="${INK}"/><text x="${PAD}" y="37" font-size="29" fill="${PAPER}" ${attrs('text')}><tspan font-weight="800">${t('sampleShort')}.</tspan> ${esc(t('sampleLong'))}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${background}"/>${body}${band}<text x="${PAD}" y="${H - 34}" font-size="38" fill="${ink}" ${attrs('narrow')}>Museo ng Limot</text></svg>`;
}

function coin(x: number, y: number, r: number, share: number, start: number): string {
  const [w] = wedges([share, 1 - share], start, 217);
  return `<g transform="translate(${x} ${y}) scale(${r / 100})" color="${BLUE}"><g opacity=".24">${engraving()}</g><clipPath id="w"><path d="${w!.d}"/></clipPath><g clip-path="url(#w)">${engraving()}</g></g>`;
}
const arrived = (room: Room) => {
  const file = caseById(room.caseId);
  const pesos = (id: string) => { const v = file.amounts.find((a) => a.id === id)!.value; return v.kind === 'exact' ? v.pesos : NaN; };
  return pesos(room.journey.arrived.amountId) / pesos(room.journey.totalAmountId);
};

const draw: Record<string, (lang: Lang) => string> = {
  lobby: (lang) => {
    if (!featured) return frame(lang, anySample, block(PAD, TOP + 26, fit(ui(lang)('siteLine'), 'narrow', 1072, 400, 140, 60), 'narrow'));
    const head = fit(plain(content.lobby.fact[lang]), 'narrow', 600, 400, 116, 60);
    return frame(lang, content.lobby.isSample, coin(960, 360, 300, arrived(featured.room), 0.6) + block(PAD, TOP + 26, head, 'narrow'));
  },
  'pork-barrel': (lang) => {
    const room = rooms.find((r) => r.id === 'pork-barrel')!;
    const head = fit(plain(room.title[lang]), 'narrow', 1072, 250, 210, 90);
    const share = arrived(room);
    const y = 372;
    const strip = `<rect x="0" y="${y}" width="${W}" height="96" fill="none" stroke="${INK}" stroke-width="2"/><rect x="0" y="${y}" width="${Math.round(W * share)}" height="96" fill="${FOLDER}" stroke="${INK}" stroke-width="2"/>`;
    const pieces = lang === 'fil' ? `₱${share.toFixed(2)} ang dumating sa bukid` : `₱${share.toFixed(2)} reached the farm`;
    return frame(lang, room.isSample, block(PAD, TOP + 14, head, 'narrow') + strip + block(Math.round(W * share) + 28, y + 18, fit(pieces, 'narrow', 960, 70, 62, 40), 'narrow'));
  },
  panahon: (lang) => yearCard(lang, null),
  orasan: (lang) => {
    const clocks = published.map((f) => ({ f, c: caseClock(f.charges, f.outcomes, today) })).filter((x) => x.c).sort((a, b) => Number(b.c!.running) - Number(a.c!.running) || b.c!.days - a.c!.days);
    const { f, c } = clocks[0]!;
    const fil = lang === 'fil';
    const n = formatNumber(c!.days);
    const size = Math.min(372, (1072 / width(n, 'narrow')) * 100);
    const what = c!.running ? (fil ? 'araw na, wala pa ring pinal na desisyon.' : 'days, and still no final decision.') : fil ? 'araw bago natapos ang kaso.' : 'days before the case ended.';
    // The count is dated, because a card can be shared long after it was drawn.
    const when = `${plain(f.case.title[lang])}. ${fil ? 'Bilang noong' : 'Counted on'} ${formatDate(today, lang)}.`;
    return frame(lang, f.case.isSample, `<text x="${PAD - 8}" y="${Math.round(TOP + 16 + size * 0.72)}" font-size="${Math.round(size)}" fill="${INK}" ${attrs('narrow')}>${n}</text>` + block(PAD, 428, fit(what, 'narrow', 1072, 60, 58, 40), 'narrow') + block(PAD, 496, fit(when, 'text', 1072, 44, 30, 22), 'text'));
  },
  paraan: (lang) => {
    const used = content.tricks.map((x) => ({ name: plain(x.name[lang]), n: published.filter((f) => f.case.tricks.includes(x.id)).length })).filter((x) => x.n).sort((a, b) => b.n - a.n).slice(0, 4);
    const most = used[0]!.n;
    let y = TOP + 18;
    let body = '';
    for (const u of used) { const f = fit(u.name, 'narrow', 1072, 190, Math.round(60 + 110 * (u.n / most)), 40); body += block(PAD, y, f, 'narrow'); y += f.size * f.lines.length * 0.98 + 8; if (y > 500) break; }
    return frame(lang, anySample, body, FOLDER);
  },
  silid: (lang) => {
    // A card is read at a glance, so it shows the first folders in the drawer and leaves the rest inside.
    const step = 72;
    const tabs = exhibits.slice(0, 6).map((x, i) => {
      const text = plain(x.name[lang]);
      const size = Math.round(step * 0.66);
      const w = (width(text, 'narrow') * size) / 100 + 60;
      const left = PAD + (i % 3) * 230;
      const y = TOP + 26 + i * step;
      return `<path d="M0 ${y + step}H${left}V${y + 14}q0-12 12-12H${left + w - 12}q12 0 12 12V${y + step}H${W}V${H}H0Z" fill="${FOLDER}" stroke="${INK}" stroke-width="3"/><text x="${left + 26}" y="${Math.round(y + step * 0.76)}" font-size="${size}" fill="${INK}" ${attrs('narrow')}>${esc(text)}</text>`;
    }).join('');
    return frame(lang, anySample, tabs);
  },
  nasaan: (lang) => {
    const fil = lang === 'fil';
    const states = published.flatMap((f) => f.charges.map((c) => chargeState(c, f.outcomes)));
    const done = states.filter((s) => s.final).length;
    const text = fil ? `${done} sa ${states.length} charge ang may pinal na resulta.` : `${done} of ${states.length} charges ${plural(done, 'has', 'have')} a final result.`;
    const head = fit(fil ? 'Nasaan na sila?' : 'Where are they now?', 'narrow', 1072, 230, 210, 90);
    return frame(lang, anySample, block(PAD, TOP + 26, head, 'narrow') + `<rect x="${PAD}" y="336" width="1072" height="8" fill="${INK}"/>` + block(PAD, 372, fit(text, 'narrow', 1072, 160, 80, 44), 'narrow'));
  },
  magkano: (lang) => {
    const fil = lang === 'fil';
    const { p } = prices[0]!;
    // The card asks and never tells, so the guess is still worth making.
    const head = fit(fil ? 'Magkano dapat?' : 'How much should it cost?', 'narrow', 1072, 200, 190, 90);
    const y = Math.round(bottom(TOP + 26, head) + 14);
    const ticks = Array.from({ length: 11 }, (_, i) => `M${PAD + i * 107.2} 520v-26`).join('');
    return frame(lang, p.isSample, block(PAD, TOP + 26, head, 'narrow') + block(PAD, y, fit(`${plain(p.item[lang])}, ${formatDate(p.date, lang)}`, 'narrow', 1072, 90, 72, 40), 'narrow') + `<path d="M${PAD} 520h1072${ticks}" stroke="${INK}" stroke-width="4" fill="none"/><text x="${PAD}" y="484" font-size="30" fill="${INK}" ${attrs('text')}>${peso(0)}</text><text x="${W - PAD}" y="484" text-anchor="end" font-size="30" fill="${INK}" ${attrs('text')}>${peso(p.scaleMax)}</text>`, FOLDER);
  },
  'ikaw-ang-engineer': (lang) => {
    const worst = [...story!.pages].sort((a, b) => b.scene.village - a.scene.village)[0]!.scene;
    const line = `fill="${PAPER}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
    const none = `fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"`;
    const art = `<svg y="250" width="${W}" height="${H - 250}" viewBox="180 0 1160 367" preserveAspectRatio="xMidYMax slice"><path d="${RAIN}" ${none} opacity=".35"/><path d="${HOUSES}" ${line}/><path d="${PALM}" ${none}/><path d="${water(worst.river, worst.village, worst.wall, worst.broken)}" fill="${BLUE}" fill-opacity=".86"/><path d="${BANK}" fill="${FOLDER}" stroke="${INK}" stroke-width="3"/><path d="${fallen(worst.wall)}" ${line}/><path d="${planned(story!.planMetres)}" ${none} stroke-dasharray="9 8"/></svg>`;
    return frame(lang, anySample, art + block(PAD, TOP + 22, fit(plain(story!.title[lang]), 'narrow', 1072, 130, 128, 70), 'narrow') + block(PAD, TOP + 150, fit(plain(exhibits.find((x) => x.id === 'engineer')!.does[lang]), 'narrow', 1072, 60, 52, 34), 'narrow'), PAPER, PAPER);
  },
  'hindi-naitayo': (lang) => {
    const fil = lang === 'fil';
    const u = content.unitCosts.items[0]!;
    const all = floors.map(({ f, amount }) => ({ f, n: unbuilt(amount, u, content.cpi).count })).sort((a, b) => b.n - a.n);
    const { f, n } = all[0]!;
    const what = plain((n === 1 ? u.one : u.many)[lang]);
    const lead = fit(fil ? `${formatNumber(n)} ${what} ang hindi naitayo` : `${formatNumber(n)} ${what} never built`, 'narrow', 1072, 210, 150, 70);
    const cell = 67;
    const top = Math.round(bottom(TOP + 26, lead) + 70);
    const drawn = Array.from({ length: Math.min(n, ACROSS * Math.floor((H - 78 - top) / cell)) }, (_, i) => `<g transform="translate(${PAD + (i % ACROSS) * cell} ${top + Math.floor(i / ACROSS) * cell}) scale(${cell / SQUARE})">${BUILDING[u.id] ?? BUILDING['silid-aralan']}</g>`).join('');
    const about = fit(`${plain(f.case.title[lang])}. ${fil ? 'Tantiya ito.' : 'This is an estimate.'}`, 'text', 1072, 44, 32, 22);
    return frame(lang, anySample, block(PAD, TOP + 26, lead, 'narrow', PAPER) + block(PAD, Math.round(bottom(TOP + 26, lead) + 14), about, 'text', PAPER) + `<g fill="none" stroke="${PAPER}" stroke-width="1">${drawn}</g>`, INK, PAPER);
  },
  'boses-ng-baha': (lang) => {
    const fil = lang === 'fil';
    const f = fit(fil ? 'Boses ng Baha' : 'Voices of the Flood', 'narrow', 1072, 210, 230, 90);
    const depth = [BLUE, '#213b80', '#1a2b5c'];
    const water = voices.slice(0, 3).map((v, i) => `<g transform="translate(0 ${170 + i * 110}) scale(.75 .8)"><path d="${waterline(v.levels)}" fill="${depth[i]}" fill-opacity=".87"/><rect y="199" width="1600" height="900" fill="${depth[i]}"/></g>`).join('');
    const none = voices.every((v) => v.consent === null);
    return frame(lang, voices.some((v) => v.isSample), block(PAD, TOP + 14, f, 'narrow') + water + block(PAD, 470, fit(none ? (fil ? 'Tunog lang muna. Wala pang boses.' : 'Only sounds for now. No voices yet.') : fil ? 'Makinig, o basahin.' : 'Listen, or read.', 'narrow', 1072, 60, 56, 36), 'narrow', PAPER), PAPER, PAPER);
  },
  'bulwagan-ng-tapang': (lang) => {
    let y = TOP + 10;
    let body = '';
    for (const { d } of deeds.slice(0, 4)) { const size = 118; body += `<text x="${PAD - 4}" y="${Math.round(y + size * 0.78)}" font-size="${size}" fill="${INK}" ${attrs('narrow')}>${d.verb[lang]}</text>`; y += size * 0.95; }
    const people = fit(lang === 'fil' ? `${deeds.length} tao na hindi pumikit.` : `${howMany(deeds.length, 'person', 'people')} who did not look away.`, 'narrow', 440, 300, 84, 50);
    return frame(lang, anySample, body + `<rect x="650" y="${TOP + 22}" width="8" height="420" fill="${INK}"/>` + block(700, TOP + 22, people, 'narrow'));
  },
  // The schedule on the classroom door.
  klase: (lang) => {
    const rows = lessons.slice(0, 3);
    const h = Math.floor(450 / rows.length);
    const body = rows.map((l, i) => {
      const y = TOP + 16 + i * h;
      const f = fit(plain(l.title[lang]), 'narrow', 820, h - 24, 92, 40);
      return `<rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="${i ? 3 : 10}" fill="${INK}"/><text x="${PAD}" y="${y + 104}" font-size="112" fill="${INK}" ${attrs('narrow')}>${l.minutes}</text><text x="${PAD + 116}" y="${y + 104}" font-size="28" fill="${INK}" ${attrs('text')}>min</text>` + block(310, y + Math.round((h - f.lines.length * f.size) / 2) + 6, f, 'narrow');
    }).join('');
    return frame(lang, anySample, body + `<rect x="270" y="${TOP + 16}" width="3" height="${h * rows.length}" fill="${INK}"/>`);
  },
  'palusot-bingo': (lang) => {
    const says = palusot!.items.slice(0, 8).map((x) => plain(x.says[lang]));
    const [cw, ch, top] = [300, 160, 234];
    const cells = says.map((s, i) => {
      const [x, y] = [(i % 4) * cw, top + Math.floor(i / 4) * ch];
      const hole = i === 1 || i === 6;
      return `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" fill="none" stroke="${INK}" stroke-width="3"/>` + block(x + 22, y + 18, fit(s, 'narrow', cw - 44, 84, 38, 26), 'narrow') + `<circle cx="${x + cw - 46}" cy="${y + ch - 42}" r="28" fill="${hole ? FOLDER : 'none'}" stroke="${INK}" stroke-width="3"${hole ? '' : ' stroke-dasharray="7 6"'}/>`;
    }).join('');
    return frame(lang, false, cells + `<rect y="${top + ch * 2}" width="${W}" height="${H}" fill="${INK}"/>` + block(PAD, 40, fit('Palusot Bingo', 'narrow', 1072, 180, 190, 90), 'narrow'), PAPER, PAPER);
  },
  tanong: (lang) => {
    const fil = lang === 'fil';
    const ring = [[0, 1], [20, 6], [40, 12]].flatMap(([r, n]) => Array.from({ length: n! }, (_, i) => `<circle cx="${1000 + r! * 1.5 * Math.cos((i * 2 * Math.PI) / n!)}" cy="${196 + r! * 1.5 * Math.sin((i * 2 * Math.PI) / n!)}" r="8" fill="${INK}"/>`)).join('');
    const wall = `<rect y="${TOP - 20}" width="${W}" height="${H}" fill="${INK}"/><rect x="40" y="${TOP + 18}" width="1120" height="330" fill="${PAPER}"/><ellipse cx="600" cy="${TOP + 348}" rx="400" ry="96" fill="${INK}"/><rect y="${TOP + 348}" width="${W}" height="10" fill="#b8984f"/><rect y="${TOP + 358}" width="${W}" height="${H}" fill="${FOLDER}"/>`;
    const slip = `<rect x="190" y="${TOP + 306}" width="820" height="120" fill="#fff" stroke="${INK}" stroke-width="3"/>` + block(220, TOP + 330, fit(fil ? 'Magtanong. Rekord lang ang isasagot sa iyo.' : 'Ask. Only the record answers.', 'text', 760, 80, 36, 26), 'text');
    return frame(lang, anySample, wall + ring + block(76, TOP + 40, fit(fil ? 'Tanong sa Museo' : 'Ask the Museum', 'narrow', 800, 240, 230, 100), 'narrow') + slip, FOLDER);
  },
  metodo: (lang) => {
    const fil = lang === 'fil';
    const title = fit(fil ? 'Suriin mo rin kami' : 'Check our work too', 'narrow', 1072, 300, 200, 90);
    return frame(lang, false, `<text x="${PAD}" y="70" font-size="30" fill="${INK}" ${attrs('text')}>MEMORANDUM</text><rect x="${PAD}" y="92" width="1072" height="5" fill="${INK}"/>` + block(PAD, 122, title, 'narrow') + block(PAD, 122 + title.lines.length * title.size + 26, fit(fil ? 'Paano pinipili ang kaso, kinukuwenta ang halaga, at itinatama ang mali.' : 'How cases are chosen, amounts are calculated, and mistakes are corrected.', 'text', 900, 100, 34, 24), 'text'));
  },
};

function yearCard(lang: Lang, year: number | null): string {
  const fil = lang === 'fil';
  const digits = year === null ? ['', '', '', ''] : String(year).split('');
  const boxes = digits.map((d, i) => `<rect x="${PAD + i * 118}" y="${TOP + 26}" width="118" height="150" fill="#fff" stroke="${INK}" stroke-width="3"/><text x="${PAD + i * 118 + 59}" y="${TOP + 141}" text-anchor="middle" font-size="124" fill="${BLUE}" ${attrs('narrow')}>${d}</text>`).join('');
  if (year === null) return frame(lang, anySample, boxes + block(PAD, 288, fit(fil ? 'Ilang taon ka noon?' : 'How old were you then?', 'narrow', 1072, 210, 190, 90), 'narrow'), FOLDER);
  const l = lifetime(year, lifetimeCases(lang));
  const lead = l.charges === 0 ? (fil ? `Wala pang kaso sa museo mula noong ${year}.` : `The museum has no case yet from ${year} onward.`) : fil ? `${l.finalConvictions} sa ${l.charges} charge ang nauwi sa pinal na hatol na may-sala.` : `${l.finalConvictions} of ${l.charges} charges ended in a final conviction.`;
  const f = fit(lead, 'narrow', 1072, 200, 104, 56);
  const note = fil ? `Mula noong ${year}. ${l.cases.length} sa ${published.length} piling kaso sa museo.` : `Since ${year}. ${l.cases.length} of ${published.length} selected cases in the museum.`;
  return frame(lang, anySample, boxes + block(PAD, 280, f, 'narrow') + block(PAD, bottom(280, f) + 14, fit(note, 'text', 1072, 44, 30, 22), 'text'), FOLDER);
}

function wrappedCard(lang: Lang, year: number): string {
  const w = years.find((y) => y.year === year)!;
  const fil = lang === 'fil';
  const holes = Array.from({ length: 5 }, (_, i) => `<circle cx="${200 + i * 200}" cy="${TOP + 16}" r="9" fill="${FOLDER}"/>`).join('');
  const n = formatNumber(w.rulings);
  const size = 430;
  const x = PAD + (width(n, 'narrow') * size) / 100 + 46;
  const head = fit(fil ? `desisyon ng hukuman noong ${year}` : `court ruling${w.rulings === 1 ? '' : 's'} in ${year}`, 'narrow', W - x - PAD, 210, 104, 56);
  const rest = fil ? `${w.charges} charge ang wala pang pinal na resulta noon.` : `${w.charges} charge${w.charges === 1 ? '' : 's'} had no final result then.`;
  const when = `${published.length} ${fil ? 'piling kaso sa museo.' : 'selected cases in the museum.'} ${fil ? 'Hanggang' : 'Counted up to'} ${formatDate(w.asOf, lang)}.`;
  const y = bottom(TOP + 74, head) + 20;
  return frame(lang, anySample, `<rect x="24" y="${TOP}" width="${W - 48}" height="470" fill="${PAPER}" stroke="${INK}" stroke-width="3"/><rect x="24" y="${TOP}" width="${W - 48}" height="32" fill="${INK}"/>${holes}<text x="${PAD - 6}" y="${TOP + 62 + Math.round(size * 0.76)}" font-size="${size}" fill="${INK}" ${attrs('narrow')}>${n}</text>` + block(x, TOP + 74, head, 'narrow') + block(x, y, fit(rest, 'narrow', W - x - PAD, 110, 50, 32), 'narrow') + block(PAD, 492, fit(when, 'text', 1072, 40, 28, 20), 'text'), FOLDER);
}

function trickCard(lang: Lang, id: string): string {
  const x = tricks.find((t) => t.id === id)!;
  const head = fit(plain(x.name[lang]), 'narrow', 440, 250, 120, 54);
  const what = fit(plain(x.plain[lang]), 'text', 430, 200, 32, 22);
  const art = `<g transform="translate(540 112) scale(1.68)" color="${INK}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${attrs('narrow').replace('word-spacing="6"', '')}>${TRICK_ART[id]}</g>`;
  return frame(lang, anySample, block(PAD, TOP + 30, head, 'narrow') + block(PAD, bottom(TOP + 30, head) + 24, what, 'text') + art, FOLDER);
}

function caseCard(lang: Lang, slug: string): string {
  const f = published.find((x) => x.case.slug === slug)!;
  const head = fit(plain(f.case.title[lang]), 'narrow', 1072, 240, 150, 70);
  // Every kind of result is listed at one size and in one color.
  const states = f.charges.map((c) => chargeState(c, f.outcomes));
  const lines = (Object.keys(STATUS) as (keyof typeof STATUS)[]).map((s) => ({ s, n: states.filter((x) => x.status === s).length, open: states.filter((x) => x.status === s && x.current && !x.final).length })).filter((x) => x.n);
  const fil = lang === 'fil';
  let y = Math.max(330, TOP + 26 + head.lines.length * head.size + 26);
  let body = '';
  const step = Math.min(58, (540 - y) / lines.length);
  for (const x of lines) {
    const not = x.open ? (fil ? ` (${x.open} hindi pa pinal)` : ` (${x.open} not final)`) : '';
    const filed = states.filter((v) => v.status !== 'accused').length;
    const lead = x.s === 'accused' ? (fil ? `${x.n} reklamo` : `${x.n} complaint${x.n === 1 ? '' : 's'}`) : fil ? `${x.n} sa ${filed} charge` : `${x.n} of ${filed} charge${filed === 1 ? '' : 's'}`;
    body += `<text x="${PAD}" y="${Math.round(y + step * 0.72)}" font-size="${Math.round(step * 0.74)}" fill="${RED}" ${attrs('narrow')}>${lead}: ${esc(STATUS[x.s].word[lang])}${not}</text>`;
    y += step;
  }
  return frame(lang, f.case.isSample, `<rect y="0" width="${W}" height="${Math.max(312, TOP + 26 + head.lines.length * head.size + 10)}" fill="${FOLDER}"/>` + block(PAD, TOP + 22, head, 'narrow') + body);
}

export const cardNames = (): string[] => [
  ...Object.keys(draw).filter((n) => !(n === 'pork-barrel' && !rooms.some((r) => r.id === n)) && !(n === 'magkano' && !prices.length) && !(n === 'hindi-naitayo' && !floors.length) && !(n === 'ikaw-ang-engineer' && !story) && !(n === 'palusot-bingo' && !palusot) && !(n === 'klase' && !lessons.length) && !(n === 'tanong' && !ask) && !(n === 'boses-ng-baha' && !voices.length) && !(n === 'bulwagan-ng-tapang' && !deeds.length)),
  ...years.map((y) => `wrapped-${y.year}`),
  ...tricks.map((x) => `paraan-${x.id}`),
  ...published.map((f) => `kaso-${f.case.slug}`),
  ...Array.from({ length: yearOf(today) - FIRST_YEAR + 1 }, (_, i) => `panahon-${FIRST_YEAR + i}`),
];
export const cardSvg = (name: string, lang: Lang): string => (draw[name] ? draw[name](lang) : name.startsWith('kaso-') ? caseCard(lang, name.slice(5)) : name.startsWith('paraan-') ? trickCard(lang, name.slice(7)) : name.startsWith('wrapped-') ? wrappedCard(lang, Number(name.slice(8))) : yearCard(lang, Number(name.slice(8))));

/** Unchanged cards are reused between builds. The key covers the drawing and the fonts. */
const cache = resolve('node_modules/.cache/museo-cards');
const fontKey = createHash('sha256');
for (const f of FONTS) fontKey.update(readFileSync(f));
const fontHash = fontKey.digest('hex');
const fileFor = (svg: string) => join(cache, `${createHash('sha256').update(fontHash).update(svg).digest('hex')}.png`);
export function cardPng(name: string, lang: Lang): Uint8Array<ArrayBuffer> {
  const svg = cardSvg(name, lang);
  const file = fileFor(svg);
  if (!existsSync(file)) {
    mkdirSync(cache, { recursive: true });
    // Written beside its final name first, so a build running at the same time never reads half a picture.
    writeFileSync(`${file}.${process.pid}`, new Resvg(svg, options).render().asPng());
    renameSync(`${file}.${process.pid}`, file);
  }
  return new Uint8Array(readFileSync(file));
}
/** Draws every missing card on a few threads, so a cold build takes seconds and not a minute. */
export async function warm(): Promise<void> {
  mkdirSync(cache, { recursive: true });
  const jobs = LANGS.flatMap((lang) => cardNames().map((n) => cardSvg(n, lang))).map((svg) => ({ svg, file: fileFor(svg), options })).filter((j) => !existsSync(j.file));
  const threads = Math.min(8, jobs.length, Math.max(1, Math.floor(availableParallelism() / 2)));
  await Promise.all(Array.from({ length: threads }, () => new Promise<void>((done, fail) => {
    const worker = new Worker(resolve('src/cards/worker.mjs'));
    const next = () => { const job = jobs.pop(); if (job) worker.postMessage(job); else void worker.terminate().then(() => done()); };
    worker.on('message', next);
    worker.on('error', fail);
    next();
  })));
}
export { LANGS };
