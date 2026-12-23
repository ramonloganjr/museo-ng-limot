import type { AmountType, Deed, Source } from '../data/schema.ts';
import { LEGAL_STATUSES, type LegalStatus } from '../data/legal.ts';
import type { Lang } from './text.ts';

const dict = {
  siteName: { fil: 'Museo ng Limot', en: 'Museo ng Limot' },
  siteLine: { fil: 'Museo ng dokumentadong korapsyon sa Pilipinas', en: 'A museum of documented corruption in the Philippines' },
  skip: { fil: 'Lumaktaw sa nilalaman', en: 'Skip to content' },
  sampleShort: { fil: 'SAMPLE DATA', en: 'SAMPLE DATA' },
  sampleLong: { fil: 'Kathang-isip ang lahat dito.', en: 'Everything here is fictional.' },
  realShort: { fil: 'TOTOONG REKORD', en: 'REAL RECORDS' },
  realLong: { fil: 'Galing sa mga ulat ng COA ang lahat dito.', en: 'Everything here comes from COA reports.' },
  otherLang: { fil: 'English', en: 'Filipino' },
  lite: { fil: 'Lite', en: 'Lite' },
  liteHint: { fil: 'Tipid sa data: walang galaw, walang dagdag na larawan', en: 'Saves data: no motion, no extra images' },
  look: { fil: 'Itsura', en: 'Appearance' },
  lookAuto: { fil: 'Auto', en: 'System' },
  lookAutoMore: { fil: 'Sunod sa device mo', en: 'Follows your device' },
  lookLight: { fil: 'Light', en: 'Light' },
  lookDark: { fil: 'Dark', en: 'Dark' },
  navLabel: { fil: 'Pangunahing menu', en: 'Main menu' },
  allRooms: { fil: 'Mga silid', en: 'Rooms' },
  navRoom: { fil: 'Silid', en: 'Rooms' },
  navLife: { fil: 'Panahon', en: 'Lifetime' },
  navClock: { fil: 'Orasan', en: 'Clock' },
  navTricks: { fil: 'Paraan', en: 'Tricks' },
  navMethod: { fil: 'Metodo', en: 'Method' },
  search: { fil: 'Hanapin', en: 'Search' },
  scope: { fil: 'Piling dokumentadong kaso lang ang nasa museo. Hindi nito sinusukat ang lahat ng korapsyon.', en: 'The museum covers selected documented cases. It does not measure all corruption.' },
  contentDate: { fil: 'Petsa ng nilalaman', en: 'Content date' },
  offline: { fil: 'Offline ka. Ang binabasa mo ay mula noong', en: 'You are offline. You are reading the version from' },
  updated: { fil: 'May bagong bersiyon ang pahinang ito.', en: 'This page has a newer version.' },
  reload: { fil: 'Buksan ang bago', en: 'Open the new one' },
  sources: { fil: 'Mga pinagmulan', en: 'Sources' },
  plainLabel: { fil: 'Sa madaling salita', en: 'In plain words' },
  verified: { fil: 'Huling sinuri', en: 'Last verified' },
  stale: { fil: 'Luma na: mahigit 90 araw nang hindi nasusuri', en: 'Stale: not checked for more than 90 days' },
  final: { fil: 'Pinal na', en: 'Final' },
  notFinal: { fil: 'Hindi pa pinal', en: 'Not final' },
  onAppeal: { fil: 'Hindi pa pinal: may apela', en: 'Not final: on appeal' },
  appealOpen: { fil: 'Hindi pa pinal: puwede pang iapela', en: 'Not final: can still be appealed' },
  pending: { fil: 'Wala pang desisyon', en: 'No decision yet' },
  of: { fil: 'sa', en: 'of' },
  placeholderArt: { fil: 'Pansamantalang guhit. Hinihintay ang ilustrador.', en: 'Placeholder drawing. Waiting for an illustrator.' },
  noLink: { fil: 'Kathang-isip na dokumento, kaya walang link.', en: 'Fictional document, so there is no link.' },
  archive: { fil: 'Naka-archive na kopya', en: 'Archived copy' },
  opened: { fil: 'Binuksan namin noong', en: 'We opened it on' },
} satisfies Record<string, Record<Lang, string>>;

export type UiKey = keyof typeof dict;
export const ui = (lang: Lang) => (key: UiKey): string => dict[key][lang];

