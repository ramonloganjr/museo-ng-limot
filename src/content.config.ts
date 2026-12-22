import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { METHOD } from './data/load.ts';

/** Method pages. One MDX file per page and language: content/method/fil/pagpili.mdx */
const method = defineCollection({
  loader: glob({ base: METHOD, pattern: '{fil,en}/*.mdx' }),
  schema: z.strictObject({
    order: z.number().int().positive(),
    subject: z.string().min(1),
    summary: z.string().min(1).max(200),
    updated: z.iso.date(),
  }),
});
export const collections = { method };
