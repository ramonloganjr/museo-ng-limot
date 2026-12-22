/** Loads the index on the first search, not before. Nothing typed here leaves the site or enters the address. */
type Hit = { data: () => Promise<{ url: string; excerpt: string; meta: { title?: string } }> };
type Pagefind = { search: (q: string) => Promise<{ results: Hit[] }> };
const PAGE = 12;

const box = document.querySelector<HTMLElement>('[data-search]');
const form = box?.querySelector('form');
if (box && form) {
  const input = form.querySelector('input')!;
  const status = form.querySelector<HTMLElement>('[role=status]')!;
  const list = form.querySelector('ol')!;
  const more = form.querySelector<HTMLButtonElement>('[data-more-button]')!;
  let index: Promise<Pagefind> | null = null;
  const load = () => (index ??= (import(/* @vite-ignore */ new URL('/pagefind/pagefind.js', location.origin).href) as Promise<Pagefind>).catch((e) => { index = null; throw e; }));
  /** Each search takes a number. An answer that arrives after a newer question is thrown away. */
  let turn = 0;
  let waiting: Hit[] = [];

  /** The excerpt marks matches with <mark>. It is rebuilt as text, so nothing in it can run. */
  const excerpt = (html: string) => {
    const p = document.createElement('p');
    for (const part of new DOMParser().parseFromString(`<p>${html}</p>`, 'text/html').querySelector('p')?.childNodes ?? []) {
      const words = part.textContent ?? '';
      if (part.nodeName !== 'MARK') { p.append(words); continue; }
      const mark = document.createElement('mark');
      mark.textContent = words;
      p.append(mark);
    }
    return p;
  };
  /** Adds the next few results and returns the first new link, or null when a newer search has begun. */
  const next = async (mine: number) => {
    const found = await Promise.all(waiting.slice(0, PAGE).map((x) => x.data()));
    if (mine !== turn) return null;
    waiting = waiting.slice(PAGE);
    const items = found.map((r) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = r.url;
      a.textContent = r.meta.title ?? r.url;
      li.append(a, excerpt(r.excerpt));
      return li;
    });
    list.append(...items);
    more.hidden = waiting.length === 0;
    more.textContent = box.dataset['more']!.replace('%n', String(Math.min(PAGE, waiting.length)));
    return items[0]?.querySelector('a') ?? null;
  };
  const fail = (mine: number) => { if (mine === turn) status.textContent = box.dataset['failed']!; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const mine = ++turn;
    const q = input.value.trim();
    list.replaceChildren();
    more.hidden = true;
    if (!q) { status.textContent = ''; input.focus(); return; }
    status.textContent = box.dataset['busy']!;
    try {
      const { results } = await (await load()).search(q);
      if (mine !== turn) return;
      waiting = results;
      await next(mine);
      if (mine !== turn) return;
      const say = results.length === 0 ? 'none' : results.length === 1 ? 'one' : 'some';
      status.textContent = box.dataset[say]!.replace('%q', () => q).replace('%n', String(results.length));
    } catch {
      fail(mine);
    }
  });
  more.addEventListener('click', async () => {
    const mine = turn;
    more.disabled = true;
    // The button may be gone afterwards, so the reader is taken to the first new result.
    try { (await next(mine))?.focus(); } catch { fail(mine); }
    more.disabled = false;
  });
}
