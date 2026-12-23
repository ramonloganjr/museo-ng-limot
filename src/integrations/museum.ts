import type { AstroIntegration } from 'astro';
import { blocking, releaseMode } from '../data/gate.ts';
import { loadContent } from '../data/load.ts';
import { finalize } from './finalize.ts';

/** Puts the release gate inside `astro build`. A build that fails here writes nothing. */
export function museum(): AstroIntegration {
  return {
    name: 'museum',
    hooks: {
      'astro:config:setup': ({ command, logger, injectRoute }) => {
        // Files under /_astro/ may be kept by a phone for good, because their names change with their contents. The finder's list is one of them.
        injectRoute({ pattern: '/_astro/[list].json', entrypoint: './src/data/places.json.ts', prerender: true });
        if (command !== 'build') return;
        const release = releaseMode();
        const issues = blocking(loadContent(), release, process.env['SITE_URL']);
        if (issues.length === 0) {
          logger.info(`Release gate open for a ${release} build.`);
          return;
        }
        for (const i of issues) logger.error(`[${i.code}] ${i.record}: ${i.message}`);
        throw new Error(`Release gate closed: ${issues.length} problem(s) stop this ${release} build. See docs/editor-guide.md.`);
      },
      'astro:build:done': async ({ dir, logger }) => {
        await finalize(dir, logger);
      },
    },
  };
}
