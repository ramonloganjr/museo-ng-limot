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
import { isIcon, strokes, type IconName } from '../art/icons.ts';
import { withInks } from '../art/inks.ts';
import { logo } from '../art/logo.ts';
import { waterline } from '../art/waterline.ts';
import { TRICK_ART } from '../art/tricks.ts';
import { lifetime, FIRST_YEAR } from '../data/lifetime.ts';
import { caseClock, chargeState, LEGAL_STATUSES } from '../data/legal.ts';
import { unbuilt } from '../data/wing.ts';
import type { Room } from '../data/schema.ts';
import { anySample, ask, audits, caseById, content, deeds, exhibits, featured, floors, lessons, lifetimeCases, palusot, prices, published, rooms, story, today, tricks, voices, yearOf, years } from '../data/site.ts';
import { formatDate, formatNumber, howMany, peso, plural } from '../i18n/format.ts';
import { LANGS, plain, type Lang } from '../i18n/text.ts';
import { STATUS, ui } from '../i18n/ui.ts';
import { token } from '../styles/palette.ts';
import { across, block, CAPS, fit, FONTS, foot, line, options, width } from './type.ts';

const [W, H] = [1200, 630];
const [CANVAS, FILL, FILL_2, INK, INK_2, EDGE, ACCENT, TINT, WARN] = ['canvas', 'fill', 'fill-2', 'ink', 'ink-2', 'edge', 'accent', 'tint', 'warn'].map((n) => token(n)) as [string, string, string, string, string, string, string, string, string];
const [DEEP, PALE] = ['canvas', 'ink-2'].map((n) => token(n, 'deep')) as [string, string];
const WHITE = '#ffffff';

