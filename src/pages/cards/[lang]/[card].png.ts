import type { APIRoute } from 'astro';
import { cardNames, cardPng, LANGS, warm } from '../../../cards/draw.ts';
import type { Lang } from '../../../i18n/text.ts';
export const getStaticPaths = async () => {
  await warm();
  return LANGS.flatMap((lang) => cardNames().map((card) => ({ params: { lang, card } })));
};
export const GET: APIRoute = ({ params }) => new Response(cardPng(params['card']!, params['lang'] as Lang));
