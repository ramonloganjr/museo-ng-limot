/**
 * The design tokens, for places that have no stylesheet: share cards, the app icon, and the manifest.
 * Read from the same file the pages use, in its light theme, so a picture can never keep an old colour.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve('src/styles/tokens.css'), 'utf8');
/** `within` is the rule to read from. The first `:root` is the light theme. */
export function token(name: string, within = ':root {'): string {
  const rule = css.slice(css.indexOf(within));
  const found = new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(rule.slice(0, rule.indexOf('\n  }')));
  if (!found) throw new Error(`tokens.css has no colour --${name} in ${within}`);
  return found[1]!;
}
