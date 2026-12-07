import type { CVData, PersonalInfo } from './types/cv';

export const PRESENT = 'Present';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LONG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export type MonthStyle = 'short' | 'long';

/**
 * Formats "YYYY-MM" / "YYYY-MM-DD" as "Mar 2020" (or "March 2020" with the long style).
 * Parsed manually: `new Date('2020-03')` is UTC and shifts the month in western time zones.
 */
export function formatDate(value: string | undefined, monthStyle: MonthStyle = 'short'): string {
  if (!value) return '';
  if (value === PRESENT) return PRESENT;

  const match = /^(\d{4})-(\d{2})/.exec(value);
  if (!match) return value;

  const month = (monthStyle === 'long' ? LONG_MONTHS : MONTHS)[Number(match[2]) - 1];
  return month ? `${month} ${match[1]}` : value;
}

export function formatDateRange(
  start: string | undefined,
  end: string | undefined,
  monthStyle: MonthStyle = 'short',
  separator = ' – ',
): string {
  return [formatDate(start, monthStyle), formatDate(end, monthStyle)].filter(Boolean).join(separator);
}

/** Normalizes "YYYY-MM-DD" to the "YYYY-MM" format used by <input type="month">. */
export function toMonthValue(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.slice(0, 7) : value;
}

export interface ContactItem {
  text: string;
  href?: string;
}

const stripProtocol = (url: string) => url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

/** Accepts a LinkedIn handle or any profile URL and returns the bare handle. */
export function linkedinHandle(value: string): string {
  const trimmed = value.trim();
  const fromUrl = /linkedin\.com\/in\/([^/?#]+)/i.exec(trimmed);
  return (fromUrl ? fromUrl[1] : trimmed).replace(/^@/, '').replace(/\/$/, '');
}

/** Accepts "@user", "user" or a t.me link and returns the bare username. */
export function telegramHandle(value: string): string {
  const trimmed = value.trim();
  const fromUrl = /t\.me\/([^/?#]+)/i.exec(trimmed);
  return (fromUrl ? fromUrl[1] : trimmed).replace(/^@/, '');
}

export function buildContactItems(info: PersonalInfo): ContactItem[] {
  const items: ContactItem[] = [];

  const location = [info.city, info.country].map((s) => s?.trim()).filter(Boolean).join(', ');
  if (location) items.push({ text: location });

  if (info.phone?.trim()) {
    items.push({ text: info.phone.trim(), href: `tel:${info.phone.replace(/[^0-9+]/g, '')}` });
  }

  if (info.email?.trim()) {
    items.push({ text: info.email.trim(), href: `mailto:${info.email.trim()}` });
  }

  if (info.linkedin?.trim()) {
    const handle = linkedinHandle(info.linkedin);
    items.push({ text: `linkedin.com/in/${handle}`, href: `https://www.linkedin.com/in/${handle}/` });
  }

  if (info.telegram?.trim()) {
    const handle = telegramHandle(info.telegram);
    items.push({ text: `t.me/${handle}`, href: `https://t.me/${handle}` });
  }

  if (info.website?.trim()) {
    const site = info.website.trim();
    items.push({ text: stripProtocol(site), href: /^https?:\/\//i.test(site) ? site : `https://${site}` });
  }

  return items;
}

export type MarkdownLine =
  | { type: 'listItem'; content: string }
  | { type: 'paragraph'; content: string }
  | { type: 'break' };

/** Minimal line-based Markdown: "- item" / "* item" lists, paragraphs and blank-line breaks. */
export function parseMarkdownLines(text: string): MarkdownLine[] {
  if (!text) return [];

  return text.split('\n').map((line): MarkdownLine => {
    const trimmed = line.trim();
    if (trimmed === '') return { type: 'break' };
    if (/^[-*]\s+/.test(trimmed)) return { type: 'listItem', content: trimmed.replace(/^[-*]\s+/, '') };
    return { type: 'paragraph', content: trimmed };
  });
}

export interface InlineSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

/** Splits text into plain / **bold** / *italic* segments. */
export function parseInline(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  const pattern = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) segments.push({ text: text.slice(lastIndex, match.index) });
    segments.push(match[1] !== undefined ? { text: match[1], bold: true } : { text: match[2], italic: true });
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) segments.push({ text: text.slice(lastIndex) });
  return segments;
}

/** e.g. "john_smith_cv_2026-01-02.pdf" or "john_smith_cover_letter_2026-01-02.pdf" */
export function buildFilename(
  data: CVData,
  extension: string,
  now = new Date(),
  kind: 'cv' | 'cover_letter' = 'cv',
): string {
  const name = [data.personalInfo.firstName, data.personalInfo.lastName]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join('_')
    .replace(/[^\p{L}\p{N}_-]+/gu, '_')
    .toLowerCase();
  const date = now.toISOString().slice(0, 10);
  return `${name || 'resume'}_${kind}_${date}.${extension}`;
}

/** Letter date line, e.g. "December 4, 2026". */
export function formatLetterDate(date: Date): string {
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(date);
}
