import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/data/load.ts';
import { Lesson } from '../../src/data/schema.ts';

const lesson = loadContent('content').lessons[0]!;
const why = (change: (l: Lesson) => void) => { const l = structuredClone(lesson); change(l); const r = Lesson.safeParse(l); return r.success ? '' : r.error.issues.map((i) => i.message).join(); };

describe('lessons', () => {
  it('accepts the lessons in the museum', () => expect(why(() => {})).toBe(''));
  it('refuses steps that do not add up to the lesson', () => expect(why((l) => { l.steps[0]!.minutes += 5; })).toMatch(/the steps take 55 minutes/));
  it('refuses an answer that is not among the options', () => expect(why((l) => { l.quiz[0]!.answer = 7; })).toMatch(/has no option 7/));
  it('refuses a quiz whose answers are all in one place', () => expect(why((l) => { for (const q of l.quiz) q.answer = 1; })).toMatch(/gives itself away/));
});
