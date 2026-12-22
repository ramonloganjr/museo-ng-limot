import { readFileSync } from 'node:fs';
import type { APIRoute } from 'astro';
import { voices } from '../../data/site.ts';

/** Only published recordings are ever copied into the site. */
export const getStaticPaths = () => voices.map((v) => ({ params: { file: v.name }, props: { from: v.file } }));
export const GET: APIRoute = ({ props }) => new Response(new Uint8Array(readFileSync(props['from'] as string)));
