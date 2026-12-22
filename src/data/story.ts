/** The shape of a branching story, checked before anyone can read it. */
import type { Story } from './schema.ts';

export type StoryPage = Story['pages'][number];

/** Every way through the story, as lists of page ids. Throws on a loop, because a printed gamebook cannot have one. */
export function pathsOf(story: Pick<Story, 'start' | 'pages'>): string[][] {
  const pages = new Map(story.pages.map((p) => [p.id, p]));
  const out: string[][] = [];
  const walk = (id: string, before: string[]) => {
    const page = pages.get(id);
    if (!page) throw new Error(`Page "${id}" does not exist`);
    if (before.includes(id)) throw new Error(`The path ${[...before, id].join(' > ')} goes round in a circle`);
    const path = [...before, id];
    if (page.choices.length === 0) out.push(path);
    for (const c of page.choices) walk(c.to, path);
  };
  walk(story.start, []);
  return out;
}

export function storyProblems(story: Story): string[] {
  const problems: string[] = [];
  const ids = story.pages.map((p) => p.id);
  if (new Set(ids).size !== ids.length) problems.push('Two pages share an id');
  for (const p of story.pages) {
    if ((p.choices.length === 0) !== (p.ending !== null)) problems.push(`Page "${p.id}" must have either choices or an ending`);
    if (p.choices.length === 1) problems.push(`Page "${p.id}" offers only one choice, which is no choice`);
    if (p.scene.village > p.scene.river) problems.push(`Page "${p.id}" has more water in the village than in the river`);
  }
  let paths: string[][];
  try { paths = pathsOf(story); } catch (e) { return [...problems, (e as Error).message]; }
  const seen = new Set(paths.flat());
  for (const id of ids) if (!seen.has(id)) problems.push(`Page "${id}" cannot be reached`);
  const endings = story.pages.filter((p) => p.ending);
  if (endings.length < 4) problems.push(`Has ${endings.length} endings and needs at least four`);
  if (!endings.some((p) => p.ending!.honest)) problems.push('Has no honest ending');
  // The storm is the same for everyone. Only the wall differs, and the wall comes from the choices.
  if (new Set(endings.map((p) => p.scene.river)).size > 1) problems.push('The storm must be the same height in every ending');
  return problems;
}
