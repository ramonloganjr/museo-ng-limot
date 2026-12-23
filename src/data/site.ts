/** One read of the content per build, plus the small lookups pages need. */
import { statSync } from 'node:fs';
import { buildCards, entriesOf } from '../ask/cards.ts';
import { examine } from '../ask/test.ts';
import { tally } from './audits.ts';
import { releaseMode } from './gate.ts';
import { sha256 } from './hash.ts';
import { chargeState, manilaToday } from './legal.ts';
import { FIRST_YEAR, type LifetimeCase } from './lifetime.ts';
import { loadContent } from './load.ts';
import { packPlaces } from './places.ts';
import type { CaseFile, Source, Text } from './schema.ts';
import { wingAmount } from './wing.ts';
import { wrappedYears } from './wrapped.ts';
import { howMany } from '../i18n/format.ts';
import { plain, type Lang } from '../i18n/text.ts';

export const content = loadContent();
export const release = releaseMode();
export const today = manilaToday();
export const yearOf = (date: string): number => Number(date.slice(0, 4));
export const published = content.files.filter((f) => f.case.status === 'published');
export const rooms = content.rooms.filter((r) => r.status === 'published');
export const anySample = content.units.some((u) => u.isSample && u.status === 'published');
/** The date shown when a page is read offline: the newest check among published records. */
export const contentDate = [...published.map((f) => f.case.lastVerified), ...rooms.map((r) => r.lastVerified), ...(content.unitCosts.status === 'published' ? [content.unitCosts.lastVerified] : []), ...(content.audits.status === 'published' ? [content.audits.accessedOn] : [])].sort().at(-1) ?? today;

export const caseById = (id: string): CaseFile => {
  const f = content.files.find((x) => x.case.id === id);
  if (!f) throw new Error(`No case "${id}"`);
  return f;
};
/** The part of the money that reached the people it was for, as a fraction. Every drawing of the peso takes its ink from this. */
export const arrivedShare = (room: (typeof rooms)[number]): number => {
  const pesos = (id: string) => { const v = caseById(room.caseId).amounts.find((a) => a.id === id)!.value; return v.kind === 'exact' ? v.pesos : NaN; };
  return pesos(room.journey.arrived.amountId) / pesos(room.journey.totalAmountId);
};
/** What the lobby leads with. Null once an editor withdraws it, and then the lobby opens without a case. */
export const featured = (() => {
  const { lobby } = content;
  const room = rooms.find((r) => r.id === lobby.roomId);
  if (lobby.status !== 'published' || !room) return null;
  const file = caseById(room.caseId);
  return { room, file, claim: file.claims.find((c) => c.id === lobby.claimId)!, share: arrivedShare(room) };
})();
const sources = new Map([...content.files.flatMap((f) => f.sources), ...content.unitCosts.sources].map((s) => [s.id, s]));

export const tricks = content.tricks.map((x) => ({ ...x, cases: published.filter((f) => f.case.tricks.includes(x.id)) })).filter((x) => x.cases.length > 0).sort((a, b) => b.cases.length - a.cases.length);
export const prices = published.flatMap((f) => f.prices.map((p) => ({ p, f })));
export const story = content.story.status === 'published' ? content.story : null;
/** One floor of the building that was never built, per case with a proven exact amount. Largest first is decided per unit on the page. */
export const floors = content.unitCosts.status === 'published' ? published.flatMap((f) => { const amount = wingAmount(f); return amount ? [{ f, amount }] : []; }) : [];

export const years = wrappedYears(published, content.corrections, today);
/** Newest case first would favour one period, so the oldest work comes first. */
export const deeds = published.flatMap((f) => f.deeds.map((d) => ({ d, f }))).sort((a, b) => a.f.case.dateRanges[0]!.from.localeCompare(b.f.case.dateRanges[0]!.from));
/** The hash is part of the address, so a phone never plays an old recording under a new transcript. */
export const voices = content.voices.filter((v) => v.status === 'published').map((v) => { const name = `${v.id}-${v.sha256.slice(0, 10)}.mp3`; return { ...v, name, url: `/boses/${name}`, kb: Math.ceil(statSync(v.file).size / 1024) }; });
export const palusot = content.palusot.status === 'published' ? content.palusot : null;

