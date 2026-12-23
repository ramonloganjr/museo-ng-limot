/**
 * Every card Tanong sa Museo can show, in one language. Each line is printed, word for word, on the page the card cites.
 * The build looks every one of them up again on the finished pages and stops if a single line is missing.
 */
import { BOOKS, MEANS } from '../data/audit-standard.ts';
import { caseClock, chargeState, LEGAL_STATUSES, type ChargeState } from '../data/legal.ts';
import type { CaseFile, SourceRef, Tanong, Text, Trick } from '../data/schema.ts';
import { between, formatAmount, formatDate, howMany, peso, plural } from '../i18n/format.ts';
import { OPINION } from '../i18n/audits.ts';
import { href, plain, type Lang } from '../i18n/text.ts';
import { AMOUNT, STATUS } from '../i18n/ui.ts';
import type { Entry, Kind } from './engine.ts';
import { flat, roots } from './words.ts';

/** `lead` names the line, `say` is the sentence, `figure` is set large, and `state` becomes the legal stamp. */
export type Line = { lead?: string; say?: string; figure?: string; note?: string; state?: ChargeState; /** Set when this line, or this person, can be asked for alone. */ part?: Entry };
export type Card = { entry: Entry; group: string; /** What this card of a case holds. Other cards go by their own title. */ about?: string; lines: Line[]; refs: SourceRef[]; /** Where the lines are printed, when that is not the page the card leads to. */ printed?: string };
type Data = {
  files: CaseFile[]; tricks: (Trick & { cases: CaseFile[] })[]; notes: Tanong['notes'];
  exhibits: { id: string; path: string; name: Text; does: Text }[]; today: string;
  /** Whether COA's opinions are published. */
  audits: boolean;
};
const both = (...t: (Text | string | null | undefined)[]): string => t.map((x) => (!x ? '' : typeof x === 'string' ? x : `${plain(x.fil)} ${plain(x.en)}`)).join(' ');

