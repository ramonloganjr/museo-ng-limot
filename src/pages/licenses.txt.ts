import type { APIRoute } from 'astro';
import text from '../../THIRD-PARTY-LICENSES.txt?raw';

export const GET: APIRoute = () => new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
