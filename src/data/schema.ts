import { z } from 'zod';
import { AMOUNT_TYPES } from './terms.ts';

/** Every published sentence exists in both languages. `[[en:...]]` marks a language switch. */
export const Text = z.strictObject({ fil: z.string().min(1), en: z.string().min(1) });
export type Text = z.infer<typeof Text>;

const Id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and single hyphens');
const Day = z.iso.date();
/** Records often give only a year or a month. Never invent the missing part. */
const LooseDate = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/, 'Use YYYY, YYYY-MM, or YYYY-MM-DD');
const PublishStatus = z.enum(['draft', 'published']);

/** Highest authority first. The order is used by `rankOf`. */
export const SOURCE_TYPES = ['court-ruling-final', 'court-record', 'audit', 'official-record', 'testimony', 'reporting'] as const;

export const Source = z
  .strictObject({
    id: Id,
    isSample: z.boolean(),
    title: z.string().min(1),
    publisher: z.string().min(1),
    type: z.enum(SOURCE_TYPES),
    date: LooseDate,
    url: z.url({ protocol: /^https?$/ }).nullable(),
    archiveUrl: z.url({ protocol: /^https$/ }).nullable(),
    accessedOn: Day.nullable(),
    sha256: z.string().regex(/^[a-f0-9]{64}$/).nullable(),
    /** Why there is no archived copy, for example a copyright limit. */
    archiveException: z.string().min(1).nullable().default(null),
  })
  .superRefine((s, ctx) => {
    if (s.isSample) {
      if (s.url || s.archiveUrl) ctx.addIssue({ code: 'custom', message: `${s.id}: a sample source must not carry a link that looks real` });
      return;
    }
    if (!s.url) ctx.addIssue({ code: 'custom', message: `${s.id}: a real source needs a URL` });
    if (!s.accessedOn) ctx.addIssue({ code: 'custom', message: `${s.id}: a real source needs an access date` });
    if (!s.sha256) ctx.addIssue({ code: 'custom', message: `${s.id}: a real source needs a file hash` });
    if (!s.archiveUrl && !s.archiveException) ctx.addIssue({ code: 'custom', message: `${s.id}: add an archive URL or explain why there is none` });
  });
export type Source = z.infer<typeof Source>;

export const SourceRef = z
  .strictObject({ sourceId: Id, page: z.string().min(1).optional(), paragraph: z.string().min(1).optional() })
  .refine((r) => r.page || r.paragraph, 'Give a page or a paragraph');
export type SourceRef = z.infer<typeof SourceRef>;
const Refs = z.array(SourceRef).default([]);

export const Case = z.strictObject({
  id: Id,
  isSample: z.boolean(),
  status: PublishStatus,
  slug: Id,
  title: Text,
  summary: Text,
  era: z.string().regex(/^\d{3}0s$/, 'Use a decade, such as 2010s'),
  dateRanges: z.array(z.strictObject({ from: LooseDate, to: LooseDate.nullable() })).min(1),
  tricks: z.array(Id).min(1),
  inclusionReason: Text,
  lastVerified: Day,
  sourceRefs: Refs,
});
export type Case = z.infer<typeof Case>;

export const Person = z.strictObject({
  id: Id,
  isSample: z.boolean(),
  name: z.string().min(1),
  /** Only these two kinds may be named at all. See rule 7. */
  kind: z.enum(['public-official', 'formally-charged']),
  role: Text,
  roleDates: z.strictObject({ from: LooseDate, to: LooseDate.nullable() }),
  reply: z.strictObject({ text: Text, date: Day }).nullable(),
  sourceRefs: Refs,
});
export type Person = z.infer<typeof Person>;

export const Charge = z.strictObject({
  id: Id,
  isSample: z.boolean(),
  caseId: Id,
  personId: Id,
  offense: Text,
  /** `complaint`: accused, nothing filed in court yet. `filed`: an Information is in court. */
  stage: z.enum(['complaint', 'filed']),
  court: z.string().min(1),
  docket: z.string().min(1),
  filingDate: Day,
  sourceRefs: Refs,
});
export type Charge = z.infer<typeof Charge>;

export const Outcome = z
  .strictObject({
    id: Id,
    isSample: z.boolean(),
    chargeId: Id,
    result: z.enum(['convicted', 'acquitted', 'dismissed']),
    date: Day,
    finality: z.enum(['final', 'not-final']),
    finalOn: Day.nullable(),
    appeal: z.enum(['none', 'period-open', 'pending', 'resolved']),
    court: z.string().min(1),
    sourceRefs: Refs,
  })
  .superRefine((o, ctx) => {
    const say = (message: string) => ctx.addIssue({ code: 'custom', message: `${o.id}: ${message}` });
    if (o.finality === 'final') {
      if (!o.finalOn) say('a final outcome needs the date it became final');
      else if (o.finalOn < o.date) say('it cannot become final before it was decided');
      if (o.appeal === 'pending' || o.appeal === 'period-open') say('a decision that can still be appealed is not final');
    } else if (o.finalOn) say('a decision that is not final has no finality date');
  });
export type Outcome = z.infer<typeof Outcome>;

