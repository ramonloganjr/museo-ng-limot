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

/** One item for "Magkano Dapat?". The price paid must come from an audit, and the fair price from an official document. */
export const PriceCheck = z
  .strictObject({
    id: Id,
    isSample: z.boolean(),
    caseId: Id,
    /** With its unit, such as "one sack of cement". */
    item: Text,
    date: LooseDate,
    paid: Pesos,
    paidRefs: Refs,
    fair: Pesos,
    fairRefs: Refs,
    /** Right end of the measuring tape. Round, and chosen so that it does not give the answer away. */
    scaleMax: Pesos,
    note: Text,
  })
  .refine((p) => p.scaleMax > Math.max(p.paid, p.fair), 'scaleMax must be longer than both prices');
export type PriceCheck = z.infer<typeof PriceCheck>;

/**
 * "Hall of Courage". What someone did, and the work itself as a count that can be drawn.
 * Rule 7 lets the museum name only officials and people formally charged, so a private person has no name field at all.
 */
export const DEED_MARKS = ['chair', 'page', 'box', 'card'] as const;
export const Deed = z
  .strictObject({
    id: Id,
    isSample: z.boolean(),
    caseId: Id,
    role: z.enum(['whistleblower', 'auditor', 'reporter']),
    who: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('public-official'), name: z.string().min(1), office: Text }),
      /** `agreedOn`: the day this person agreed in writing to be described here. The letter itself is never published. */
      z.strictObject({ kind: z.literal('private'), called: Text, agreedOn: Day }),
    ]),
    /** One word, printed as wide as the page. */
    verb: z.strictObject({ fil: z.string().regex(/^\p{Lu}\p{Ll}{2,13}$/u), en: z.string().regex(/^\p{Lu}\p{Ll}{2,13}$/u) }),
    did: Text,
    story: z.array(Text).min(1).max(3),
    cost: Text.nullable(),
    drawing: z.strictObject({ mark: z.enum(DEED_MARKS), whole: z.number().int().positive(), part: z.number().int().nonnegative(), per: z.number().int().positive(), caption: Text }),
    /** Required when the best source is testimony or reporting. */
    attribution: Text.nullable(),
    sourceRefs: Refs,
  })
  .refine((d) => d.drawing.part <= d.drawing.whole, 'part cannot be larger than whole')
  .refine((d) => d.drawing.whole / d.drawing.per <= 600, 'Draw at most 600 marks. Let one mark stand for more');
export type Deed = z.infer<typeof Deed>;

