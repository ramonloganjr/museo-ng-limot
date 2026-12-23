import type { Text } from '../data/schema.ts';

export type Lang = 'fil' | 'en';
export const LANGS: Lang[] = ['fil', 'en'];
export type Segment = { text: string; lang: Lang | null };

const MARK = /\[\[(fil|en):(.+?)\]\]/g;

/** Splits "Ang [[en:pork barrel]]" so each language switch can carry its own lang attribute. */
export function segments(text: string): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), lang: null });
    out.push({ text: m[2]!, lang: m[1] as Lang });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), lang: null });
  return out;
}
/** Where a line may break inside "Complaint/Case" or a case number such as "ABC-0140": after the mark, never in the middle of a word or a number. */
export const pieces = (text: string): string[] => text.split(/(?<=\p{L}\/)(?=\p{L})|(?<=[\p{L}\p{N}]-)(?=\p{N})/u);
export const plain = (text: string): string => text.replace(MARK, '$2');
export const pick = (text: Text, lang: Lang): string => text[lang];

/** Same path in both languages. English adds a prefix. */
export const href = (path: string, lang: Lang): string => (lang === 'en' ? `/en${path}` : path);
/** For `[...lang]` routes. */
export const langPaths = () => LANGS.map((lang) => ({ params: { lang: lang === 'en' ? 'en' : undefined }, props: { lang } }));
