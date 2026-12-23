/**
 * Finds a town while its name is being typed. The list of places is fetched once, when the box is first touched,
 * and the searching happens on the phone. Nothing typed here is sent or put in the address. Only this tab's own history remembers it.
 */
import { stateOf } from '../data/audits.ts';
import { findPlaces, readPlaces, type Found } from '../data/places.ts';
import { OPINION } from '../i18n/audits.ts';

const PAGE = 8;
const box = document.querySelector<HTMLElement>('[data-places]');
const form = box?.querySelector('form');
if (box && form) {
  const input = form.querySelector('input')!;
  const status = form.querySelector<HTMLElement>('[role=status]')!;
  const list = form.querySelector<HTMLElement>('ul')!;
  const more = form.querySelector<HTMLButtonElement>('[data-more-button]')!;
  const again = form.querySelector<HTMLButtonElement>('[data-again]')!;
  const row = box.querySelector('template')!;
  const home = box.dataset['lang'] === 'en' ? '/en' : '';
  let places: ReturnType<typeof readPlaces> | null = null;
  let asking: Promise<void> | null = null;
  let waiting: Found[] = [];

  const say = (key: string, n = 0) => { status.textContent = key && box.dataset[key]!.replace('%q', () => input.value.trim()).replace('%n', String(n)); };
  const get = () => (asking ??= fetch(box.dataset['places']!, { signal: AbortSignal.timeout(20000) })
    .then(async (res) => { if (!res.ok) throw new Error(String(res.status)); places = readPlaces(await res.json()); })
    .catch((e: unknown) => { asking = null; throw e; }));

  /** Adds the next few places, and returns the link of the first. */
  const next = () => {
    const items = waiting.slice(0, PAGE).map((f) => {
      const li = row.content.firstElementChild!.cloneNode(true) as HTMLElement;
      li.querySelector('a')!.href = home + f.path;
      li.querySelector('.row__name')!.textContent = f.name;
      li.querySelector('.row__more')!.textContent = f.within ?? box.dataset['province']!;
      li.querySelector('.marks')!.append(...[...f.letters].map((l) => { const i = document.createElement('i'); i.className = stateOf(l); i.textContent = OPINION[stateOf(l)].mark; return i; }));
      return li;
    });
    waiting = waiting.slice(PAGE);
    list.append(...items);
    list.hidden = !list.children.length;
    more.hidden = !waiting.length;
    more.textContent = box.dataset['more']!.replace('%n', String(Math.min(PAGE, waiting.length)));
    return items[0]?.querySelector('a');
  };
  const show = () => {
    const found = places ? findPlaces(places, input.value) : [];
    waiting = found;
    list.replaceChildren();
    next();
    again.hidden = true;
    say(!input.value.trim() ? '' : !places ? 'busy' : found.length > 1 ? 'some' : found.length ? 'one' : 'none', found.length);
  };
  const look = async () => {
    show();
    if (places) return;
    try { await get(); show(); } catch { if (!input.value.trim()) return; say('failed'); again.hidden = false; }
  };

  input.addEventListener('focus', () => void get().catch(() => { /* Said once something is typed. */ }));
  // The words stay with this entry of the Back history, so a visitor who opened the wrong San Jose does not type again.
  input.addEventListener('input', () => { history.replaceState({ ...history.state, place: input.value }, ''); void look(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!input.value.trim()) return input.focus();
    await look();
    const [first, second] = list.querySelectorAll('a');
    if (second) first!.focus();
    else first?.click();
  });
  more.addEventListener('click', () => next()?.focus());
  again.addEventListener('click', () => { input.focus(); void look(); });
  const before = (history.state as { place?: string } | null)?.place;
  if (before) { input.value = before; void look(); }
}
