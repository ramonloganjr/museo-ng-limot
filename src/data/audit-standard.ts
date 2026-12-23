/** What each opinion means, in our own plain words, after the standard that auditors follow. */
import type { AuditState } from './audits.ts';
import type { Text } from './schema.ts';

export const STANDARD = {
  title: 'ISA 705 (Revised), Modifications to the Opinion in the Independent Auditor\'s Report',
  publisher: 'International Federation of Accountants (IFAC)',
  url: 'https://www.ifac.org/_flysystem/azure-private/publications/files/ISA-705-Revised_0.pdf',
  paragraphs: '5, 7, 8, 9',
  openedOn: '2026-12-23',
  sha256: '3517bbe5134a86739131b2424dba13e9c5b9781cd9276d71676ac6376ead9bfc',
};
/** Printed on the page of the opinions, and repeated by Tanong sa Museo. Kept once, so both always say the same. */
export const BOOKS = {
  every: { fil: 'Taon-taon, sinusuri ng COA ang mga libro ng bawat lalawigan, lungsod, at bayan.', en: 'Every year, COA checks the books of each province, city, and town.' },
  about: { fil: 'Tungkol sa mga libro ito, hindi sa tao.', en: 'It is about the books, not about a person.' },
  proves: { fil: 'Hindi ito hatol na may korapsyon. Hindi rin patunay ang Unmodified na wala.', en: 'It is not a finding of corruption, and Unmodified does not prove there was none.' },
} satisfies Record<string, Text>;
export const MEANS: Record<AuditState, Text> = {
  unmodified: { fil: 'Tama ang mga libro sa lahat ng mahalagang bagay.', en: 'The books are right in everything that matters.' },
  qualified: { fil: 'Tama ang mga libro, maliban sa mga bahaging itinuro ng auditor.', en: 'The books are right, except for the parts the auditor points out.' },
  adverse: { fil: 'Mali ang mga libro, at laganap ang mali.', en: 'The books are wrong, and the errors run all through them.' },
  disclaimer: { fil: 'Kulang ang ebidensiya, kaya hindi makapagbigay ng opinyon ang auditor.', en: 'There was not enough evidence, so the auditor could not give an opinion.' },
  none: { fil: 'Sinasabi ng ulat na walang ibinigay na opinyon.', en: 'The report says that no opinion was given.' },
  held: { fil: 'Hindi nagtugma ang dalawang pagbasa, kaya walang ipinapakita. Tingnan ang mismong pahina.', en: 'The two readings did not match, so nothing is shown. Look at the page itself.' },
  missing: { fil: 'Walang nakitang opinyon sa ulat. Minsan, blangko ang hanay ng lugar.', en: 'No opinion was found in the report. Sometimes a place\'s row is left blank.' },
};
