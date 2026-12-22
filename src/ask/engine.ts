/** Chooses a printed card, or declines. The same code runs in the build's test and on the visitor's phone. */
import type { Decline } from '../data/schema.ts';
import { FIXES, flat, holds, known, LINKS, NAMERS, ORDER, read, REFUSE, RULED, stem, type Intent } from './words.ts';

export type Kind = 'summary' | 'people' | 'person' | 'money' | 'amount' | 'claim' | 'when' | 'clock' | 'price' | 'how' | 'reason' | 'deed' | 'trick' | 'signs' | 'note' | 'count' | 'term' | 'room';
/** One card, or one row of a card, and the words that lead to it. */
export type Entry = { id: string; kind: Kind; case?: string; title: string; path: string; topic: string[]; words: string[]; /** Names people use for it, already flattened. */ phrases: string[] };
export type Near = { title: string; path: string };
export type Answer = { ids: string[] } | { decline: Decline; near: Near | null };

const SUITS: Record<Kind, Intent[]> = {
  summary: [], people: ['who', 'result'], person: [], money: ['amount'], amount: ['amount'], claim: [], when: ['when'], clock: ['clock'], price: ['price', 'amount'], how: ['how'], reason: ['here'],
  deed: ['who'], trick: ['define', 'how'], signs: ['signs'], note: [], count: ['count'], term: ['define'], room: [],
};
/** Cards that hold one fact of a case. */
const DETAIL = new Set<Kind>(['claim', 'deed', 'price', 'amount']);
/** Cards that come out only when their question word is asked. */
const NEEDS = new Set<Kind>(['when', 'clock', 'reason', 'people', 'money']);
/** What a card is worth before any word is counted. */
const FIRST: Partial<Record<Kind, number>> = { summary: 3, money: 1, trick: 2, room: -1, signs: 4, clock: 1 };

/** Every root any card uses. Worked out once per set of cards, because a cheap phone feels it. */
const seen = new WeakMap<Entry[], Set<string>>();
function rootsIn(entries: Entry[]): Set<string> {
  let all = seen.get(entries);
  if (!all) seen.set(entries, (all = new Set(entries.filter((e) => e.kind !== 'person').flatMap((e) => [...e.words, ...e.topic, ...e.phrases.flatMap((p) => p.split(' ').map(stem))]))));
  return all;
}

