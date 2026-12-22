/** One read of the content per build, plus the small lookups pages need. */
import { releaseMode } from './gate.ts';
import { chargeState, manilaToday } from './legal.ts';
import { FIRST_YEAR, type LifetimeCase } from './lifetime.ts';
import { loadContent } from './load.ts';
import type { CaseFile, Source, Text } from './schema.ts';
import { wingAmount } from './wing.ts';
import { plain, type Lang } from '../i18n/text.ts';

export const content = loadContent();
export const release = releaseMode();
export const today = manilaToday();
export const yearOf = (date: string): number => Number(date.slice(0, 4));
export const published = content.files.filter((f) => f.case.status === 'published');
export const rooms = content.rooms.filter((r) => r.status === 'published');
export const anySample = content.units.some((u) => u.isSample && u.status === 'published');
/** The date shown when a page is read offline: the newest check among published records. */
export const contentDate = [...published.map((f) => f.case.lastVerified), ...rooms.map((r) => r.lastVerified), ...(content.unitCosts.status === 'published' ? [content.unitCosts.lastVerified] : [])].sort().at(-1) ?? today;

export const caseById = (id: string): CaseFile => {
  const f = content.files.find((x) => x.case.id === id);
  if (!f) throw new Error(`No case "${id}"`);
  return f;
};
/** What the lobby leads with. Null once an editor withdraws it, and then the lobby opens without a case. */
export const featured = (() => {
  const { lobby } = content;
  const room = rooms.find((r) => r.id === lobby.roomId);
  if (lobby.status !== 'published' || !room) return null;
  const file = caseById(room.caseId);
  return { room, file, claim: file.claims.find((c) => c.id === lobby.claimId)! };
})();
const sources = new Map([...content.files.flatMap((f) => f.sources), ...content.unitCosts.sources].map((s) => [s.id, s]));

export const tricks = content.tricks.map((x) => ({ ...x, cases: published.filter((f) => f.case.tricks.includes(x.id)) })).filter((x) => x.cases.length > 0).sort((a, b) => b.cases.length - a.cases.length);
export const prices = published.flatMap((f) => f.prices.map((p) => ({ p, f })));
export const story = content.story.status === 'published' ? content.story : null;
/** One floor of the building that was never built, per case with a proven exact amount. Largest first is decided per unit on the page. */
export const floors = content.unitCosts.status === 'published' ? published.flatMap((f) => { const amount = wingAmount(f); return amount ? [{ f, amount }] : []; }) : [];

/** Every room in the museum, with what a visitor does there. A withdrawn room is left out of every list at once. */
export type Exhibit = { id: string; path: string; name: Text; does: Text; /** What the index says is inside. */ tag: Text };
const T = (fil: string, en: string): Text => ({ fil, en });
const endings = story?.pages.filter((p) => p.ending).length ?? 0;
const chargeCount = published.reduce((n, f) => n + f.charges.length, 0);
const clocks = published.filter((f) => f.charges.some((c) => c.stage === 'filed')).length;
export const exhibits: Exhibit[] = [
  ...rooms.map((r) => ({ id: r.id, path: `/silid/${r.id}/`, name: r.title, does: T('Sundan ang piso hanggang sa bukid.', 'Follow one peso to the farm.'), tag: T(`${r.scenes.length} eksena`, `${r.scenes.length} scenes`) })),
  ...(floors.length ? [{ id: 'hindi-naitayo', path: '/silid/hindi-naitayo/', name: T('Ang Hindi Naitayo', 'The Unbuilt Wing'), does: T('Tingnan ang puwedeng naipatayo ng pera.', 'See what the money could have built.'), tag: T(`${floors.length} kaso`, `${floors.length} cases`) }] : []),
  ...(prices.length ? [{ id: 'magkano', path: '/silid/magkano-dapat/', name: T('Magkano Dapat?', 'How Much Should It Cost?'), does: T('Hulaan ang tamang presyo, saka buksan ang resibo.', 'Guess the fair price, then open the receipt.'), tag: T(`${prices.length} resibo`, `${prices.length} receipts`) }] : []),
  ...(story ? [{ id: 'engineer', path: '/silid/ikaw-ang-engineer/', name: story.title, does: T('May sobre. Ikaw ang magpapasya.', 'There is an envelope. You decide.'), tag: T(`${endings} wakas`, `${endings} endings`) }] : []),
  { id: 'nasaan', path: '/nasaan-na-sila/', name: T('Nasaan Na Sila?', 'Where Are They Now?'), does: T('Hanapin ang nangyari sa bawat charge.', 'Look up what happened to every charge.'), tag: T(`${chargeCount} charge`, `${chargeCount} charges`) },
  { id: 'panahon', path: '/panahon/', name: T('Sa Panahon Mo', 'In Your Lifetime'), does: T('Isulat ang taon mo sa libro.', 'Write your year in the book.'), tag: T(`${FIRST_YEAR}-${yearOf(today)}`, `${FIRST_YEAR}-${yearOf(today)}`) },
  { id: 'orasan', path: '/orasan/', name: T('Orasan ng Hustisya', 'The Justice Clock'), does: T('Bilangin ang mga araw na wala pang desisyon.', 'Count the days without a decision.'), tag: T(`${clocks} orasan`, `${clocks} clocks`) },
];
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
