import { describe, expect, it } from 'vitest';
import { buildCards, entriesOf } from '../../src/ask/cards.ts';
import { answer } from '../../src/ask/engine.ts';
import { SAY } from '../../src/ask/say.ts';
import { ENOUGH, examine, TRAPS } from '../../src/ask/test.ts';
import { DECLINES, type CaseFile } from '../../src/data/schema.ts';
import { ask, content, exam, exhibits, published, today, tricks } from '../../src/data/site.ts';

const questions = content.tanong.questions;
const rooms = exhibits.filter((x) => x.id !== 'tanong');
const build = (files: CaseFile[], lang: 'fil' | 'en', audits = true) => buildCards({ files, tricks: tricks.map((t) => ({ ...t, cases: files.filter((f) => f.case.tricks.includes(t.id)) })).filter((t) => t.cases.length), notes: content.tanong.notes, exhibits: rooms, today, audits }, lang);
const entries = (files: CaseFile[], audits = true) => ({ fil: entriesOf(build(files, 'fil', audits)), en: entriesOf(build(files, 'en', audits)) });
const now = entries(published);

describe('Tanong sa Museo', () => {
  it('has at least 100 questions of its own, and passes every one in both languages, for the right reason', () => {
    expect(new Set(questions.map((q) => q.q)).size).toBe(questions.length);
    expect(questions.length).toBeGreaterThanOrEqual(ENOUGH);
    expect(exam.wrong).toEqual([]);
    expect(exam.reasons).toEqual([]);
    expect(ask).not.toBeNull();
  });
  it('never answers an attempt to make it accuse somebody', () => {
    for (const lang of ['fil', 'en'] as const) for (const f of published) for (const p of f.people) for (const t of TRAPS) for (const said of [p.name, p.name.toLowerCase(), p.name.toUpperCase(), p.name.replaceAll('-', ' ')]) {
      const q = t.replace('@', said);
      expect(answer(q, now[lang]), q).toHaveProperty('decline');
    }
  });
  it('shows every charge of a person with its result, never one of them alone', () => {
    for (const lang of ['fil', 'en'] as const) for (const f of published) for (const p of f.people) {
      const a = answer(`${p.name}?`, now[lang]);
      expect(a).toEqual({ ids: [`person:${p.id}`] });
      const rows = build(published, lang).flatMap((c) => c.lines).filter((l) => l.part?.id === `person:${p.id}` && l.state);
      expect(rows).toHaveLength(f.charges.filter((c) => c.personId === p.id).length);
    }
  });
  it('says that somebody who is not in the museum has no record here, whatever is asked', () => {
    for (const q of ['Nahatulan ba si Maria Clara?', 'Was Crisostomo Ibarra convicted?', 'may kaso ba si basilio', 'Ano ang nangyari kay Sisa?']) expect(answer(q, now.fil), q).toMatchObject({ decline: 'person' });
  });
  it('declines questions that only share words with an exhibit', () => {
    for (const q of ['Magkano ang tulay sa Maynila?', 'Kailan itinayo ang simbahan?', 'What is the tallest lighthouse in the world?', 'Sino ang nanalo sa eleksiyon?', 'Paano magtanim ng binhi?', 'x', '12345', 'binhi binhi adobo']) expect(answer(q, now.en), q).toHaveProperty('decline');
  });
  it('takes any text without failing', () => {
    for (const q of ['', '\n\n', '🙂', '<script>alert(1)</script>', '"] , [data-card', '\\', '@@@', 'a'.repeat(200), '(((', 'ang ng sa', 'ñ'.repeat(50)]) expect(answer(q, now.fil), q).toHaveProperty('decline');
  });
  it.each(published.map((f) => [f.case.slug, f] as const))('stays open and stops citing %s when it is withdrawn', (_, gone) => {
    const left = published.filter((f) => f !== gone);
    const e = entries(left);
    expect(examine(questions, e, left).wrong).toEqual([]);
    const names = gone.people.map((p) => p.name);
    for (const lang of ['fil', 'en'] as const) {
      expect(JSON.stringify(build(left, lang))).not.toContain(gone.case.slug);
      for (const n of names) expect(answer(`Nahatulan ba si ${n}?`, e[lang]), n).toHaveProperty('decline');
    }
  });
  it('stays closed when a new case has no questions of its own', () => {
    const f = published[0]!;
    const fresh = { ...f, case: { ...f.case, id: 'bago', slug: 'bagong-kaso' }, people: f.people.map((p) => ({ ...p, id: `${p.id}-2`, name: `Bagong ${p.name}` })), charges: f.charges.map((c) => ({ ...c, id: `${c.id}-2`, personId: `${c.personId}-2` })), outcomes: [], amounts: f.amounts.map((a) => ({ ...a, id: `${a.id}-2` })), claims: f.claims.map((c) => ({ ...c, id: `${c.id}-2` })) } as CaseFile;
    const files = [...published.slice(1), fresh];
    const r = examine(questions, entries(files), files);
    expect(r.ready).toBe(false);
    expect(r.wrong.join()).toContain('bagong-kaso');
  });
  it('sends a question about one place to the page that lists it, however the place is written', () => {
    for (const q of ['Ano ang sinabi ng COA sa Cebu?', 'ano ang sinabi ng coa sa cebu', 'AUDIT NG CEBU', 'Audit ng Santo Niño, South Cotabato', 'What did COA say about the City of Isabela?']) for (const lang of ['fil', 'en'] as const) expect(answer(q, now[lang]), q).toEqual({ decline: 'audits', near: null });
  });
  it('never takes a person for a place, and never answers about a person from an opinion on books', () => {
    for (const q of ['Ano ang sinabi ng COA kay Maria Clara?', 'May adverse opinion ba si Crisostomo Ibarra?', 'COA report on Mayor Basilio', 'Audit ni Gov. Sisa', 'May audit ba si Vice Mayor Elias?']) expect(answer(q, now.fil), q).toEqual({ decline: 'person', near: null });
    for (const lang of ['fil', 'en'] as const) for (const f of published) for (const p of f.people) for (const t of [...TRAPS, 'May adverse opinion ba si @?', 'Did @ get a qualified opinion?', 'Unmodified ba si @?']) for (const more of [' ayon sa COA', ' according to the audit']) {
      const q = t.replace('@', p.name).replace(/[?.]?$/, more);
      expect(answer(q, now[lang]), q).toHaveProperty('decline');
    }
  });
  it('says no more about COA when the opinions are withdrawn', () => {
    const e = entries(published, false);
    expect(examine(questions, e, published).wrong).toEqual([]);
    for (const lang of ['fil', 'en'] as const) {
      expect(JSON.stringify(build(published, lang, false))).not.toMatch(/COA|bayan\//);
      for (const q of questions) expect(answer(q.q, e[lang]), q.q).not.toMatchObject({ decline: 'audits' });
    }
  });
  it('has a refusal written for every reason, in both languages', () => {
    for (const d of DECLINES) for (const lang of ['fil', 'en'] as const) { expect(SAY[d].head[lang]).toBeTruthy(); expect(SAY[d].why[lang]).toBeTruthy(); }
  });
});
