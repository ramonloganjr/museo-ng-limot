/** Reads the cards already on the page, lets the engine choose, and copies the chosen card to the counter. Nothing is sent. */
import { answer, type Entry, type Kind } from '../ask/engine.ts';

const form = document.querySelector<HTMLFormElement>('.slip')!;
const field = form.querySelector('textarea')!;
const reply = document.getElementById('sagot')!;
const head = reply.querySelector('h2')!;
const body = reply.querySelector('.reply__in')!;
const near = reply.querySelector<HTMLElement>('.reply__near')!;
const no = document.querySelector<HTMLTemplateElement>('#hindi')!.content;
const split = (s: string | undefined, by: string) => (s ? s.split(by) : []);

let entries: Entry[] | undefined;
const all = (): Entry[] => (entries ??= [...document.querySelectorAll<HTMLElement>('#lahat [data-words]')].map(({ dataset: d }) => ({
  id: d['part'] ?? d['card']!, kind: d['kind'] as Kind, ...(d['case'] ? { case: d['case'] } : {}), title: d['title']!, path: d['path']!, topic: split(d['topic'], ' '), words: split(d['words'], ' '), phrases: split(d['phrases'], '|'),
})));

/** Whole cards, or only the rows about the people or the amount that was asked for. Rows of one card stay on one card. */
function copies(ids: string[]): HTMLElement[] {
  const rows = new Map<Element, string[]>();
  for (const id of ids) {
    const at = document.querySelector(`#lahat [data-card="${CSS.escape(id)}"], #lahat [data-part="${CSS.escape(id)}"]`)!.closest('[data-card]')!;
    rows.set(at, [...(rows.get(at) ?? []), id]);
  }
  return [...rows].map(([at, want]) => {
    const card = at.cloneNode(true) as HTMLElement;
    if (!want.includes(card.dataset['card']!)) for (const row of card.querySelectorAll<HTMLElement>('.says__line')) if (!want.includes(row.dataset['part'] ?? '')) row.remove();
    return card;
  });
}

function ask(question: string): void {
  const a = answer(question, all());
  reply.querySelector('q')!.textContent = question;
  reply.querySelector<HTMLElement>('.reply__asked')!.hidden = !question.trim();
  near.hidden = true;
  if ('ids' in a) {
    const cards = copies(a.ids);
    const title = cards.length === 1 ? cards[0]!.dataset['title']! : head.dataset['more']!;
    head.textContent = title;
    const same = cards[0]!.querySelector('h3');
    if (same?.textContent === title) same.remove();
    body.replaceChildren(...cards);
  } else {
    const text = no.querySelector(`[data-decline="${a.decline}"]`)!.cloneNode(true) as Element;
    const h = text.querySelector('h3')!;
    head.replaceChildren(...h.childNodes);
    h.remove();
    body.replaceChildren(...text.childNodes);
    if (a.near) {
      const link = near.querySelector('a')!;
      link.href = a.near.path;
      link.textContent = a.near.title;
      near.hidden = false;
    }
  }
  reply.dataset['kind'] = 'ids' in a ? 'yes' : 'no';
  reply.hidden = false;
  head.focus({ preventScroll: true });
  reply.scrollIntoView();
}

form.addEventListener('submit', (e) => { e.preventDefault(); ask(field.value); });
// The field wraps, so a long question can be read back. Enter still hands it over.
field.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
reply.querySelector('.reply__again a')!.addEventListener('click', (e) => { e.preventDefault(); form.scrollIntoView(); field.focus({ preventScroll: true }); field.select(); });
document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLElement>('[data-ask]');
  if (!link) return;
  e.preventDefault();
  field.value = link.textContent!;
  ask(field.value);
});
