/**
 * Every icon on the site, from one set: Lucide (https://lucide.dev, ISC licence).
 * Pages ask for an icon by what it means here, so a meaning always has the same picture.
 * They are written into the HTML when the site is built. No icon code reaches a phone.
 */
import {
  Archive, ArrowRight, ArrowUpFromLine, ArrowUpRight, AudioLines, Award, BookOpen, CalendarDays, CalendarFold, Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, ClipboardCheck, Clock, Coins,
  Calculator, Database, Download, DraftingCompass, Eraser, FileCheck, FileText, FileX, FolderX, ListChecks, GraduationCap, Grid3x3, HardHat, Hourglass, Info, Landmark, Lightbulb, Link2, Lock, Mail, MapPinned, MessageCircleQuestionMark,
  MessageSquareReply, Moon, PencilLine,
  MessageSquareText, Play, Printer, ReceiptText, RotateCcw, Scale, Search, Share2, ShieldCheck, Shuffle, Sun, SunMoon, TriangleAlert, UsersRound, VenetianMask, WifiOff,
  type IconNode,
} from 'lucide';

export const ICONS = {
  // Places in the museum.
  room: Landmark, life: CalendarDays, clock: Clock, tricks: VenetianMask, method: ClipboardCheck, search: Search,
  // Rooms, by the id each one has in src/data/site.ts.
  'pork-barrel': Coins, 'hindi-naitayo': DraftingCompass, magkano: ReceiptText, engineer: HardHat, nasaan: UsersRound, panahon: CalendarDays, orasan: Clock,
  boses: AudioLines, tapang: Award, wrapped: CalendarFold, bingo: Grid3x3, klase: GraduationCap, tanong: MessageCircleQuestionMark, bayan: MapPinned,
  // Method memos, by the name each one has in its address.
  pagpili: ListChecks, halaga: Calculator, pagwawasto: PencilLine, sagot: MessageSquareReply, datos: Database, privacy: ShieldCheck,
  // Legal statuses. Five different outlines, always beside the word.
  accused: MessageSquareText, charged: FileText, convicted: Scale, acquitted: CircleCheck, dismissed: FileX,
  final: Lock, appeal: ArrowUpFromLine, pending: Hourglass,
  // Appearance.
  auto: SunMoon, light: Sun, dark: Moon,
  // Actions and signs.
  open: ChevronDown, back: ChevronLeft, next: ChevronRight, forward: ArrowRight, out: ArrowUpRight, save: Download, print: Printer, share: Share2, again: RotateCcw, play: Play, shuffle: Shuffle, erase: Eraser,
  document: FileText, record: FileCheck, book: BookOpen, archive: Archive, link: Link2, mail: Mail, plain: Lightbulb, info: Info, warning: TriangleAlert, offline: WifiOff, missing: FolderX, right: Check, private: ShieldCheck,
} satisfies Record<string, IconNode>;
export type IconName = keyof typeof ICONS;
export const isIcon = (name: string): name is IconName => name in ICONS;

/** The drawing alone, for a place that is already an <svg>. */
export const strokes = (name: IconName): string => ICONS[name].map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