const Pesos = z.number().int().positive();
export const AmountValue = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('exact'), pesos: Pesos }),
  z.strictObject({ kind: z.literal('range'), min: Pesos, max: Pesos }).refine((r) => r.min < r.max, 'min must be below max'),
  z.strictObject({ kind: z.literal('unknown') }),
]);
export type AmountValue = z.infer<typeof AmountValue>;

export { AMOUNT_TYPES, type AmountType } from './terms.ts';

export const Amount = z.strictObject({
  id: Id,
  isSample: z.boolean(),
  caseId: Id,
  label: Text,
  value: AmountValue,
  currency: z.literal('PHP'),
  type: z.enum(AMOUNT_TYPES),
  date: LooseDate,
  /** Records in one group describe the same money. Only the primary one is ever added up. */
  overlapGroup: Id.nullable(),
  countInTotals: z.boolean(),
  sourceRefs: Refs,
});
export type Amount = z.infer<typeof Amount>;

export const Claim = z.strictObject({
  id: Id,
  isSample: z.boolean(),
  caseId: Id,
  statement: Text,
  /** Required when the best source is testimony or reporting. */
  attribution: Text.nullable(),
  sourceRefs: Refs,
});
export type Claim = z.infer<typeof Claim>;

/** One file per case. A reviewer approves the whole file at one exact hash. */
export const CaseFile = z.strictObject({
  case: Case,
  people: z.array(Person),
  charges: z.array(Charge),
  outcomes: z.array(Outcome),
  amounts: z.array(Amount),
  claims: z.array(Claim),
  sources: z.array(Source),
});
export type CaseFile = z.infer<typeof CaseFile>;

export const SCENE_IDS = ['piso', 'pirma', 'ruta', 'ngo', 'resibo', 'bukid', 'hukuman'] as const;
export type SceneId = (typeof SCENE_IDS)[number];

export const Room = z.strictObject({
  id: Id,
  isSample: z.boolean(),
  status: PublishStatus,
  caseId: Id,
  title: Text,
  lead: Text,
  lastVerified: Day,
  journey: z.strictObject({
    totalAmountId: Id,
    stops: z.array(z.strictObject({ id: Id, office: Text, amountId: Id, note: Text })).min(2),
    arrived: z.strictObject({ office: Text, amountId: Id, note: Text }),
  }),
  scenes: z
    .array(
      z.strictObject({
        id: z.enum(SCENE_IDS),
        title: Text,
        body: z.array(Text).min(1),
        plain: Text,
        claimIds: z.array(Id).min(1),
        details: z.array(Text).default([]),
        /** Figures a drawing is built from, so the drawing can never disagree with the text. */
        count: z.strictObject({ part: z.number().int().nonnegative(), whole: z.number().int().positive(), unit: Text }).optional(),
        price: z.strictObject({ item: Text, billed: Pesos, market: Pesos }).optional(),
      }),
    )
    .min(6)
    .max(8),
});
export type Room = z.infer<typeof Room>;

export const Lobby = z.strictObject({
  id: z.literal('lobby'),
  isSample: z.boolean(),
  status: PublishStatus,
  roomId: Id,
  claimId: Id,
  /** The one sentence a visitor should be able to repeat. */
  fact: Text,
  context: Text,
});
export type Lobby = z.infer<typeof Lobby>;

export const Trick = z.strictObject({ id: Id, name: Text, plain: Text, signs: z.array(Text).min(2).max(4) });
export type Trick = z.infer<typeof Trick>;

export const Review = z.strictObject({
  /** A key printed by `npm run review:hash`, such as `case:<id>`, `room:<id>`, `memo:<name>`, or `channels`. */
  record: z.string().min(1),
  recordHash: z.string().regex(/^[a-f0-9]{64}$/),
  reviewer: z.string().min(1),
  date: Day,
  decision: z.enum(['approve', 'request-changes']),
  note: z.string().optional(),
});
export type Review = z.infer<typeof Review>;

export const Correction = z.strictObject({
  id: Id,
  isSample: z.boolean(),
  record: z.string().min(1),
  path: z.string().startsWith('/'),
  oldText: Text,
  newText: Text,
  reason: Text,
  date: Day,
});
export type Correction = z.infer<typeof Correction>;

export const Channel = z.strictObject({
  id: Id,
  office: z.string().min(1),
  action: Text,
  steps: z.array(Text).min(1),
  minutes: z.number().int().positive().max(5),
  url: z.url({ protocol: /^https$/ }),
  verifiedOn: Day,
});
export type Channel = z.infer<typeof Channel>;

export const Museum = z.strictObject({
  /** Where a named person sends a reply. Null until a real, monitored address exists. A production build refuses null. */
  replyEmail: z.email().nullable(),
  dataset: z.strictObject({ version: z.string().regex(/^\d+\.\d+\.\d+$/), changes: Text, /** For example "CC BY 4.0". Null until the owner chooses one. The data page says so. */ license: z.string().min(1).nullable() }),
});
export type Museum = z.infer<typeof Museum>;

export const Cpi = z.strictObject({
  publisher: z.string(),
  series: z.string(),
  baseYear: z.number().int(),
  baseValue: z.number(),
  accessedOn: Day,
  tables: z.array(z.strictObject({ id: z.string(), url: z.url(), title: z.string(), sha256: z.string() })),
  values: z.record(z.string().regex(/^\d{4}$/), z.number().positive()),
});
export type Cpi = z.infer<typeof Cpi>;
