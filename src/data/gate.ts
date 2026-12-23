/**
 * The release gate. Runs inside `astro build`, so there is no way to build around it.
 * `integrity` problems stop every build. `release` problems stop a production build.
 */
import type { Content } from './load.ts';
import { SOURCE_TYPES, type Source, type SourceRef } from './schema.ts';
import { manilaToday } from './legal.ts';
import { storyProblems } from './story.ts';

export type Issue = { level: 'integrity' | 'release'; code: string; record: string; message: string };

const REQUIRED_APPROVALS = 2;

export function checkContent(content: Content): Issue[] {
  const issues: Issue[] = [];
  const add = (level: Issue['level'], code: string, record: string, message: string) => issues.push({ level, code, record, message });
  const today = manilaToday();
  /** A mistyped year would turn a clock negative, or keep a record "fresh" for years. A date may be only a year or a month. */
  const past = (record: string, what: string, date: string | null | undefined) => {
    if (date && date > today.slice(0, date.length)) add('integrity', 'future-date', record, `${what} is ${date}, which has not happened yet`);
  };

  // 1. One id, one record.
  const seen = new Map<string, string>();
  const claimId = (id: string, where: string) => {
    if (seen.has(id)) add('integrity', 'duplicate-id', id, `Used in both ${seen.get(id)} and ${where}`);
    seen.set(id, where);
  };
  const sources = new Map<string, Source>();
  for (const f of content.files) {
    claimId(f.case.id, 'cases');
    for (const [kind, list] of Object.entries({ people: f.people, charges: f.charges, outcomes: f.outcomes, amounts: f.amounts, claims: f.claims, prices: f.prices, deeds: f.deeds, sources: f.sources }))
      for (const r of list) claimId(r.id, `${f.case.id}/${kind}`);
    for (const s of f.sources) sources.set(s.id, s);
  }
  for (const s of content.unitCosts.sources) { claimId(s.id, 'unit-costs/sources'); sources.set(s.id, s); }
  for (const u of content.unitCosts.items) claimId(u.id, 'unit-costs/items');
  const slugs = content.files.map((f) => f.case.slug);
  slugs.forEach((s, i) => slugs.indexOf(s) !== i && add('integrity', 'duplicate-slug', s, 'Two cases share this address'));

  // 2. Every fact has a source, and weak sources are held to the stricter rule.
  const checkRefs = (record: string, refs: SourceRef[], attributed: boolean | null) => {
    if (refs.length === 0) {
      add('integrity', 'missing-source', record, 'Has no source');
      return;
    }
    const found = refs.map((r) => sources.get(r.sourceId));
    refs.forEach((r, i) => !found[i] && add('integrity', 'unknown-source', record, `Points to "${r.sourceId}", which does not exist`));
    const known = found.filter((s): s is Source => !!s);
    if (known.length === 0) return;
    const best = Math.min(...known.map((s) => SOURCE_TYPES.indexOf(s.type)));
    if (SOURCE_TYPES[best] === 'reporting' && new Set(known.map((s) => s.publisher.trim().toLowerCase())).size < 2)
      add('integrity', 'single-report', record, 'Rests on reporting alone, so it needs two independent publishers');
    if (attributed === false && best >= SOURCE_TYPES.indexOf('testimony'))
      add('integrity', 'missing-attribution', record, 'Testimony and reporting must be attributed in the text');
  };

  const trickIds = new Set(content.tricks.map((t) => t.id));
  for (const f of content.files) {
    const id = f.case.id;
    const people = new Map(f.people.map((p) => [p.id, p]));
    const charges = new Map(f.charges.map((c) => [c.id, c]));
    checkRefs(id, f.case.sourceRefs, null);
    past(id, 'The last check', f.case.lastVerified);
    for (const r of f.case.dateRanges) { past(id, 'The start of the acts', r.from); past(id, 'The end of the acts', r.to); }
    for (const s of f.sources) { past(s.id, 'The document date', s.date); past(s.id, 'The day it was opened', s.accessedOn); }
    for (const t of f.case.tricks) if (!trickIds.has(t)) add('integrity', 'unknown-trick', id, `Trick "${t}" does not exist`);
    for (const r of f.case.dateRanges) if (r.to && r.to < r.from) add('integrity', 'date-order', id, 'A date range ends before it starts');
    for (const list of [f.charges, f.amounts, f.claims, f.prices, f.deeds])
      for (const r of list) if (r.caseId !== id) add('integrity', 'wrong-case', r.id, `Says it belongs to "${r.caseId}" but is filed under "${id}"`);

    for (const p of f.people) {
      checkRefs(p.id, p.sourceRefs, null);
      const own = f.charges.filter((c) => c.personId === p.id);
      if (p.kind === 'formally-charged' && !own.some((c) => c.stage === 'filed'))
        add('integrity', 'private-person', p.id, 'Holds no public office and has no charge filed in court, so this person must not be named');
      if (own.length === 0) add('integrity', 'uncharged-person', p.id, 'Is named but has no charge or complaint on record');
    }
    for (const c of f.charges) {
      checkRefs(c.id, c.sourceRefs, null);
      past(c.id, 'The filing date', c.filingDate);
      if (!people.has(c.personId)) add('integrity', 'unknown-person', c.id, `Person "${c.personId}" does not exist`);
    }
    for (const o of f.outcomes) {
      checkRefs(o.id, o.sourceRefs, null);
      past(o.id, 'The ruling date', o.date);
      past(o.id, 'The date it became final', o.finalOn);
      // The status of a charge is its latest ruling. Two on one day would leave that to the order of the file.
      if (f.outcomes.some((x) => x.id < o.id && x.chargeId === o.chargeId && x.date === o.date)) add('integrity', 'same-day-ruling', o.id, `Charge "${o.chargeId}" has two rulings on ${o.date}, so its status is unclear. Keep the one that decided it`);
      const c = charges.get(o.chargeId);
      if (!c) add('integrity', 'unknown-charge', o.id, `Charge "${o.chargeId}" does not exist`);
      else if (c.stage === 'complaint') add('integrity', 'outcome-before-filing', o.id, 'A complaint that never reached a court cannot have a court outcome');
      else if (o.date < c.filingDate) add('integrity', 'date-order', o.id, 'Was decided before the charge was filed');
      const later = f.outcomes.some((x) => x.chargeId === o.chargeId && x.date > o.date);
      if (o.finality === 'final' && later) add('integrity', 'ruling-after-final', o.id, 'Is marked final, but a later ruling exists');
    }
    for (const a of f.amounts) checkRefs(a.id, a.sourceRefs, null);
    for (const c of f.claims) checkRefs(c.id, c.sourceRefs, c.attribution !== null);
    for (const d of f.deeds) checkRefs(d.id, d.sourceRefs, d.attribution !== null);

    // A price is only worth guessing when both sides are on paper.
    for (const p of f.prices) {
      checkRefs(p.id, p.paidRefs, null);
      checkRefs(p.id, p.fairRefs, null);
      const types = (refs: SourceRef[]) => refs.map((r) => sources.get(r.sourceId)?.type);
      if (!types(p.paidRefs).includes('audit')) add('integrity', 'price-source', p.id, 'The price paid must come from an official audit');
      if (!types(p.fairRefs).some((t) => t === 'audit' || t === 'official-record')) add('integrity', 'price-source', p.id, 'The fair price must come from an audit or an official record');
    }

    // 3. Money in one group may be counted once per type.
    const groups = new Map<string, number>();
    for (const a of f.amounts) {
      if (!a.overlapGroup) {
        if (!a.countInTotals) add('integrity', 'uncounted-amount', a.id, 'Is left out of totals but names no overlap group to explain why');
        continue;
      }
      const key = `${a.overlapGroup}/${a.type}`;
      groups.set(key, (groups.get(key) ?? 0) + (a.countInTotals ? 1 : 0));
    }
    for (const [key, n] of groups) if (n !== 1) add('integrity', 'overlap', id, `Overlap group ${key} must count exactly one amount, but counts ${n}`);

    // 4. A sample record cannot hide inside a real case, or the reverse.
    const samples = [f.people, f.charges, f.outcomes, f.amounts, f.claims, f.prices, f.deeds, f.sources].flat();
    for (const r of samples) if (r.isSample !== f.case.isSample) add('integrity', 'mixed-sample', r.id, 'Sample and real records are mixed in one case');
  }

  // 5. Rooms: the peso must add up, from records of one type only.
  const byCase = new Map(content.files.map((f) => [f.case.id, f]));
  for (const room of content.rooms) {
    const f = byCase.get(room.caseId);
    if (!f) { add('integrity', 'unknown-case', room.id, `Case "${room.caseId}" does not exist`); continue; }
    if (room.isSample !== f.case.isSample) add('integrity', 'mixed-sample', room.id, 'The room and its case disagree about being a sample');
    if (room.status === 'published' && f.case.status !== 'published') add('integrity', 'draft-case', room.id, 'A published room points to a draft case');
    for (const s of room.scenes) for (const c of s.claimIds) if (!f.claims.some((x) => x.id === c)) add('integrity', 'unknown-claim', `${room.id}/${s.id}`, `Claim "${c}" does not exist`);
    for (const s of room.scenes) if (s.priceId && !f.prices.some((x) => x.id === s.priceId)) add('integrity', 'unknown-price', `${room.id}/${s.id}`, `Price "${s.priceId}" does not exist`);
    const get = (id: string) => f.amounts.find((a) => a.id === id);
    const total = get(room.journey.totalAmountId);
    const parts = [...room.journey.stops, room.journey.arrived].map((s) => get(s.amountId));
    if (!total || parts.some((p) => !p)) { add('integrity', 'journey', room.id, 'The journey points to an amount that does not exist'); continue; }
    if (parts.some((p) => p!.type !== total.type)) add('integrity', 'journey', room.id, 'The journey mixes amount types');
    if (total.value.kind !== 'exact' || parts.some((p) => p!.value.kind !== 'exact')) add('integrity', 'journey', room.id, 'The journey needs exact amounts');
    else {
      const sum = parts.reduce((n, p) => n + (p!.value.kind === 'exact' ? p!.value.pesos : 0), 0);
      if (sum !== total.value.pesos) add('integrity', 'journey', room.id, `The pieces add up to ${sum}, not ${total.value.pesos}`);
    }
  }
  for (const u of content.unitCosts.items) {
    checkRefs(u.id, u.sourceRefs, null);
    if (!u.sourceRefs.some((r) => ['audit', 'official-record'].includes(sources.get(r.sourceId)?.type ?? ''))) add('integrity', 'price-source', u.id, 'A unit cost must come from an audit or an official record');
  }
  for (const s of content.unitCosts.sources) if (s.isSample !== content.unitCosts.isSample) add('integrity', 'mixed-sample', s.id, 'Sample and real records are mixed in the unit costs');
  for (const message of storyProblems(content.story)) add('integrity', 'story', 'story:engineer', message);
  for (const p of content.story.pages) if (p.ending && !trickIds.has(p.ending.trickId)) add('integrity', 'unknown-trick', `story:engineer/${p.id}`, `Trick "${p.ending.trickId}" does not exist`);

  // Private people. A recording needs a consent that still stands, and nobody is named or placed by it.
  const names = content.files.flatMap((f) => f.people.map((p) => p.name));
  const naming = (text: string) => names.find((n) => text.toLowerCase().includes(n.toLowerCase()));
  for (const v of content.voices) {
    const key = `voice:${v.id}`;
    claimId(v.id, 'voices');
    if (v.found === null) add('integrity', 'audio-file', key, `The recording ${v.id}.mp3 is missing`);
    else if (v.found !== v.sha256) add('integrity', 'audio-file', key, 'The recording is not the one that was approved. Its hash is different');
    if (!v.consent && v.transcript.some((l) => l.kind === 'voice')) add('integrity', 'consent', key, 'Someone speaks in this recording, so it needs written consent');
    if (v.consent?.withdrawnOn && v.status === 'published') add('integrity', 'consent', key, 'The speaker withdrew consent. Set it to draft now');
    if (v.consent && v.consent.askAgainBy < today && v.status === 'published') add('release', 'consent', key, `The speaker had to be asked again by ${v.consent.askAgainBy}`);
    v.transcript.forEach((l, i) => { if (l.at >= v.seconds || (i > 0 && l.at <= v.transcript[i - 1]!.at)) add('integrity', 'transcript', key, `Line ${i + 1} is out of order or after the end`); });
    if (v.transcript[0]!.at !== 0) add('integrity', 'transcript', key, 'The transcript must begin at 0, where the recording begins');
    const words = [v.title, v.place, v.speaker, ...v.transcript.map((l) => l.text)].flatMap((t) => [t.fil, t.en]).join('\n');
    if (/(\+?63|\b0)9\d{2}[\s-]?\d{3}[\s-]?\d{4}\b|\S+@\S+\.\S+|\b(blk|block|lot|unit|purok|sitio)\.?\s*\d/i.test(words)) add('integrity', 'contact-detail', key, 'Holds a phone number, an email, or a home address');
    if (naming(words)) add('integrity', 'accusation', key, `Names ${naming(words)}. A story here may not name anyone in a case`);
  }
  for (const i of content.palusot.items) {
    const words = `${i.says.fil}\n${i.says.en}\n${i.ask.fil}\n${i.ask.en}`;
    if (naming(words) || /\b(Sen|Cong|Rep|Gov|Pres|Sec|Mayor|Senator|Governor|President|Secretary)\.?\s+\p{Lu}/u.test(words)) add('integrity', 'accusation', `palusot/${i.id}`, 'An excuse here may never point to a person');
  }
  for (const [i, n] of content.palusot.items.entries()) if (content.palusot.items.findIndex((x) => x.id === n.id) !== i) add('integrity', 'duplicate-id', `palusot/${n.id}`, 'Is used twice');

  const lobbyRoom = content.rooms.find((r) => r.id === content.lobby.roomId);
  if (!lobbyRoom) add('integrity', 'unknown-room', 'lobby', `Room "${content.lobby.roomId}" does not exist`);
  else if (!byCase.get(lobbyRoom.caseId)?.claims.some((c) => c.id === content.lobby.claimId)) add('integrity', 'unknown-claim', 'lobby', 'The lobby fact is not backed by a claim');

  if (content.lobby.status === 'published' && lobbyRoom && lobbyRoom.status !== 'published')
    add('integrity', 'draft-room', 'lobby', 'The lobby leads with a draft room. Set the lobby to draft too, and it will open without a case');
  if (!content.files.some((f) => f.case.status === 'published' && f.charges.some((c) => c.stage === 'filed')))
    add('integrity', 'empty', 'cases', 'No published case has a charge in court, so there is nothing to show');

  past('audits', 'The day the reports were read', content.audits.accessedOn);
  past('audits', 'The day the open dataset was updated', content.audits.dataset.updatedOn);
  for (const f of content.audits.files) past('audits', 'The year of a report', String(f.year));

  // 6. Release rules.
  for (const u of content.units) {
    if (u.status !== 'published') continue;
    if (u.isSample) add('release', 'sample', u.key, u.key === 'corrections' ? 'Holds a sample correction' : 'Is sample data');
    for (const r of content.reviews.filter((r) => r.record === u.key)) if (r.date > today) add('release', 'future-date', u.key, `${r.reviewer} is recorded as reviewing it on ${r.date}, which has not happened yet`);
    const latest = new Map<string, (typeof content.reviews)[number]>();
    for (const r of content.reviews.filter((r) => r.record === u.key).sort((a, b) => a.date.localeCompare(b.date))) latest.set(r.reviewer.trim().toLowerCase(), r);
    const current = [...latest.values()].filter((r) => r.recordHash === u.hash);
    const approvals = current.filter((r) => r.decision === 'approve').length;
    if (current.some((r) => r.decision === 'request-changes')) add('release', 'changes-requested', u.key, 'A reviewer has asked for changes');
    if (approvals < REQUIRED_APPROVALS) {
      const outdated = [...latest.values()].filter((r) => r.recordHash !== u.hash && r.decision === 'approve').length;
      add('release', 'approvals', u.key, `Has ${approvals} of ${REQUIRED_APPROVALS} approvals for this exact version${outdated ? ` (${outdated} approved an older version)` : ''}`);
    }
  }
  if (!content.museum.replyEmail) add('release', 'reply-address', 'museum', 'Has no address for the right of reply. Named people must be able to answer before anything is published');
  return issues;
}

export type Release = 'production' | 'preview';
export const releaseMode = (): Release => (process.env['MUSEO_RELEASE'] === 'preview' ? 'preview' : 'production');

/** Returns the problems that must stop a build of this kind. */
export function blocking(content: Content, release: Release, siteUrl: string | undefined): Issue[] {
  const issues = checkContent(content).filter((i) => release === 'production' || i.level === 'integrity');
  if (release === 'production' && (!siteUrl || !/^https:\/\//.test(siteUrl) || /\.(example|test|invalid|localhost)(\/|$)/.test(siteUrl)))
    issues.push({ level: 'release', code: 'site-url', record: 'SITE_URL', message: 'Set SITE_URL to the real https address, or share cards will point nowhere' });
  return issues;
}
