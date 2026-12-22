import { describe, expect, it } from 'vitest';
import { loadContent } from '../../src/data/load.ts';
import type { Story } from '../../src/data/schema.ts';
import { pathsOf, storyProblems } from '../../src/data/story.ts';
import { plain } from '../../src/i18n/text.ts';

const story = loadContent('content').story;
const change = (f: (s: Story) => void) => { const s = structuredClone(story); f(s); return storyProblems(s).join('\n'); };
const page = (s: Story, id: string) => s.pages.find((p) => p.id === id)!;

describe('Ikaw ang Engineer', () => {
  it('has no problems, and every path ends', () => {
    expect(storyProblems(story)).toEqual([]);
    for (const path of pathsOf(story)) expect(page(story, path.at(-1)!).ending).not.toBeNull();
  });
  it('has at least four endings, and refusing always costs something', () => {
    const endings = story.pages.filter((p) => p.ending);
    expect(endings.length).toBeGreaterThanOrEqual(4);
    const cost = /permanent job never came|not promoted/;
    for (const p of endings.filter((e) => e.ending!.honest)) expect(p.body.map((b) => plain(b.en)).join(' '), p.id).toMatch(cost);
  });
  it('reaches an honest ending only by a path that never signs the false report', () => {
    for (const path of pathsOf(story)) if (page(story, path.at(-1)!).ending!.honest) expect(path).not.toContain('pumirma');
  });
  it('floods less where the wall was built better', () => {
    const endings = story.pages.filter((p) => p.ending).sort((a, b) => Number(b.scene.broken) - Number(a.scene.broken) || a.scene.wall - b.scene.wall);
    const water = endings.map((p) => p.scene.village);
    expect(water).toEqual([...water].sort((a, b) => b - a));
  });
  it.each([
    ['goes round in a circle', (s: Story) => { page(s, 'pumirma').choices[0]!.to = 'sobre'; }],
    ['does not exist', (s: Story) => { page(s, 'sobre').choices[0]!.to = 'wala'; }],
    ['cannot be reached', (s: Story) => { page(s, 'sinukat').choices[1]!.to = 'inilipat'; }],
    ['only one choice', (s: Story) => { page(s, 'sobre').choices.pop(); }],
    ['either choices or an ending', (s: Story) => { page(s, 'bumigay').ending = null; }],
    ['needs at least four', (s: Story) => { page(s, 'pumirma').choices[1]!.to = 'bumigay'; page(s, 'isinauli').choices[0]!.to = 'pumirma'; s.pages = s.pages.filter((p) => !['lumikas', 'salaysay'].includes(p.id)); }],
    ['no honest ending', (s: Story) => { for (const p of s.pages) if (p.ending) p.ending.honest = false; }],
    ['same height', (s: Story) => { page(s, 'kasama').scene.river = 2; }],
    ['more water in the village', (s: Story) => { page(s, 'bumigay').scene.village = 5; }],
  ])('catches a story that "%s"', (words, f) => expect(change(f)).toContain(words));
});
