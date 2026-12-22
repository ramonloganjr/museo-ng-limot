/** One read of the content per build, plus the small lookups pages need. */
import { releaseMode } from './gate.ts';
import { chargeState, manilaToday } from './legal.ts';
import type { LifetimeCase } from './lifetime.ts';
import { loadContent } from './load.ts';
import type { CaseFile, Source } from './schema.ts';
import { plain, type Lang } from '../i18n/text.ts';

export const content = loadContent();
export const release = releaseMode();
export const today = manilaToday();
export const published = content.files.filter((f) => f.case.status === 'published');
export const rooms = content.rooms.filter((r) => r.status === 'published');
export const anySample = content.units.some((u) => u.isSample && u.status === 'published');
/** The date shown when a page is read offline: the newest check among published records. */
export const contentDate = [...published.map((f) => f.case.lastVerified), ...rooms.map((r) => r.lastVerified)].sort().at(-1) ?? today;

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
const sources = new Map(content.files.flatMap((f) => f.sources).map((s) => [s.id, s]));
export const sourceById = (id: string): Source => sources.get(id)!;
export const yearOf = (date: string): number => Number(date.slice(0, 4));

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
