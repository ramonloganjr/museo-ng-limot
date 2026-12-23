/** The words of an audit opinion. The official term first, because that is what the report prints, then what it means. */
import type { AuditState } from '../data/audits.ts';
import type { Text } from '../data/schema.ts';

const term = (word: string): Text => ({ fil: `[[en:${word}]]`, en: word });
/** `mark` is the letter on the small tile. Colour never works alone, so every tile can be read in black and white. */
export const OPINION: Record<AuditState, { mark: string; word: Text }> = {
  unmodified: { mark: 'U', word: term('Unmodified') },
  qualified: { mark: 'Q', word: term('Qualified') },
  adverse: { mark: 'A', word: term('Adverse') },
  disclaimer: { mark: 'D', word: term('Disclaimer') },
  none: { mark: '-', word: { fil: 'Walang opinyon', en: 'No opinion' } },
  held: { mark: '?', word: { fil: 'Hindi nagtugma', en: 'Not matched' } },
  missing: { mark: '', word: { fil: 'Hindi nakita', en: 'Not found' } },
};
