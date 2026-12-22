import mdx from '@astrojs/mdx';
import preact from '@astrojs/preact';
import { defineConfig } from 'astro/config';
import { museum } from './src/integrations/museum.ts';

export default defineConfig({
  site: process.env['SITE_URL'] || 'https://museo-ng-limot.example',
  output: 'static',
  trailingSlash: 'always',
  compressHTML: true,
  // External files only, so the security policy needs no exception for styles.
  build: { inlineStylesheets: 'never', format: 'directory' },
  integrations: [preact(), mdx(), museum()],
  devToolbar: { enabled: false },
  vite: {
    build: { assetsInlineLimit: 0, cssTarget: ['chrome111', 'firefox114', 'safari16.4'] },
    ssr: { external: ['@resvg/resvg-js', 'sharp'] },
  },
});