/** The room a card has: 64 from each side, below the sample band, above the name. */
const PAD = 64;
const WIDE = W - PAD * 2;
const TOP = 104;
/** What the logo lies on. Over a picture it gets a white plate of its own, because a blue leaf on blue water cannot be seen. */
type Look = { background?: string; under?: 'light' | 'dark' | 'picture' };
function sign(under: NonNullable<Look['under']>): string {
  const [high, at] = [46, H - 82];
  if (under !== 'picture') return logo(under, PAD, at, high).svg;
  const { svg, width: wide } = logo('light', PAD + 24, at, high);
  return box(PAD, at - 16, wide + 48, high + 32, 24, WHITE) + svg;
}
function frame(lang: Lang, sample: boolean, body: string, { background = CANVAS, under = 'light' }: Look = {}): string {
  const t = ui(lang);
  const said = [`${t('sampleShort')}.`, t('sampleLong')] as const;
  const [bold, rest] = [width(said[0], 'display', 27), width(said[1], 'text', 27)];
  const from = (W - bold - rest - 9 - 44) / 2 + 44;
  const band = sample ? `<rect width="${W}" height="60" fill="${WARN}"/>${icon('warning', from - 44, 14, 32, WHITE)}${line(from, 40, said[0], 'display', 27, WHITE)}${line(from + bold + 9, 40, said[1], 'text', 27, WHITE)}` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${background}"/>${body}${band}${sign(under)}</svg>`;
}
const box = (x: number, y: number, w: number, h: number, r: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${more}/>`;
/** A line of `w`, with the part from the left filled in. */
const bar = (x: number, y: number, w: number, h: number, part: number, on = ACCENT, off = FILL_2) => `${box(x, y, w, h, h / 2, off)}<svg x="${x}" y="${y}" width="${Math.max(h, w * part)}" height="${h}">${box(0, 0, w, h, h / 2, on)}</svg>`;
const icon = (name: IconName, x: number, y: number, size: number, colour: string) => `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${colour}" stroke-width="${Math.min(2, 52 / size)}" stroke-linecap="round" stroke-linejoin="round">${strokes(name)}</g>`;
const tile = (name: IconName, x: number, y: number, size: number, off = TINT) => box(x, y, size, size, size * 0.24, off) + icon(name, x + size * 0.23, y + size * 0.23, size * 0.54, ACCENT);

function coin(x: number, y: number, r: number, share: number, start: number): string {
  const [w] = wedges([share, 1 - share], start, 217);
  return `<g transform="translate(${x} ${y}) scale(${r / 100})" color="${ACCENT}"><g opacity=".22">${engraving()}</g><clipPath id="w"><path d="${w!.d}"/></clipPath><g clip-path="url(#w)">${engraving()}</g></g>`;
}
const arrived = (room: Room) => {
  const file = caseById(room.caseId);
  const pesos = (id: string) => { const v = file.amounts.find((a) => a.id === id)!.value; return v.kind === 'exact' ? v.pesos : NaN; };
  return pesos(room.journey.arrived.amountId) / pesos(room.journey.totalAmountId);
};

const draw: Record<string, (lang: Lang) => string> = {
  lobby: (lang) => {
    if (!featured) return frame(lang, anySample, block(PAD, TOP + 30, fit(ui(lang)('siteLine'), 'display', { w: WIDE, h: 380, from: 120, to: 60 }), INK));
    return frame(lang, content.lobby.isSample, coin(926, 318, 210, arrived(featured.room), 0.6) + block(PAD, TOP + 30, fit(plain(content.lobby.fact[lang]), 'display', { w: 600, h: 390, from: 96, to: 48 }), INK));
  },
  'pork-barrel': (lang) => {
    const room = rooms.find((r) => r.id === 'pork-barrel')!;
    const share = arrived(room);
    const said = lang === 'fil' ? `₱${share.toFixed(2)} ang dumating sa bukid` : `₱${share.toFixed(2)} reached the farm`;
    return frame(lang, room.isSample, block(PAD, TOP + 24, fit(plain(room.title[lang]), 'display', { w: WIDE, h: 180, from: 144, to: 72 }), INK) + bar(PAD, 322, WIDE, 84, share) + block(PAD, 446, fit(said, 'display', { w: WIDE, h: 70, from: 56, to: 36 }), INK));
  },
  panahon: (lang) => yearCard(lang, null),
  orasan: (lang) => {
    const clocks = published.map((f) => ({ f, c: caseClock(f.charges, f.outcomes, today)! })).filter((x) => x.c).sort((a, b) => Number(b.c.running) - Number(a.c.running) || b.c.days - a.c.days);
    const { f, c } = clocks[0]!;
    const fil = lang === 'fil';
    const n = formatNumber(c.days);
    const size = across(n, WIDE, 262);
    const what = c.running ? (fil ? 'araw na, wala pa ring pinal na desisyon.' : 'days, and still no final decision.') : fil ? 'araw bago natapos ang kaso.' : 'days before the case ended.';
    // The count is dated, because a card can be shared long after it was drawn.
    const when = `${plain(f.case.title[lang])}. ${fil ? 'Bilang noong' : 'Counted on'} ${formatDate(today, lang)}.`;
    // The same line as on the page. While the clock runs, it leaves the card.
    const from = Date.parse(`${Math.floor(Math.min(...clocks.map((x) => yearOf(x.c.startedOn))) / 10) * 10}-01-01`);
    const at = (d: string) => Math.round(PAD + (WIDE * (Date.parse(d) - from)) / (Date.parse(today) - from));
    const [a, b] = [at(c.startedOn), c.stoppedOn ? at(c.stoppedOn) : W];
    const colour = c.running ? ACCENT : INK_2;
    const track = `<path d="M${a} 505H${b}" stroke="${colour}" stroke-width="12"/><path d="M${a + 2} 488V522${c.stoppedOn ? `M${b - 2} 488V522` : ''}" stroke="${colour}" stroke-width="4"/>`;
    return frame(lang, f.case.isSample, line(PAD - size * 0.04, TOP + 10 + size * CAPS, n, 'display', size, INK) + block(PAD, 362, fit(what, 'display', { w: WIDE, h: 62, from: 54, to: 36 }), INK) + block(PAD, 430, fit(when, 'text', { w: WIDE, h: 44, from: 29, to: 22 }), INK_2) + track);
  },
  paraan: (lang) => {
    const fil = lang === 'fil';
    const head = fit(fil ? 'Paulit-ulit na paraan' : 'The same tricks, again', 'display', { w: WIDE, h: 100, from: 84, to: 56 });
    const used = tricks.slice(0, 4).map((x, i) => {
      const y = 236 + i * 76;
      const said = `${x.cases.length} ${fil ? 'sa' : 'of'} ${published.length}`;
      return block(PAD, y, fit(plain(x.name[lang]), 'display', { w: 440, h: 56, from: 42, to: 26 }), INK) + bar(530, y + 9, 480, 14, x.cases.length / published.length) + line(W - PAD, y + 27, said, 'text', 30, INK_2, 'end');
    }).join('');
    return frame(lang, anySample, block(PAD, TOP + 18, head, INK) + used);
  },
  silid: (lang) => {
    // A card is read at a glance, so it shows the first rooms and leaves the rest inside.
    const head = fit(lang === 'fil' ? 'Aling silid ang papasukin mo?' : 'Which room will you enter?', 'display', { w: WIDE, h: 90, from: 70, to: 48 });
    const some = exhibits.filter((x) => isIcon(x.id)).slice(0, 6).map((x, i) => {
      const [x0, y0] = [PAD + (i % 3) * 364, 214 + Math.floor(i / 3) * 164];
      const name = fit(plain(x.name[lang]), 'display', { w: 208, h: 78, from: 29, to: 20 });
      return box(x0, y0, 344, 144, 28, FILL) + tile(x.id as IconName, x0 + 24, y0 + 38, 68) + block(x0 + 114, y0 + 72 - (foot(0, name)) / 2, name, INK);
    }).join('');
    return frame(lang, anySample, block(PAD, TOP + 18, head, INK) + some);
  },
  nasaan: (lang) => {
    const fil = lang === 'fil';
    const states = published.flatMap((f) => f.charges.map((c) => chargeState(c, f.outcomes)));
    const done = states.filter((s) => s.final).length;
    const text = fil ? `${done} sa ${states.length} charge ang may pinal na resulta.` : `${done} of ${states.length} charges ${plural(done, 'has', 'have')} a final result.`;
    return frame(lang, anySample, block(PAD, TOP + 34, fit(fil ? 'Nasaan na sila?' : 'Where are they now?', 'display', { w: WIDE, h: 150, from: 124, to: 80 }), INK) + bar(PAD, 316, WIDE, 40, done / states.length) + block(PAD, 402, fit(text, 'display', { w: WIDE, h: 130, from: 56, to: 40 }), INK));
  },
  magkano: (lang) => {
    const fil = lang === 'fil';
    const { p } = prices[0]!;
    // The card asks and never tells, so the guess is still worth making.
    const head = fit(fil ? 'Magkano dapat?' : 'How much should it cost?', 'display', { w: WIDE, h: 160, from: 124, to: 72 });
    const item = fit(`${plain(p.item[lang])}, ${formatDate(p.date, lang)}`, 'text', { w: WIDE, h: 60, from: 40, to: 28 });
    const slider = `${box(PAD, 418, WIDE, 12, 6, EDGE)}<circle cx="${W / 2}" cy="424" r="30" fill="${WHITE}" stroke="${ACCENT}" stroke-width="17"/>${line(PAD, 500, peso(0), 'text', 29, INK_2)}${line(W - PAD, 500, peso(p.scaleMax), 'text', 29, INK_2, 'end')}`;
    return frame(lang, p.isSample, block(PAD, TOP + 34, head, INK) + block(PAD, foot(TOP + 34, head) + 44, item, INK_2) + slider);
  },
  'ikaw-ang-engineer': (lang) => {
    const worst = [...story!.pages].sort((a, b) => b.scene.village - a.scene.village)[0]!.scene;
    const solid = `fill="${WHITE}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"`;
    const none = `fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"`;
    const art = `<svg y="250" width="${W}" height="${H - 250}" viewBox="180 0 1160 367" preserveAspectRatio="xMidYMax slice"><path d="${RAIN}" ${none} opacity=".28"/><path d="${HOUSES}" ${solid}/><path d="${PALM}" ${none}/><path d="${water(worst.river, worst.village, worst.wall, worst.broken)}" fill="${ACCENT}" fill-opacity=".88"/><path d="${BANK}" fill="${FILL_2}" stroke="${INK}" stroke-width="2.6"/><path d="${fallen(worst.wall)}" ${solid}/><path d="${planned(story!.planMetres)}" ${none} stroke-dasharray="7 7"/></svg>`;
    return frame(lang, anySample, art + block(PAD, TOP + 14, fit(plain(story!.title[lang]), 'display', { w: WIDE, h: 100, from: 88, to: 56 }), INK) + block(PAD, TOP + 116, fit(plain(exhibits.find((x) => x.id === 'engineer')!.does[lang]), 'text', { w: WIDE, h: 56, from: 38, to: 28 }), INK_2), { background: FILL, under: 'picture' });
  },
  'hindi-naitayo': (lang) => {
    const fil = lang === 'fil';
    const u = content.unitCosts.items[0]!;
    const all = floors.map(({ f, amount }) => ({ f, n: unbuilt(amount, u, content.cpi).count })).sort((a, b) => b.n - a.n);
    const { f, n } = all[0]!;
    const what = plain((n === 1 ? u.one : u.many)[lang]);
    const lead = fit(fil ? `${formatNumber(n)} ${what} ang hindi naitayo` : `${formatNumber(n)} ${what} never built`, 'display', { w: WIDE, h: 150, from: 92, to: 56 });
    const about = fit(`${plain(f.case.title[lang])}. ${fil ? 'Tantiya ito.' : 'This is an estimate.'}`, 'text', { w: WIDE, h: 44, from: 31, to: 22 });
    const cell = 67;
    const [y, top] = [foot(TOP + 6, lead) + 30, Math.round(foot(TOP + 6, lead) + 78)];
    const drawn = Array.from({ length: Math.min(n, ACROSS * Math.floor((H - 92 - top) / cell)) }, (_, i) => `<g transform="translate(${PAD + (i % ACROSS) * cell} ${top + Math.floor(i / ACROSS) * cell}) scale(${cell / SQUARE})">${BUILDING[u.id] ?? BUILDING['silid-aralan']}</g>`).join('');
    return frame(lang, anySample, block(PAD, TOP + 6, lead, WHITE) + block(PAD, y, about, PALE) + `<g fill="none" stroke="${WHITE}" stroke-width=".8">${drawn}</g>`, { background: DEEP, under: 'dark' });
  },
  'boses-ng-baha': (lang) => {
    const fil = lang === 'fil';
    const depth = ['water-1', 'water-2', 'water-3'].map((n) => token(n));
    const bands = voices.slice(0, 3).map((v, i) => `<g transform="translate(0 ${206 + i * 108}) scale(.75 .74)"><path d="${waterline(v.levels)}" fill="${depth[i]}"/><rect y="199" width="1600" height="900" fill="${depth[i]}"/></g>`).join('');
    const none = voices.every((v) => v.consent === null);
    return frame(lang, voices.some((v) => v.isSample), bands + block(PAD, TOP + 8, fit(fil ? 'Boses ng Baha' : 'Voices of the Flood', 'display', { w: WIDE, h: 120, from: 104, to: 72 }), INK) + block(PAD, 460, fit(none ? (fil ? 'Tunog lang muna. Wala pang boses.' : 'Only sounds for now. No voices yet.') : fil ? 'Makinig, o basahin.' : 'Listen, or read.', 'display', { w: WIDE, h: 50, from: 42, to: 30 }), WHITE), { under: 'picture' });
  },
  'bulwagan-ng-tapang': (lang) => {
    const verbs = deeds.slice(0, 4).map(({ d }, i) => line(PAD - 4, TOP + 92 + i * 106, d.verb[lang], 'display', across(d.verb[lang], 540, 98), INK)).join('');
    const people = fit(lang === 'fil' ? `${deeds.length} tao na hindi pumikit.` : `${howMany(deeds.length, 'person', 'people')} who did not look away.`, 'display', { w: 370, h: 250, from: 60, to: 40 });
    return frame(lang, anySample, verbs + box(676, TOP + 14, W - PAD - 676, 412, 36, TINT) + tile('tapang', 716, TOP + 54, 76, WHITE) + block(716, TOP + 178, people, INK));
  },
  klase: (lang) => {
    const rows = lessons.slice(0, 3).map((l, i) => {
      const y = TOP + 14 + i * 142;
      const f = fit(plain(l.title[lang]), 'display', { w: 720, h: 92, from: 42, to: 28 });
      return box(PAD, y, WIDE, 126, 28, FILL) + line(PAD + 32, y + 84, String(l.minutes), 'display', 60, ACCENT) + line(PAD + 44 + width(String(l.minutes), 'display', 60), y + 84, 'min', 'text', 30, INK_2) + block(PAD + 252, y + 63 - foot(0, f) / 2, f, INK);
    }).join('');
    return frame(lang, anySample, rows);
  },
  'palusot-bingo': (lang) => {
    const cells = palusot!.items.slice(0, 8).map((x, i) => {
      const [x0, y0] = [PAD + (i % 4) * 273, 216 + Math.floor(i / 4) * 160];
      const heard = i === 1 || i === 6;
      return box(x0, y0, 253, 144, 26, heard ? ACCENT : WHITE) + block(x0 + 22, y0 + 28, fit(plain(x.says[lang]), 'display', { w: 210, h: 104, from: 29, to: 19 }), heard ? WHITE : INK);
    }).join('');
    return frame(lang, false, block(PAD, 74, fit('Palusot Bingo', 'display', { w: WIDE, h: 120, from: 108, to: 80 }), INK) + cells, { background: TINT });
  },
  tanong: (lang) => {
    const fil = lang === 'fil';
    const field = `${box(PAD, 332, WIDE, 132, 32, WHITE, ` stroke="${EDGE}" stroke-width="2"`)}${block(PAD + 40, 384, fit(fil ? 'Magtanong. Rekord lang ang isasagot sa iyo.' : 'Ask. Only the record answers.', 'text', { w: 860, h: 60, from: 38, to: 26 }), INK_2)}<circle cx="${W - PAD - 66}" cy="398" r="42" fill="${ACCENT}"/>${icon('forward', W - PAD - 86, 378, 40, WHITE)}`;
    return frame(lang, anySample, block(PAD, TOP + 50, fit(fil ? 'Tanong sa Museo' : 'Ask the Museum', 'display', { w: WIDE, h: 140, from: 124, to: 80 }), INK) + field, { background: TINT });
  },
  // Real records, so there is no band. The tiles spell no town's result: a card about every place may not point at one.
  bayan: (lang) => {
    const fil = lang === 'fil';
    const head = fit(fil ? 'Kumusta ang audit ng bayan mo?' : 'How did your town\'s audit go?', 'display', { w: WIDE, h: 110, from: 96, to: 60 });
    const text = fit(fil ? `Hanapin ang sinabi ng COA sa mga libro ng ${formatNumber(audits!.count)} lalawigan, lungsod, at bayan.` : `Look up what COA said about the books of ${formatNumber(audits!.count)} provinces, cities, and towns.`, 'text', { w: 980, h: 100, from: 36, to: 26 });
    const step = WIDE / audits!.years.length;
    const boxes = audits!.years.map((y, i) => `${box(PAD + i * step + 1, 350, step - 18, 104, 24, WHITE, ` stroke="${EDGE}" stroke-width="2"`)}${line(PAD + i * step + step / 2 - 8, 418, '?', 'display', 46, ACCENT, 'middle')}${line(PAD + i * step + step / 2 - 8, 490, String(y), 'text', 25, INK_2, 'middle')}`).join('');
    return frame(lang, false, block(PAD, 88, head, INK) + block(PAD, foot(88, head) + 40, text, INK_2) + boxes, { background: TINT });
  },
  metodo: (lang) => {
    const fil = lang === 'fil';
    const title = fit(fil ? 'Suriin mo rin kami' : 'Check our work too', 'display', { w: WIDE, h: 150, from: 118, to: 80 });
    const text = fit(fil ? 'Paano pinipili ang kaso, kinukuwenta ang halaga, at itinatama ang mali.' : 'How cases are chosen, amounts are calculated, and mistakes are corrected.', 'text', { w: 900, h: 110, from: 38, to: 26 });
    const memos = (['pagpili', 'halaga', 'pagwawasto', 'sagot', 'datos', 'privacy'] as const).map((n, i) => tile(n, PAD + i * 120, 392, 96)).join('');
    return frame(lang, false, block(PAD, 90, title, INK) + block(PAD, foot(90, title) + 46, text, INK_2) + memos);
  },
};

function yearCard(lang: Lang, year: number | null): string {
  const fil = lang === 'fil';
  const look = { background: TINT };
  const field = box(PAD, TOP + 14, 316, 128, 28, WHITE, ` stroke="${EDGE}" stroke-width="2"`) + (year === null ? box(PAD + 156, TOP + 42, 5, 72, 2.5, ACCENT) : line(PAD + 158, TOP + 78 + 80 * CAPS * 0.5, String(year), 'display', 80, INK, 'middle'));
  if (year === null) return frame(lang, anySample, field + block(PAD, 316, fit(fil ? 'Ilang taon ka noon?' : 'How old were you then?', 'display', { w: WIDE, h: 180, from: 108, to: 72 }), INK), look);
  const l = lifetime(year, lifetimeCases(lang));
  const lead = l.charges === 0 ? (fil ? `Wala pang kaso sa museo mula noong ${year}.` : `The museum has no case yet from ${year} onward.`) : fil ? `${l.finalConvictions} sa ${l.charges} charge ang nauwi sa pinal na hatol na may-sala.` : `${l.finalConvictions} of ${l.charges} charges ended in a final conviction.`;
  const f = fit(lead, 'display', { w: WIDE, h: 170, from: 72, to: 48 });
  const note = fil ? `Mula noong ${year}. ${l.cases.length} sa ${published.length} piling kaso sa museo.` : `Since ${year}. ${l.cases.length} of ${published.length} selected cases in the museum.`;
  return frame(lang, anySample, field + block(PAD, 300, f, INK) + block(PAD, foot(300, f) + 40, fit(note, 'text', { w: WIDE, h: 44, from: 30, to: 22 }), INK_2), look);
}

function wrappedCard(lang: Lang, year: number): string {
  const w = years.find((y) => y.year === year)!;
  const fil = lang === 'fil';
  const n = formatNumber(w.rulings);
  const size = across(n, 520, 400);
  const x = PAD + width(n, 'display', size) + 52;
  const head = fit(fil ? `desisyon ng hukuman noong ${year}` : `court ruling${w.rulings === 1 ? '' : 's'} in ${year}`, 'display', { w: W - x - PAD, h: 200, from: 72, to: 44 });
  const rest = fil ? `${w.charges} charge ang wala pang pinal na resulta noon.` : `${w.charges} charge${w.charges === 1 ? '' : 's'} had no final result then.`;
  const when = `${published.length} ${fil ? 'piling kaso sa museo.' : 'selected cases in the museum.'} ${fil ? 'Hanggang' : 'Counted up to'} ${formatDate(w.asOf, lang)}.`;
  const y = TOP + 40;
  return frame(lang, anySample, line(PAD - size * 0.05, y + size * CAPS, n, 'display', size, WHITE) + block(x, y, head, WHITE) + block(x, foot(y, head) + 40, fit(rest, 'text', { w: W - x - PAD, h: 110, from: 36, to: 26 }), PALE) + block(PAD, 500, fit(when, 'text', { w: WIDE, h: 40, from: 28, to: 20 }), PALE), { background: DEEP, under: 'dark' });
}

function trickCard(lang: Lang, id: string): string {
  const x = tricks.find((t) => t.id === id)!;
  const head = fit(plain(x.name[lang]), 'display', { w: 400, h: 220, from: 76, to: 44 });
  const what = fit(plain(x.plain[lang]), 'text', { w: 390, h: 200, from: 33, to: 24 });
  const art = `<g transform="translate(560 132) scale(1.52)" color="${INK}" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" font-family="Inter">${withInks(TRICK_ART[id]!, WHITE, ACCENT)}</g>`;
  return frame(lang, anySample, box(516, TOP, W - PAD - 516, 426, 36, FILL) + art + block(PAD, TOP + 30, head, INK) + block(PAD, foot(TOP + 30, head) + 42, what, INK_2));
}

function caseCard(lang: Lang, slug: string): string {
  const f = published.find((x) => x.case.slug === slug)!;
  const fil = lang === 'fil';
  const head = fit(plain(f.case.title[lang]), 'display', { w: WIDE, h: 180, from: 100, to: 60 });
  const states = f.charges.map((c) => chargeState(c, f.outcomes));
  const filed = states.filter((v) => v.status !== 'accused').length;
  const results = LEGAL_STATUSES.map((s) => ({ s, n: states.filter((x) => x.status === s).length, open: states.filter((x) => x.status === s && x.current && !x.final).length })).filter((x) => x.n);
  const top = foot(TOP + 24, head) + 60;
  const step = Math.min(66, (H - 96 - top) / results.length);
  const size = Math.min(38, step * 0.62);
  // Every kind of result has its own word and icon, at one size and in one colour.
  const rows = results.map((x, i) => {
    const not = x.open ? (fil ? ` (${x.open} hindi pa pinal)` : ` (${x.open} not final)`) : '';
    const lead = x.s === 'accused' ? (fil ? `${x.n} reklamo` : `${x.n} complaint${x.n === 1 ? '' : 's'}`) : fil ? `${x.n} sa ${filed} charge` : `${x.n} of ${filed} charge${filed === 1 ? '' : 's'}`;
    const y = top + i * step;
    return icon(x.s, PAD, y - size * 0.18, size * 1.12, INK) + line(PAD + size * 1.12 + 22, y + size * CAPS, `${lead}: ${STATUS[x.s].word[lang]}${not}`, 'display', size, INK);
  }).join('');
  return frame(lang, f.case.isSample, block(PAD, TOP + 24, head, INK) + rows);
}

export const cardNames = (): string[] => [
  ...Object.keys(draw).filter((n) => !(n === 'pork-barrel' && !rooms.some((r) => r.id === n)) && !(n === 'magkano' && !prices.length) && !(n === 'hindi-naitayo' && !floors.length) && !(n === 'ikaw-ang-engineer' && !story) && !(n === 'palusot-bingo' && !palusot) && !(n === 'klase' && !lessons.length) && !(n === 'tanong' && !ask) && !(n === 'boses-ng-baha' && !voices.length) && !(n === 'bulwagan-ng-tapang' && !deeds.length) && !(n === 'bayan' && !audits)),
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
