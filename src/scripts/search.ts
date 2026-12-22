/** Loads the index on the first search, not before. Nothing typed here leaves the site or enters the address. */
type Hit = { data: () => Promise<{ url: string; excerpt: string; meta: { title?: string } }> };
type Pagefind = { search: (q: string) => Promise<{ results: Hit[] }>; options: (o: Record<string, unknown>) => Promise<void> };

const box = document.querySelector<HTMLElement>('[data-search]');
const form = box?.querySelector('form');
if (box && form) {
  const input = form.querySelector('input')!;
  const status = form.querySelector<HTMLElement>('[role=status]')!;
  const list = form.querySelector('ol')!;
  form.hidden = false;
  let index: Promise<Pagefind> | null = null;
  const load = () => (index ??= (import(/* @vite-ignore */ new URL('/pagefind/pagefind.js', location.origin).href) as Promise<Pagefind>).catch((e) => { index = null; throw e; }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    list.replaceChildren();
    if (!q) { status.textContent = ''; input.focus(); return; }
    try {
      const { results } = await (await load()).search(q);
      const say = results.length === 0 ? 'none' : results.length === 1 ? 'one' : 'some';
      status.textContent = box.dataset[say]!.replace('%q', () => q).replace('%n', String(results.length));
      for (const r of await Promise.all(results.slice(0, 12).map((x) => x.data()))) {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = r.url;
        a.textContent = r.meta.title ?? r.url;
        const p = document.createElement('p');
        // The excerpt marks matches with <mark>. It is rebuilt as text, so nothing in it can run.
        for (const part of r.excerpt.split(/(<mark>.*?<\/mark>)/)) {
          const hit = part.startsWith('<mark>');
          const text = new DOMParser().parseFromString(part, 'text/html').body.textContent ?? '';
          if (hit) { const m = document.createElement('mark'); m.textContent = text; p.append(m); } else p.append(text);
        }
        li.append(a, p);
        list.append(li);
      }
    } catch {
      status.textContent = box.dataset['failed']!;
    }
  });
}