export function buildCards({ files, tricks, notes, exhibits, today, audits }: Data, lang: Lang): Card[] {
  const fil = lang === 'fil';
  /** Kept with its language marks, so a screen reader changes voice where the page does. */
  const say = (t: Text) => t[lang];
  const name = (t: Text) => plain(t[lang]);
  const cards: Card[] = [];
  const ABOUT: Partial<Record<Kind, string>> = fil
    ? { summary: 'Buod', people: 'Bawat tao at charge', money: 'Ang pera', when: 'Kailan nangyari', reason: 'Bakit nasa museo', how: 'Ang paraan', clock: 'Sa Orasan ng Hustisya', price: 'Presyo', deed: 'Sa Bulwagan ng Tapang', claim: '' }
    : { summary: 'Summary', people: 'Each person and charge', money: 'The money', when: 'When it happened', reason: 'Why it is here', how: 'The tricks', clock: 'On the Justice Clock', price: 'Price', deed: 'In the Hall of Courage', claim: '' };
  const L = LEGAL_STATUSES;
  // A case is known by the words of its title that no other case uses.
  const own = files.map((f) => roots(both(f.case.title)));
  const others = files.map((f) => new Set(roots(both(f.case.title, f.case.summary))));
  files.forEach((f, i) => {
    const c = f.case;
    const topic = own[i]!.filter((w) => !others.some((o, j) => j !== i && o.has(w)));
    const page = href(`/kaso/${c.slug}/`, lang);
    const add = (kind: Kind, id: string, hash: string, words: string, lines: Line[], refs: SourceRef[] = [], path = `${page}${hash}`) =>
      cards.push({ entry: { id: `${kind}:${id}`, kind, case: c.id, title: name(c.title), path, topic, words: roots(words), phrases: [] }, group: name(c.title), about: ABOUT[kind]!, lines, refs });
    const states = f.charges.map((x) => ({ x, state: chargeState(x, f.outcomes) }));
    const all = [...new Map([...f.charges.flatMap((x) => x.sourceRefs), ...f.outcomes.flatMap((o) => o.sourceRefs)].map((r) => [JSON.stringify(r), r])).values()];

    add('summary', c.id, '', both(c.title, c.summary), [{ say: say(c.summary) }]);
    add('people', c.id, '#bawat-tao', both(c.title, ...f.people.map((p) => p.role), ...f.charges.map((x) => x.offense), 'opisyal official officials hukuman court'), f.people.flatMap((p): Line[] => {
      const part: Entry = { id: `person:${p.id}`, kind: 'person', case: c.id, title: p.name, path: `${page}#bawat-tao`, topic, words: roots(both(c.title, p.role, ...f.charges.filter((x) => x.personId === p.id).map((x) => x.offense), 'hukuman court', p.reply ? 'sagot panig paliwanag say said reply replied answer side' : '')), phrases: [flat(p.name)] };
      return [
        ...states.filter(({ x }) => x.personId === p.id).map(({ x, state }, n): Line => ({
          ...(n === 0 ? { lead: p.name, note: `${say(p.role)}, ${formatDate(p.roleDates.from, lang)} ${fil ? 'hanggang' : 'to'} ${p.roleDates.to ? formatDate(p.roleDates.to, lang) : fil ? 'ngayon' : 'present'}` } : {}),
          say: say(x.offense), state, part,
        })),
        ...(p.reply ? [{ note: `${fil ? 'Ang sagot' : 'The reply'} (${formatDate(p.reply.date, lang)}):`, say: say(p.reply.text), part }] : []),
      ];
    }), all);
    add('money', c.id, '#pera', both(c.title, ...f.amounts.map((a) => a.label), ...f.amounts.flatMap((a) => [AMOUNT[a.type].word])), f.amounts.map((a) => ({
      lead: AMOUNT[a.type].word[lang], say: say(a.label), figure: formatAmount(a.value, lang),
      part: { id: `amount:${a.id}`, kind: 'amount', case: c.id, title: name(c.title), path: `${page}#pera`, topic, words: roots(both(a.label, AMOUNT[a.type].word)), phrases: [] },
    })), [...new Map(f.amounts.flatMap((a) => a.sourceRefs).map((r) => [JSON.stringify(r), r])).values()]);
    for (const k of f.claims) add('claim', k.id, '#tala', both(k.statement, k.attribution), [{ say: say(k.statement), ...(k.attribution ? { note: `${say(k.attribution)}.` } : {}) }], k.sourceRefs);
    add('when', c.id, '', both(c.title), [{ say: c.dateRanges.map((r) => between(formatDate(r.from, lang), r.to ? formatDate(r.to, lang) : fil ? 'ngayon' : 'the present', lang)).join('; ') }]);
    add('reason', c.id, '', both(c.title), [{ say: say(c.inclusionReason) }]);
    add('how', c.id, '#paraan', both(c.title, ...c.tricks.flatMap((t) => { const x = tricks.find((y) => y.id === t)!; return [x.name, x.plain]; })), c.tricks.map((t) => { const x = tricks.find((y) => y.id === t)!; return { lead: say(x.name), say: say(x.plain) }; }));
    const clock = caseClock(f.charges, f.outcomes, today);
    // The number of days changes daily, so the card gives the two dates and lets the clock do the counting.
    if (clock) add('clock', c.id, '', both(c.title, 'hukuman court', clock.stoppedOn ? '' : 'wala pa pending'), [{ lead: 'IN', say: formatDate(clock.startedOn, lang) }, { lead: 'OUT', say: clock.stoppedOn ? formatDate(clock.stoppedOn, lang) : fil ? 'wala pa' : 'not yet' }], f.charges.flatMap((x) => x.sourceRefs).slice(0, 1), href('/orasan/', lang));
    for (const p of f.prices) add('price', p.id, '', both(p.item, 'overpricing overpriced tama fair binayaran paid gobyerno government'), [
      { lead: fil ? 'Tamang presyo' : 'Fair price', say: say(p.item), figure: peso(p.fair) }, { lead: fil ? 'Binayaran, ayon sa audit' : 'Paid, according to an audit', say: say(p.item), figure: peso(p.paid) },
    ], [...p.paidRefs, ...p.fairRefs], href('/silid/magkano-dapat/', lang));
    for (const d of f.deeds) add('deed', d.id, '', both(d.verb, d.did, d.role === 'auditor' ? 'awditor auditor' : ''), [
      { ...(d.who.kind === 'public-official' ? { lead: d.who.name, note: say(d.who.office) } : { lead: say(d.who.called) }), say: say(d.did) },
    ], d.sourceRefs, `${href('/silid/bulwagan-ng-tapang/', lang)}#${d.id}`);
  });

  // The justice clock itself opens with the case that has waited longest.
  const running = files.flatMap((f) => { const k = caseClock(f.charges, f.outcomes, today); return k ? [{ id: `clock:${f.case.id}`, k }] : []; }).sort((a, b) => Number(b.k.running) - Number(a.k.running) || b.k.days - a.k.days);
  cards.find((c) => c.entry.id === running[0]?.id)?.entry.phrases.push('pinakamatagal', 'longest');

  const paraan = fil ? 'Mga paraan' : 'Tricks';
  const NICK: Record<string, string[]> = { 'pekeng-ngo': ['bogus ngo', 'fake ngos'], 'lutong-bidding': ['bid rigging', 'rigged bids', 'lutong subasta'], 'ghost-project': ['ghost projects', 'multong proyekto'], 'ghost-employee': ['ghost employees', 'multong empleyado', 'ghost empleyado'], kickback: ['kickbacks', 'komisyon'], overpricing: ['overpriced', 'sobrang presyo'], 'tinipid-na-materyales': ['substandard', 'tinipid na materyal'] };
  for (const x of tricks) {
    const phrases = [...new Set([x.name.fil, x.name.en].map((n) => flat(plain(n))).concat(NICK[x.id] ?? []))];
    const path = href(`/paraan/${x.id}/`, lang);
    const base = { title: name(x.name), topic: [], phrases };
    cards.push({ entry: { id: `trick:${x.id}`, kind: 'trick', path, ...base, words: roots(both(x.name, x.plain)) }, group: paraan, refs: [], lines: [{ say: say(x.plain) }, { say: fil ? `Nakita ito sa ${x.cases.length} sa ${files.length} kaso sa museo` : `Seen in ${x.cases.length} of ${files.length} cases in the museum` }] });
    cards.push({ entry: { id: `signs:${x.id}`, kind: 'signs', path: `${path}#itanong`, ...base, title: `${name(x.name)}: ${fil ? 'mga palatandaan' : 'the signs'}`, words: roots(both(x.name, ...x.signs)) }, group: paraan, refs: [], lines: [...x.signs.map((s, i) => ({ note: say(s), say: say(x.ask[i]!) })), { say: fil ? 'Ang palatandaan ay hindi patunay. Dahilan lang ito para magtanong at humingi ng rekord.' : 'A sign is not proof. It is only a reason to ask and to request the record.' }] });
  }

  const museo = fil ? 'Tungkol sa museo' : 'About the museum';
  for (const n of notes) cards.push({ entry: { id: `note:${n.id}`, kind: 'note', title: name(n.title), path: href(n.path, lang), topic: [], words: roots(both(n.title, ...n.say)), phrases: n.words.map(flat) }, group: museo, refs: [], lines: n.say.map((s) => ({ say: say(s) })) });
  const states = files.flatMap((f) => f.charges.map((x) => chargeState(x, f.outcomes)));
  const of = (n: number) => (fil ? `${n} sa ${states.length}` : `${n} of ${states.length}`);
  cards.push({
    entry: { id: 'count:cases', kind: 'count', title: fil ? 'Ilan ang kaso' : 'How many cases', path: href('/', lang), topic: [], words: [], phrases: ['ilang kaso', 'ilan ang kaso', 'ilan ang mga kaso', 'ilang mga kaso', 'how many cases', 'number of cases', 'bilang ng kaso'] }, group: museo, refs: [],
    lines: [{ say: fil ? `${files.length} kaso ang nasa museo ngayon. Piling dokumentadong kaso lang ito, hindi bilang ng lahat ng korapsyon.` : `The museum holds ${howMany(files.length, 'case')} today. These are selected documented cases, not a count of all corruption.` }],
  });
  cards.push({
    entry: { id: 'count:charges', kind: 'count', title: fil ? 'Ano ang nangyari sa mga charge' : 'What happened to the charges', path: href('/nasaan-na-sila/', lang), topic: [], words: roots('charge mga'), phrases: ['ilang charge', 'ilan ang charge', 'ilang tao', 'ilan ang tao', 'ilan ang nahatulan', 'ilang nahatulan', 'ilan ang napawalang sala', 'ilan ang kinasuhan', 'ilan ang ibinasura', 'how many charges', 'how many people', 'how many were', 'how many convictions', 'how many convicted'] }, group: museo, refs: [],
    lines: [{ say: fil ? `${states.filter((s) => s.final).length} sa ${states.length} charge ang may pinal na resulta.` : `${states.filter((s) => s.final).length} of ${states.length} charges ${plural(states.filter((s) => s.final).length, 'has', 'have')} a final result.` }, ...L.map((s) => ({ lead: STATUS[s].word[lang], figure: of(states.filter((x) => x.status === s).length) }))],
  });
  const TERM: Record<(typeof L)[number], string[]> = { accused: ['accused', 'inaakusahan', 'complaint', 'reklamo'], charged: ['charged', 'kinasuhan', 'information'], convicted: ['convicted', 'nahatulan'], acquitted: ['acquitted', 'napawalang sala'], dismissed: ['dismissed', 'ibinasura', 'case dismissed'] };
  for (const s of L) {
    const f = files.find((x) => x.charges.some((c) => chargeState(c, x.outcomes).status === s));
    if (f) cards.push({ entry: { id: `term:${s}`, kind: 'term', title: STATUS[s].word[lang], path: `${href(`/kaso/${f.case.slug}/`, lang)}#bawat-tao`, topic: [], words: [], phrases: TERM[s] }, group: fil ? 'Mga salita sa hukuman' : 'Words used in court', refs: [], lines: [{ lead: STATUS[s].word[lang], say: STATUS[s].term[lang] }] });
  }
  // These say what an opinion is. The opinions themselves are on their own pages, so a question about one place is sent there.
  if (audits) {
    const group = fil ? 'Mga opinyon ng COA' : 'COA\'s opinions';
    const talk = 'audit auditor coa opinyon opinion opinions unmodified unqualified qualified adverse disclaimer libro books ulat report';
    cards.push({
      entry: { id: 'audit:bayan', kind: 'note', title: fil ? 'Ang audit ng bayan mo' : 'Your town\'s audit', path: href('/bayan/', lang), topic: [], words: roots(both(BOOKS.every), 'audit auditor opinyon opinion opinions ulat report kumusta kamusta go bayan town munisipyo municipality lungsod city lalawigan probinsya province'), phrases: ['coa', 'commission on audit', 'audit ng bayan', 'audit ba ang bayan', 'audit ng lungsod', 'audit ba ang lungsod', 'audit ng lalawigan', 'audit ng probinsya', 'audit ng munisipyo', 'town s audit', 'city s audit', 'province s audit', 'audit of my', 'audit opinion', 'audit opinions', 'opinyon ng coa', 'opinyon ng auditor', 'opinyon sa audit', 'opinyon sa mga libro', 'coa opinion', 'coa opinions', 'coa s opinion', 'coa s opinions', 'auditor s opinion', 'opinion of coa', 'opinion of the auditor'] },
      group, refs: [], lines: [{ say: say(BOOKS.every) }, { say: say(BOOKS.about) }],
    });
    cards.push({
      entry: { id: 'audit:patunay', kind: 'note', title: fil ? 'Kung patunay ng korapsyon ang opinyon' : 'Whether an opinion proves corruption', path: `${href('/bayan/', lang)}#salita`, topic: [], words: roots(both(BOOKS.about, BOOKS.proves), talk, 'korapsyon corruption anomalya anomaly irregularity irregularities patunay prove proves proof hatol finding tao person ibig sabihin mean means'), phrases: [] },
      group, refs: [], lines: [{ say: say(BOOKS.about) }, { say: say(BOOKS.proves) }],
    });
    const CALLS = { unmodified: ['unmodified', 'unmodified opinion', 'unqualified', 'unqualified opinion'], qualified: ['qualified', 'qualified opinion'], adverse: ['adverse', 'adverse opinion'], disclaimer: ['disclaimer', 'disclaimer of opinion', 'disclaimer opinion'] } as const;
    for (const [s, phrases] of Object.entries(CALLS) as [keyof typeof CALLS, readonly string[]][]) cards.push({ entry: { id: `audit:${s}`, kind: 'term', title: name(OPINION[s].word), path: `${href('/bayan/', lang)}#salita`, topic: [], words: roots(talk), phrases: [...phrases] }, group, refs: [], lines: [{ lead: say(OPINION[s].word), say: say(MEANS[s]) }] });
  }
  const CALLED: Record<string, string[]> = { bingo: ['bingo'], klase: ['aralin', 'lesson', 'lessons', 'quiz', 'pagsusulit', 'lesson plan'], tapang: ['courage'], wrapped: ['wrapped'], orasan: ['justice clock'], boses: ['recording', 'recordings', 'rekording', 'audio'], engineer: ['engineer'], pork: ['pork barrel'] };
  for (const x of exhibits) cards.push({ entry: { id: `room:${x.id}`, kind: 'room', title: name(x.name), path: href(x.path, lang), topic: [], words: roots(both(x.name, x.does, 'laro maglaro game play makinig listen')), phrases: [...new Set([flat(plain(x.name.fil)), flat(plain(x.name.en)), ...(CALLED[x.id] ?? [])])] }, group: fil ? 'Mga silid' : 'Rooms', refs: [], printed: href('/silid/', lang), lines: [{ say: say(x.does) }] });
  return cards;
}
export const entriesOf = (cards: Card[]): Entry[] => {
  const parts = new Map(cards.flatMap((c) => c.lines.flatMap((l) => (l.part ? [[l.part.id, l.part] as const] : []))));
  return [...cards.map((c) => c.entry), ...parts.values()];
};
