/** Serves the finder's list. See `audits.list` in site.ts, and the route in src/integrations/museum.ts. */
import type { APIRoute } from 'astro';
import { audits } from './site.ts';

export const getStaticPaths = () => (audits ? [{ params: { list: audits.list.name } }] : []);
export const GET: APIRoute = () => new Response(audits?.list.body, { headers: { 'content-type': 'application/json' } });