/**
 * What auditors said about every town's books. These records are real while the rooms may still hold samples,
 * so they are never listed as a room. Null once an editor takes them down.
 */
export const audits = (() => {
  const a = content.audits;
  if (a.status !== 'published') return null;
  const all = a.files.map((f) => f.year);
  const tallies = all.map((year, at) => { const n = tally(a.areas, at); return { year, n, all: Object.values(n).reduce((x, y) => x + y, 0) }; });
  // The finder's list travels like any other asset: its name changes with its contents, so a phone may keep it.
  const body = JSON.stringify(packPlaces(a.areas));
  return { ...a, years: all, first: all[0]!, last: all.at(-1)!, count: a.areas.reduce((n, x) => n + x.places.length, 0), tallies, list: { name: `bayan-${sha256(body).slice(0, 10)}`, url: `/_astro/bayan-${sha256(body).slice(0, 10)}.json`, body } };
})();

/** Every room in the museum, with what a visitor does there. A withdrawn room is left out of every list at once. */
export type Exhibit = { id: string; path: string; name: Text; does: Text; /** What the index says is inside. */ tag: Text };
const T = (fil: string, en: string): Text => ({ fil, en });
const endings = story?.pages.filter((p) => p.ending).length ?? 0;
const chargeCount = published.reduce((n, f) => n + f.charges.length, 0);
const clocks = published.filter((f) => f.charges.some((c) => c.stage === 'filed')).length;
export const exhibits: Exhibit[] = [
  ...rooms.map((r) => ({ id: r.id, path: `/silid/${r.id}/`, name: r.title, does: T('Sundan ang piso hanggang sa bukid.', 'Follow one peso to the farm.'), tag: T(`${r.scenes.length} eksena`, `${r.scenes.length} scenes`) })),
  ...(floors.length ? [{ id: 'hindi-naitayo', path: '/silid/hindi-naitayo/', name: T('Ang Hindi Naitayo', 'The Unbuilt Wing'), does: T('Tingnan ang puwedeng naipatayo ng pera.', 'See what the money could have built.'), tag: T(`${floors.length} kaso`, howMany(floors.length, 'case')) }] : []),
  ...(prices.length ? [{ id: 'magkano', path: '/silid/magkano-dapat/', name: T('Magkano Dapat?', 'How Much Should It Cost?'), does: T('Hulaan ang tamang presyo, saka buksan ang resibo.', 'Guess the fair price, then open the receipt.'), tag: T(`${prices.length} resibo`, `${prices.length} receipts`) }] : []),
  ...(story ? [{ id: 'engineer', path: '/silid/ikaw-ang-engineer/', name: story.title, does: T('May sobre. Ikaw ang magpapasya.', 'There is an envelope. You decide.'), tag: T(`${endings} wakas`, `${endings} endings`) }] : []),
  { id: 'nasaan', path: '/nasaan-na-sila/', name: T('Nasaan Na Sila?', 'Where Are They Now?'), does: T('Hanapin ang nangyari sa bawat charge.', 'Look up what happened to every charge.'), tag: T(`${chargeCount} charge`, howMany(chargeCount, 'charge')) },
  { id: 'panahon', path: '/panahon/', name: T('Sa Panahon Mo', 'In Your Lifetime'), does: T('Isulat ang taon mo sa libro.', 'Write your year in the book.'), tag: T(`${FIRST_YEAR}-${yearOf(today)}`, `${FIRST_YEAR}-${yearOf(today)}`) },
  { id: 'orasan', path: '/orasan/', name: T('Orasan ng Hustisya', 'The Justice Clock'), does: T('Bilangin ang mga araw na wala pang desisyon.', 'Count the days without a decision.'), tag: T(`${clocks} orasan`, howMany(clocks, 'clock')) },
  ...(voices.length ? [{ id: 'boses', path: '/silid/boses-ng-baha/', name: T('Boses ng Baha', 'Voices of the Flood'), does: T('Makinig, o basahin ang bawat tunog.', 'Listen, or read every sound.'), tag: T(`${voices.length} rekording`, `${voices.length} recording${voices.length === 1 ? '' : 's'}`) }] : []),
  ...(deeds.length ? [{ id: 'tapang', path: '/silid/bulwagan-ng-tapang/', name: T('Bulwagan ng Tapang', 'Hall of Courage'), does: T('Kilalanin ang nagbilang, nagsalita, at nagsulat.', 'Meet the people who counted, spoke, and wrote.'), tag: T(`${deeds.length} tao`, `${deeds.length} ${deeds.length === 1 ? 'person' : 'people'}`) }] : []),
  ...(years.length ? [{ id: 'wrapped', path: '/silid/limot-wrapped/', name: T('[[en:Limot Wrapped]]', 'Limot Wrapped'), does: T('Punitin ang taon, isang dahon bawat bilang.', 'Tear off the year, one number per leaf.'), tag: T(years.map((y) => y.year).sort().join(', '), years.map((y) => y.year).sort().join(', ')) }] : []),
  ...(palusot ? [{ id: 'bingo', path: '/silid/palusot-bingo/', name: T('Palusot Bingo', 'Palusot Bingo'), does: T('Buksan habang may hearing. Butasan ang palusot na marinig mo.', 'Open it during a hearing. Punch the excuse you hear.'), tag: T(`${palusot.items.length} palusot`, `${palusot.items.length} excuses`) }] : []),
];
/** A lesson needs its room, so it leaves the schedule when the room is withdrawn. */
export const lessons = content.lessons.filter((l) => l.status === 'published' && exhibits.some((x) => x.id === l.exhibitId)).sort((a, b) => a.order - b.order);
if (lessons.length) exhibits.push({ id: 'klase', path: '/klase/', name: T('Klase sa museo', 'The museum in class'), does: T('Kunin ang aralin, pagsusulit, at susi.', 'Take a lesson, its quiz, and the answer key.'), tag: T(`${lessons.length} aralin`, `${lessons.length} lesson${lessons.length === 1 ? '' : 's'}`) });
/** Tanong sa Museo opens only after it passes its test in this build. Until then no page, card, or link to it exists. */
const cards = (lang: Lang) => buildCards({ files: published, tricks, notes: content.tanong.notes, exhibits, today, audits: audits !== null }, lang);
const answers = { fil: cards('fil'), en: cards('en') };
export const exam = examine(content.tanong.questions, { fil: entriesOf(answers.fil), en: entriesOf(answers.en) }, published);
export const ask = content.tanong.status === 'published' && exam.ready ? { cards: answers, questions: content.tanong.questions, tested: exam.tested } : null;
if (ask) exhibits.push({ id: 'tanong', path: '/tanong/', name: T('Tanong sa Museo', 'Ask the Museum'), does: T('Magtanong. Rekord lang ang isasagot sa iyo.', 'Ask. Only the record answers.'), tag: T(`${ask.cards.fil.length} sagot`, `${ask.cards.en.length} answers`) });
export const sourceById = (id: string): Source => sources.get(id)!;

export const lifetimeCases = (lang: Lang): LifetimeCase[] =>
  published
    .map((f) => {
      const ends = f.case.dateRanges.map((r) => r.to);
      return {
        slug: f.case.slug,
        title: plain(f.case.title[lang]),
        from: Math.min(...f.case.dateRanges.map((r) => yearOf(r.from))),
        to: ends.some((e) => e === null) ? null : Math.max(...ends.map((e) => yearOf(e!))),
        charges: f.charges.map((c) => chargeState(c, f.outcomes)).map(({ status, final }) => ({ status, final })),
        amounts: f.amounts.map(({ type, value, countInTotals }) => ({ type, value, countInTotals })),
      };
    })
    .sort((a, b) => a.from - b.from);
