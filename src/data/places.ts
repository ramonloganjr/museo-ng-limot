/** The finder's list: every province, city, and town, with the letter of each year. Small enough for a slow signal. */
import { placeId, placeName, PROVINCE, slug } from './audits.ts';

/** `[address, name, places]`. A place is "Name|letters", and the province itself has no name of its own. */
export type PlaceList = [id: string, name: string, places: string[]][];
type Areas = { id: string; name: string; places: { kind: string; name: string; marks: string }[] }[];
export const packPlaces = (areas: Areas): PlaceList =>
  areas.map((a) => [a.id, a.name, a.places.map((p) => `${p.kind === 'province' ? '' : placeName(p)}|${p.marks.split(' ').map((m) => m[0]).join('')}`)]);

export type Found = { path: string; name: string; /** Null for the province itself. */ within: string | null; letters: string };
type Entry = Found & { own: string[]; all: string[]; flat: string };

/** People shorten these when they type, and so do some reports. */
const SHORT: Record<string, string> = { sto: 'santo', sta: 'santa', gen: 'general', pres: 'president', mt: 'mount', qc: 'quezon city', gensan: 'general santos', cdo: 'cagayan de oro' };
const words = (text: string): string[] => slug(text).split('-').flatMap((w) => (SHORT[w] ?? w).split(' ')).filter(Boolean);

export function readPlaces(list: unknown): Entry[] {
  // A public Wi-Fi sign-in page can answer in place of the file.
  if (!Array.isArray(list) || !list.length) throw new Error('Not the list of places');
  return (list as PlaceList).flatMap(([id, area, places]) => places.map((p) => {
    const [name = '', letters = ''] = p.split('|');
    const own = words(name || area);
    return { path: `/bayan/${id}/#${name ? placeId({ kind: 'town', name }) : PROVINCE}`, name: name || area, within: name ? area : null, letters, own, all: [...own, ...words(area)], flat: own.join(' ') };
  }));
}

/** Every word typed must begin a word of the place or of its province, and at least one must begin a word of the place itself. */
export function findPlaces(entries: Entry[], typed: string): Found[] {
  const asked = words(typed);
  if (!asked.length) return [];
  const flat = asked.join(' ');
  const rank = (e: Entry) => (e.flat === flat ? 0 : e.flat === `${flat} city` ? 1 : e.flat.startsWith(flat) ? 2 : 3);
  return entries
    .filter((e) => asked.every((w) => e.all.some((x) => x.startsWith(w))) && asked.some((w) => e.own.some((x) => x.startsWith(w))))
    .map((e) => ({ e, r: rank(e) }))
    .sort((a, b) => a.r - b.r || a.e.name.localeCompare(b.e.name) || (a.e.within ?? '').localeCompare(b.e.within ?? ''))
    .map(({ e: { path, name, within, letters } }) => ({ path, name, within, letters }));
}
