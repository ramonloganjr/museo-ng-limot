import type { APIRoute } from 'astro';
import { official } from '../art/logo.ts';
export const GET: APIRoute = () => new Response(official('icon'));
