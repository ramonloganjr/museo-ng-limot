import type { AmountValue, SourceRef } from '../data/schema.ts';
import type { Lang } from './text.ts';

const MONTHS = {
  fil: ['Enero', 'Pebrero', 'Marso', 'Abril', 'Mayo', 'Hunyo', 'Hulyo', 'Agosto', 'Setyembre', 'Oktubre', 'Nobyembre', 'Disyembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** Shows only the parts the record has. "2011" stays "2011". */
export function formatDate(date: string, lang: Lang): string {
  const [y, m, d] = date.split('-');
  if (!m) return y!;
  const month = MONTHS[lang][Number(m) - 1]!;
  return d ? `${month} ${Number(d)}, ${y}` : `${month} ${y}`;
}

export const formatNumber = (n: number): string => n.toLocaleString('en-PH');
export const peso = (n: number): string => `₱${formatNumber(n)}`;

export function pesoShort(n: number, lang: Lang): string {
  const unit = (size: number, fil: string, en: string) => `₱${Number((n / size).toFixed(1)).toLocaleString('en-PH')} ${lang === 'fil' ? fil : en}`;
  if (n >= 1e9) return unit(1e9, 'bilyon', 'billion');
  if (n >= 1e6) return unit(1e6, 'milyon', 'million');
  return peso(n);
}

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
