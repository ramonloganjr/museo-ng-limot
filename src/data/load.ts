import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { z } from 'zod';
import { recordHash, sha256 } from './hash.ts';
import { Audits, CaseFile, Channel, Correction, Cpi, Lesson, Lobby, Museum, Palusot, Review, Room, Story, Tanong, Trick, UnitCosts, Voice } from './schema.ts';

export type Unit = { key: string; file: string; isSample: boolean; status: 'draft' | 'published'; hash: string };

export type Content = {
  files: CaseFile[];
  rooms: Room[];
  lobby: Lobby;
  tricks: Trick[];
  channels: Channel[];
  unitCosts: UnitCosts;
  story: Story;
  /** `file` is where the recording is, and `found` is the hash of what is really there. Null when nothing is. */
  voices: (Voice & { file: string; found: string | null })[];
  palusot: Palusot;
  lessons: Lesson[];
  tanong: Tanong;
  corrections: Correction[];
  reviews: Review[];
  cpi: Cpi;
  audits: Audits;
  museum: Museum;
  /** Everything that needs two approvals before it can be released. */
  units: Unit[];
};

/** Astro always reads the memos from here, so the hash is always taken from here too. */
export const METHOD = './content/method';
export const contentRoot = () => resolve(process.env['MUSEO_CONTENT_DIR'] ?? 'content');

function read<T extends z.ZodType>(schema: T, file: string): z.infer<T> {
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(file, 'utf8'));
  } catch (cause) {
    throw new Error(`${file} is not valid JSON`, { cause });
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new Error(`${file} does not match its schema\n${z.prettifyError(parsed.error)}`);
  return parsed.data;
}

function readFolder<T extends z.ZodType>(schema: T, folder: string): { file: string; data: z.infer<T> }[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({ file: join(folder, f), data: read(schema, join(folder, f)) }));
}

/** One entry per memo, holding both languages, so a changed word in either needs a new review. */
const memos = (): [string, Record<string, string>][] =>
  readdirSync(join(METHOD, 'fil')).filter((f) => f.endsWith('.mdx')).sort()
    .map((f) => [f.replace(/\.mdx$/, ''), Object.fromEntries(['fil', 'en'].map((l) => [l, readFileSync(join(METHOD, l, f), 'utf8').replaceAll('\r\n', '\n')]))]);

export function loadContent(root = contentRoot()): Content {
  const cases = readFolder(CaseFile, join(root, 'cases'));
  const rooms = readFolder(Room, join(root, 'rooms'));
  const lobby = read(Lobby, join(root, 'lobby.json'));
  const unit = (key: string, file: string, data: unknown, meta: { isSample: boolean; status: 'draft' | 'published' }): Unit => ({
    key, file, isSample: meta.isSample, status: meta.status, hash: recordHash(data),
  });
  const tricks = read(z.array(Trick), join(root, 'tricks.json'));
  const channels = read(z.array(Channel), join(root, 'channels.json'));
  const unitCosts = read(UnitCosts, join(root, 'unit-costs.json'));
  const story = read(Story, join(root, 'story', 'engineer.json'));
  const voices = readFolder(Voice, join(root, 'voices'));
  const palusot = read(Palusot, join(root, 'palusot.json'));
  const lessons = readFolder(Lesson, join(root, 'lessons'));
  const tanong = read(Tanong, join(root, 'tanong.json'));
  const corrections = read(z.array(Correction), join(root, 'corrections.json'));
  const museum = read(Museum, join(root, 'museum.json'));
  const cpi = read(Cpi, join(root, 'reference', 'cpi.json'));
  const audits = read(Audits, join(root, 'reference', 'audits.json'));
  const real = { isSample: false, status: 'published' } as const;
  return {
    files: cases.map((c) => c.data),
    rooms: rooms.map((r) => r.data),
    lobby,
    tricks,
    channels,
    unitCosts,
    story,
    voices: voices.map(({ data, file }) => { const mp3 = file.replace(/[^\\/]+$/, `${data.id}.mp3`); return { ...data, file: mp3, found: existsSync(mp3) ? sha256(readFileSync(mp3)) : null }; }).sort((a, b) => a.order - b.order),
    palusot,
    lessons: lessons.map((l) => l.data).sort((a, b) => a.order - b.order),
    tanong,
    corrections,
    reviews: readFolder(z.array(Review), join(root, 'reviews')).flatMap((r) => r.data),
    museum,
    cpi,
    audits,
    units: [
      ...cases.map((c) => unit(`case:${c.data.case.id}`, c.file, c.data, c.data.case)),
      ...rooms.map((r) => unit(`room:${r.data.id}`, r.file, r.data, r.data)),
      unit('lobby', join(root, 'lobby.json'), lobby, lobby),
      unit('unit-costs', join(root, 'unit-costs.json'), unitCosts, unitCosts),
      unit('story:engineer', join(root, 'story', 'engineer.json'), story, story),
      // The record holds the recording's hash, so approving one approves the other.
      ...voices.map((v) => unit(`voice:${v.data.id}`, v.file, v.data, v.data)),
      unit('palusot', join(root, 'palusot.json'), palusot, palusot),
      ...lessons.map((l) => unit(`lesson:${l.data.id}`, l.file, l.data, l.data)),
      unit('tanong', join(root, 'tanong.json'), tanong, tanong),
      // Not case records, but one changed link or address here could mislead or endanger a visitor.
      unit('tricks', join(root, 'tricks.json'), tricks, real),
      unit('channels', join(root, 'channels.json'), channels, real),
      unit('corrections', join(root, 'corrections.json'), corrections, { ...real, isSample: corrections.some((c) => c.isSample) }),
      unit('museum', join(root, 'museum.json'), museum, real),
      unit('cpi', join(root, 'reference', 'cpi.json'), cpi, real),
      unit('audits', join(root, 'reference', 'audits.json'), audits, { ...real, status: audits.status }),
      ...memos().map(([name, text]) => unit(`memo:${name}`, join(METHOD, '{fil,en}', `${name}.mdx`), text, real)),
    ],
  };
}