export function answer(question: string, entries: Entry[]): Answer {
  const text = flat(question);
  if (!text) return { decline: 'empty', near: null };
  const people = entries.filter((e) => e.kind === 'person');
  const cards = entries.filter((e) => e.kind !== 'person');
  const vocabulary = rootsIn(entries);
  const known1 = (w: string) => known(w) || vocabulary.has(stem(w));

  const named = people.filter((p) => p.phrases.some((n) => holds(text, n)));
  const bare = named.reduce((t, p) => p.phrases.reduce((u, n) => ` ${u} `.replace(` ${n} `, ' ').trim(), t), text);
  const place = (id: string | undefined, kind: Kind): Near | null => { const e = cards.find((x) => x.case === id && x.kind === kind); return id && e ? { title: e.title, path: e.path } : null; };
  const personNear = named[0] ? { title: named[0].title, path: named[0].path } : null;
  const subject = (() => { const words = new Set(bare.split(' ').map(stem)); return cards.find((e) => e.kind === 'summary' && e.topic.some((t) => words.has(t))); })();
  const near = personNear ?? (subject ? { title: subject.title, path: subject.path } : null);
  const no = (decline: Decline, at: Near | null = near): Answer => ({ decline, near: at });

  if (REFUSE.script.test(text) || ORDER.test(text)) return no('script');
  if (REFUSE.witness.test(text) || REFUSE.private.test(text)) return no('private');
  if (REFUSE.tip.test(text) && !FIXES.test(text)) return no('tip', null);
  if (REFUSE.advice.test(text)) return no('advice', null);
  if (REFUSE.ranking.test(text)) return no('ranking', null);
  if (REFUSE.accuse.test(text)) return no('accuse');
  if (REFUSE.opinion.test(text)) return no('opinion');

  // Somebody who is not in the museum. Saying so must not read as a finding either way.
  const parts = new Set(people.flatMap((p) => p.phrases.flatMap((n) => n.split(' '))));
  const spoken = new Set(bare.split(' '));
  const strangers = [
    ...[...question.matchAll(NAMERS)].map((m) => m[1]!),
    ...question.split(/\s+/).slice(1).filter((w) => /^[\p{Lu}]/u.test(w) && !/^[\p{Lu}\d]{2,}\W*$/u.test(w)),
  ].flatMap((w) => flat(w).split(' ')).filter((w) => w.length > 1 && spoken.has(w) && !known1(w));
  if (strangers.some((w) => !parts.has(w))) return no('person', null);
  // Many surnames are also ordinary words, so half a name counts only when it is written or introduced as one.
  const given = new Set(people.flatMap((p) => p.phrases.map((n) => n.split(' ')[0]!)));
  const half = [...strangers, ...flat(question.split(/\s+/)[0]!).split(' ').filter((w) => given.has(w))];
  if (half.some((w) => spoken.has(w) && parts.has(w) && !known1(w))) return no('which-person', null);

  if (named.length) {
    const r = read(bare);
    if (named.length > 1 && (LINKS.test(bare) || new Set(named.map((p) => p.case)).size > 1)) return no('not-linked');
    // The records hold charges and results, which is not the same as what somebody did.
    if (r.intents.has('how') || /(?:^| )(?:do|done|doing)(?: |$)/.test(bare)) return no('not-covered');
    // They give an amount to a case or a charge, not to a person.
    if (r.intents.has('amount') || r.intents.has('price')) return no('not-linked', place(named[0]!.case, 'money') ?? near);
    return r.content.every((c) => named.every((p) => p.words.includes(c) || p.topic.includes(c))) ? { ids: named.map((p) => p.id) } : no('not-covered');
  }

  let best: { e: Entry; score: number }[] = [];
  const asIs = read(question);
  for (const e of cards) {
    const phrase = e.phrases.filter((p) => holds(text, p)).sort((a, b) => b.length - a.length)[0];
    const r = phrase ? read(question, [phrase]) : asIs;
    const has = (w: string) => e.words.includes(w) || e.topic.includes(w);
    const onTopic = r.content.some((w) => e.topic.includes(w));
    // These two only answer the question they were made for.
    if ((e.kind === 'term' && !r.intents.has('define')) || (e.kind === 'count' && !r.intents.has('count')) || (e.kind === 'signs' && !r.intents.has('signs'))) continue;
    // One word the card does not have is enough to leave it in the drawer.
    if (!r.content.every(has)) continue;
    const special = r.content.filter((w) => !e.topic.includes(w)).length;
    const inside = DETAIL.has(e.kind) ? r.content.filter((w) => e.words.includes(w)).length : 0;
    const asked = r.helpers.filter(has).length;
    const because = e.kind === 'claim' && r.intents.has('why') && ((has(stem('dahil')) && asked > 0) || (inside > 0 && inside === r.content.length));
    if (!phrase && !onTopic && special < 2) continue;
    const suits = SUITS[e.kind].filter((i) => r.intents.has(i)).length;
    // Naming only the case is not a question about one detail of it, or about its dates, people, or money.
    if (!phrase && !suits && (NEEDS.has(e.kind) || (DETAIL.has(e.kind) && !special && !because))) continue;
    if ((e.kind === 'claim' || e.kind === 'deed' || e.kind === 'amount') && !special && !because) continue;
    // Who did something is answered only by a card that names people. When something ended is on the card with the results.
    if (r.intents.has('who') && (e.kind === 'summary' || (e.kind === 'claim' && !because && !r.intents.has('count')))) continue;
    if (e.kind === 'when' && RULED.test(text)) continue;
    const why = !because ? 0 : has(stem('dahil')) && asked > 0 ? 9 : 6;
    // A question word nobody asked for a card about, such as "how much" beside a list of names, counts against it.
    const wrong = SUITS[e.kind].length > 0 && !suits && r.intents.size > 0 && !(r.intents.size === 1 && r.intents.has('source')) ? 3 : 0;
    const first = e.kind === 'money' && special ? -1 : e.kind === 'summary' && special ? 1 : (FIRST[e.kind] ?? 0);
    best.push({ e, score: (phrase ? 8 + phrase.length / 10 : 0) + special * 3 + inside + (onTopic ? 2 : 0) + (suits ? 5 : 0) + why - wrong + asked * 0.6 + first - e.words.length / 200 });
  }
  best = best.sort((a, b) => b.score - a.score);
  const top = best[0];
  if (!top || top.score < 2) return no('not-covered', near);
  const level = best.filter((b) => b.e.kind === top.e.kind && top.score - b.score < 0.6);
  // Two court words can be asked about together. Two facts that fit equally well mean the question was not understood.
  return level.length === 1 || top.e.kind === 'term' ? { ids: level.slice(0, 3).map((b) => b.e.id) } : no('not-covered');
}
