import type { AmountValue, SourceRef } from '../data/schema.ts';
import type { Lang } from './text.ts';

const MONTHS = {
  fil: ['Enero', 'Pebrero', 'Marso', 'Abril', 'Mayo', 'Hunyo', 'Hulyo', 'Agosto', 'Setyembre', 'Oktubre', 'Nobyembre', 'Disyembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

export const monthName = (date: string, lang: Lang): string => MONTHS[lang][Number(date.slice(5, 7)) - 1]!;

/** Shows only the parts the record has. "2011" stays "2011". */
export function formatDate(date: string, lang: Lang): string {
  const [y, m, d] = date.split('-');
  if (!m) return y!;
  const month = monthName(date, lang);
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}

export const formatNumber = (n: number): string => n.toLocaleString('en-PH');
/** English only. Filipino counts need no plural: "1 kaso", "6 kaso". */
export const plural = (n: number, one: string, many = `${one}s`): string => (n === 1 ? one : many);
export const howMany = (n: number, one: string, many?: string): string => `${formatNumber(n)} ${plural(n, one, many)}`;
export const peso = (n: number): string => `₱${formatNumber(n)}`;
/** The size of a download. Rounded up, so a file is never larger than it says. */
export const fileSize = (bytes: number): string => (bytes > 999 * 1024 ? `${(Math.ceil(bytes / 104857.6) / 10).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`);

export const between = (min: string, max: string, lang: Lang): string => (min === max ? min : `${min} ${lang === 'fil' ? 'hanggang' : 'to'} ${max}`);

export function formatAmount(v: AmountValue, lang: Lang): string {
  if (v.kind === 'unknown') return lang === 'fil' ? 'Hindi alam' : 'Unknown';
  return v.kind === 'exact' ? peso(v.pesos) : between(peso(v.min), peso(v.max), lang);
}

/** Centavos of one peso, as a price: 0.11 becomes ₱0.11. */
export const share = (part: number): string => `₱${part.toFixed(2)}`;

export function formatRef(r: SourceRef, lang: Lang): string {
  const page = r.page ? `${lang === 'fil' ? 'pahina' : /\D/.test(r.page) ? 'pages' : 'page'} ${lang === 'en' ? r.page.replace('hanggang', 'to') : r.page}` : '';
  const para = r.paragraph ? `${lang === 'fil' ? 'talata' : 'paragraph'} ${r.paragraph}` : '';
  return [page, para].filter(Boolean).join(', ');
}