/** Everyday word first, then the exact legal term. Both always appear. */
export const STATUS: Record<LegalStatus, { word: Record<Lang, string>; term: Record<Lang, string> }> = {
  accused: { word: { fil: 'Inaakusahan', en: 'Accused' }, term: { fil: '[[en:Complaint only]]. Wala pa sa hukuman.', en: 'Complaint only. Not yet in court.' } },
  charged: { word: { fil: 'Kinasuhan', en: 'Charged' }, term: { fil: '[[en:Information filed]]. Nasa hukuman na.', en: 'Information filed in court.' } },
  convicted: { word: { fil: 'Nahatulan', en: 'Convicted' }, term: { fil: '[[en:Convicted: found guilty.]]', en: 'Found guilty.' } },
  acquitted: { word: { fil: 'Napawalang-sala', en: 'Acquitted' }, term: { fil: '[[en:Acquitted: found not guilty.]]', en: 'Found not guilty.' } },
  dismissed: { word: { fil: 'Ibinasura ang kaso', en: 'Case dismissed' }, term: { fil: '[[en:Dismissed.]] Walang hatol na ibinaba.', en: 'Ended without a verdict.' } },
};

/** For a running count of one person's charges, as in "3 charge: 1 nahatulan, 2 napawalang-sala". */
export const TALLY: Record<LegalStatus, Record<Lang, string>> = {
  accused: { fil: 'reklamo pa lang', en: 'complaint only' },
  charged: { fil: 'wala pang desisyon', en: 'with no decision yet' },
  convicted: { fil: 'nahatulan', en: 'convicted' },
  acquitted: { fil: 'napawalang-sala', en: 'acquitted' },
  dismissed: { fil: 'ibinasura', en: 'dismissed' },
};

/** "3 charge: 1 nahatulan, 2 napawalang-sala." Every kind of result is listed, always in the same order. */
export function tally(statuses: LegalStatus[], lang: Lang): string {
  const parts = LEGAL_STATUSES.map((s) => ({ s, n: statuses.filter((x) => x === s).length })).filter((x) => x.n).map((x) => (statuses.length === 1 ? TALLY[x.s][lang] : `${x.n} ${TALLY[x.s][lang]}`));
  return `${statuses.length} ${lang === 'en' && statuses.length > 1 ? 'charges' : 'charge'}: ${parts.join(', ')}.`;
}

/** What a person did for the record. Not a legal status, so it never becomes a stamp. */
export const ROLE: Record<Deed['role'], Record<Lang, string>> = {
  whistleblower: { fil: 'Saksi mula sa loob', en: 'Whistleblower' },
  auditor: { fil: 'Awditor', en: 'Auditor' },
  reporter: { fil: 'Mamamahayag', en: 'Reporter' },
};

export const AMOUNT: Record<AmountType, { word: Record<Lang, string>; means: Record<Lang, string> }> = {
  alleged: { word: { fil: 'Paratang', en: 'Alleged' }, means: { fil: 'Sinabi sa reklamo o testimonya. Hindi pa napapatunayan.', en: 'Stated in a complaint or testimony. Not proven.' } },
  audited: { word: { fil: 'Ayon sa audit', en: 'Audited' }, means: { fil: 'Nasa opisyal na ulat ng awditor.', en: 'Found in an official audit report.' } },
  charged: { word: { fil: 'Nakasaad sa kaso', en: 'Charged' }, means: { fil: 'Halagang isinulat sa kasong isinampa sa hukuman.', en: 'Written in the charge filed in court.' } },
  'court-established': { word: { fil: 'Pinagtibay ng hukuman', en: 'Established by a court' }, means: { fil: 'Nasa desisyon ng hukuman.', en: 'Found in a court decision.' } },
};

export const SOURCE_TYPE: Record<Source['type'], Record<Lang, string>> = {
  'court-ruling-final': { fil: 'Pinal na desisyon ng hukuman', en: 'Final court ruling' },
  'court-record': { fil: 'Rekord ng hukuman', en: 'Court record' },
  audit: { fil: 'Opisyal na audit', en: 'Official audit' },
  'official-record': { fil: 'Opisyal na rekord', en: 'Official record' },
  testimony: { fil: 'Sinumpaang testimonya', en: 'Sworn testimony' },
  reporting: { fil: 'Balita', en: 'News report' },
};
