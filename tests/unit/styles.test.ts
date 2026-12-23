import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('lays a page out by how many letters fit across it, not by the width of the screen', () => {
  // The bars belong to the screen. The Pork Barrel story shares its breakpoint with its script.
  const screen = ['base.css', 'frame.css', 'room.css', 'tokens.css'];
  const styles = readdirSync('src/styles').filter((name) => name.endsWith('.css') && !screen.includes(name));
  expect(styles.length).toBeGreaterThan(15);
  expect(styles.filter((name) => /@media[^{]*(min|max)-width/.test(readFileSync(`src/styles/${name}`, 'utf8')))).toEqual([]);
});

it('takes every arrow and tick from the icon set', () => {
  // Browsers round a border down to whole pixels, so a sign made of borders is thinner than the icons beside it.
  const styles = readdirSync('src/styles').filter((name) => name.endsWith('.css'));
  expect(styles.filter((name) => /rotate:\s*-?\d*45deg|rotate\(-?\d*45deg\)|225deg/.test(readFileSync(`src/styles/${name}`, 'utf8')))).toEqual([]);
  // One part owns the fold-out, so the arrow and the words for a screen reader cannot be forgotten.
  const pages = ['src/pages', 'src/components', 'src/layouts'].flatMap((dir) => readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((name) => /\.(astro|tsx)$/.test(name)).map((name) => `${dir}/${name.replaceAll('\\', '/')}`));
  expect(pages.length).toBeGreaterThan(40);
  expect(pages.filter((name) => readFileSync(name, 'utf8').includes('</summary>'))).toEqual(['src/components/Drawer.astro']);
});