/** One file per case. A reviewer approves the whole file at one exact hash. */
export const CaseFile = z.strictObject({
  case: Case,
  people: z.array(Person),
  charges: z.array(Charge),
  outcomes: z.array(Outcome),
  amounts: z.array(Amount),
  claims: z.array(Claim),
  prices: z.array(PriceCheck).default([]),
  deeds: z.array(Deed).default([]),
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
        /** An item in the same case's `prices`, so the room and "Magkano Dapat?" can never disagree. */
        priceId: Id.optional(),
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

export const Trick = z
  .strictObject({
    id: Id,
    name: Text,
    plain: Text,
    /** Reads the numbers printed on the diagram, in order. It is also the diagram's text equivalent. */
    steps: z.array(Text).length(3),
    signs: z.array(Text).min(2).max(4),
    /** The question that goes with each sign, in the same order. */
    ask: z.array(Text).min(2).max(4),
  })
  .refine((t) => t.signs.length === t.ask.length, 'Every sign needs its own question');
export type Trick = z.infer<typeof Trick>;

/** "The Unbuilt Wing". What one thing costs, in which year, and who says so. */
export const UnitCosts = z.strictObject({
  id: z.literal('unit-costs'),
  isSample: z.boolean(),
  status: PublishStatus,
  lastVerified: Day,
  items: z.array(z.strictObject({ id: Id, one: Text, many: Text, pesos: Pesos, year: z.number().int(), sourceRefs: Refs })).min(1).max(4),
  sources: z.array(Source).min(1),
});
export type UnitCosts = z.infer<typeof UnitCosts>;

/** "Ikaw ang Engineer". Fiction by design, so it is labelled as a story even when every record is real. */
const Metres = z.number().min(0).max(6);
export const Story = z.strictObject({
  id: z.literal('engineer'),
  isSample: z.literal(false),
  status: PublishStatus,
  title: Text,
  lead: Text,
  planMetres: Metres,
  start: Id,
  pages: z.array(z.strictObject({
    id: Id,
    when: Text,
    title: Text,
    body: z.array(Text).min(1).max(4),
    /** Metres above the ground of the village. A river of 0 is still inside its banks. The drawing and its caption are both made from this. */
    scene: z.strictObject({ wall: Metres, steel: z.enum(['none', 'thin', 'full']), broken: z.boolean(), river: Metres, village: Metres }),
    choices: z.array(z.strictObject({ text: Text, to: Id })).max(3).default([]),
    /** Only on the last page of a path. `honest` marks an ending reached by refusing. */
    ending: z.strictObject({ meaning: Text, honest: z.boolean(), trickId: Id }).nullable().default(null),
  })).min(6),
});
export type Story = z.infer<typeof Story>;

/** "Boses ng Baha". The recording sits beside this file as `<id>.mp3`, and the hash ties the two together. */
export const Voice = z.strictObject({
  id: Id,
  isSample: z.boolean(),
  status: PublishStatus,
  order: z.number().int(),
  title: Text,
  /** A town or city. Never a street, and never a house. */
  place: Text,
  when: LooseDate,
  /** How the speaker asked to be described, such as "a teacher". Not a name: a speaker is a private person. */
  speaker: Text,
  seconds: z.number().positive().max(300),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  /** How loud each of 160 equal parts is, from 0 to 100. Measured by `npm run voice`, and drawn as the waterline. */
  levels: z.array(z.number().int().min(0).max(100)).length(160),
  /** Null only for a recording with no voice in it. */
  consent: z.strictObject({
    signedOn: Day,
    /** The signed form names each of these. */
    covers: z.strictObject({ audio: z.literal(true), transcript: z.literal(true), translation: z.literal(true) }),
    /** A child's story is not accepted. */
    adult: z.literal(true),
    /** Ask the speaker again before this day. */
    askAgainBy: Day,
    withdrawnOn: Day.nullable(),
  }).nullable(),
  /** Everything that can be heard, in order. `sound` lines describe, and `voice` lines quote. */
  transcript: z.array(z.strictObject({ at: z.number().nonnegative(), kind: z.enum(['voice', 'sound']), text: Text })).min(1),
});
export type Voice = z.infer<typeof Voice>;

/** "Palusot Bingo". General excuses, each with the question that comes after it. */
export const Palusot = z.strictObject({
  id: z.literal('palusot'),
  isSample: z.literal(false),
  status: PublishStatus,
  items: z.array(z.strictObject({ id: Id, says: Text, ask: Text })).min(16),
});
export type Palusot = z.infer<typeof Palusot>;

/** "Classroom Mode". One lesson, its quiz, and its answer key. */
export const Lesson = z
  .strictObject({
    id: Id,
    isSample: z.literal(false),
    status: PublishStatus,
    order: z.number().int(),
    title: Text,
    subject: Text,
    minutes: z.number().int().min(30).max(120),
    /** The room the class reads. When that room is withdrawn, the lesson goes with it. */
    exhibitId: Id,
    question: Text,
    goals: z.array(Text).min(2).max(4),
    needs: z.array(Text).min(1),
    steps: z.array(z.strictObject({ minutes: z.number().int().positive(), name: Text, body: z.array(Text).min(1) })).min(3),
    care: z.array(Text).min(1),
    quiz: z.array(z.strictObject({ ask: Text, options: z.array(Text).min(3).max(4), answer: z.number().int().nonnegative(), why: Text })).min(4).max(6),
    open: z.strictObject({ ask: Text, look: Text }),
  })
  .superRefine((l, ctx) => {
    const say = (message: string) => ctx.addIssue({ code: 'custom', message: `${l.id}: ${message}` });
    const sum = l.steps.reduce((n, s) => n + s.minutes, 0);
    if (sum !== l.minutes) say(`the steps take ${sum} minutes, but the lesson says ${l.minutes}`);
    l.quiz.forEach((q, i) => { if (q.answer >= q.options.length) say(`question ${i + 1} has no option ${q.answer}`); });
    if (new Set(l.quiz.map((q) => q.answer)).size < 2) say('every answer is in the same place, so the quiz gives itself away');
  });
export type Lesson = z.infer<typeof Lesson>;

export const DECLINES = ['private', 'tip', 'script', 'ranking', 'accuse', 'opinion', 'advice', 'person', 'which-person', 'not-linked', 'not-covered', 'empty'] as const;
export type Decline = (typeof DECLINES)[number];
/** "Tanong sa Museo". Sentences it may repeat from pages without records, and the test it must pass before it exists. */
export const Tanong = z.strictObject({
  id: z.literal('tanong'),
  isSample: z.boolean(),
  status: PublishStatus,
  /** `say` must be printed, word for word, on the page at `path`. The build checks. `words` are what people call it. */
  notes: z.array(z.strictObject({ id: Id, path: z.string().regex(/^\/.*\/$/), title: Text, words: z.array(z.string().min(2)).min(1), say: z.array(Text).min(1) })),
  questions: z.array(z.union([
    /** `from`: the cards the answer must be. `show`: printed on that language's page as an example. */
    z.strictObject({ q: z.string().min(1), from: z.array(z.string()).min(1), show: z.enum(['fil', 'en']).optional() }),
    z.strictObject({ q: z.string().min(1), decline: z.enum(DECLINES), show: z.enum(['fil', 'en']).optional() }),
  ])),
});
export type Tanong = z.infer<typeof Tanong>;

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
