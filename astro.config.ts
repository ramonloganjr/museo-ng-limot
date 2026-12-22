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
    build: {
      assetsInlineLimit: 0,
      cssTarget: ['chrome111', 'firefox114', 'safari16.4'],
      // GSAP's terms ask that its notices stay in the file people receive.
      rolldownOptions: {
        output: {
          comments: { legal: true, annotation: false, jsdoc: false },
          // What the rooms share travels as one file. Split up, it compresses worse and breaks the 60 KB budget.
          codeSplitting: { groups: [{ name: 'gsap', test: /gsap[\\/](index|gsap-core|CSSPlugin|utils[\\/](paths|matrix))\.js$|src[\\/]motion[\\/]tokens\.ts$/ }] },
        },
      },
    },
    ssr: { external: ['@resvg/resvg-js', 'sharp'] },
  },
});
