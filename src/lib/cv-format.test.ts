import { describe, expect, it } from 'vitest';
import {
  buildContactItems,
  buildFilename,
  formatLetterDate,
  formatDate,
  formatDateRange,
  linkedinHandle,
  parseInline,
  parseMarkdownLines,
  telegramHandle,
  toMonthValue,
} from './cv-format';
import { defaultCVData } from './store/cv-store';

describe('formatDate', () => {
  it('formats month values without time zone shifts', () => {
    expect(formatDate('2020-03')).toBe('Mar 2020');
    expect(formatDate('2020-01-01')).toBe('Jan 2020');
  });

  it('supports long month names', () => {
    expect(formatDate('2022-09', 'long')).toBe('September 2022');
    expect(formatDateRange('2022-09', 'Present', 'long')).toBe('September 2022 – Present');
  });

  it('passes through Present, empty and free-form values', () => {
    expect(formatDate('Present')).toBe('Present');
    expect(formatDate('')).toBe('');
    expect(formatDate(undefined)).toBe('');
    expect(formatDate('Summer 2019')).toBe('Summer 2019');
  });
});

describe('formatDateRange', () => {
  it('joins both ends and skips missing ones', () => {
    expect(formatDateRange('2020-03', 'Present')).toBe('Mar 2020 – Present');
    expect(formatDateRange('2020-03', '')).toBe('Mar 2020');
    expect(formatDateRange('', '')).toBe('');
  });
});

describe('toMonthValue', () => {
  it('trims full dates to YYYY-MM', () => {
    expect(toMonthValue('2022-01-15')).toBe('2022-01');
    expect(toMonthValue('2022-01')).toBe('2022-01');
    expect(toMonthValue('Present')).toBe('Present');
  });
});

describe('social handles', () => {
  it('extracts LinkedIn handle from URL or plain input', () => {
    expect(linkedinHandle('https://www.linkedin.com/in/johndoe/')).toBe('johndoe');
    expect(linkedinHandle('linkedin.com/in/john-doe?trk=x')).toBe('john-doe');
    expect(linkedinHandle('johndoe')).toBe('johndoe');
  });

  it('extracts Telegram username', () => {
    expect(telegramHandle('@johndoe')).toBe('johndoe');
    expect(telegramHandle('https://t.me/johndoe')).toBe('johndoe');
  });
});

describe('buildContactItems', () => {
  it('builds links and skips empty fields', () => {
    const items = buildContactItems({
      firstName: 'A',
      lastName: 'B',
      position: '',
      country: 'Germany',
      city: '',
      phone: '+49 (123) 456-78',
      email: 'a@b.com',
      linkedin: 'https://linkedin.com/in/ab/',
      telegram: '@ab',
      website: 'https://www.ab.dev/',
    });

    expect(items).toEqual([
      { text: 'Germany' },
      { text: '+49 (123) 456-78', href: 'tel:+4912345678' },
      { text: 'a@b.com', href: 'mailto:a@b.com' },
      { text: 'linkedin.com/in/ab', href: 'https://www.linkedin.com/in/ab/' },
      { text: 't.me/ab', href: 'https://t.me/ab' },
      { text: 'ab.dev', href: 'https://www.ab.dev/' },
    ]);
  });
});

describe('parseMarkdownLines', () => {
  it('detects list items, paragraphs and breaks', () => {
    expect(parseMarkdownLines('**Title**\n- one\n* two\n\ntext')).toEqual([
      { type: 'paragraph', content: '**Title**' },
      { type: 'listItem', content: 'one' },
      { type: 'listItem', content: 'two' },
      { type: 'break' },
      { type: 'paragraph', content: 'text' },
    ]);
  });
});

describe('parseInline', () => {
  it('splits bold and italic segments', () => {
    expect(parseInline('a **b** *c* d')).toEqual([
      { text: 'a ' },
      { text: 'b', bold: true },
      { text: ' ' },
      { text: 'c', italic: true },
      { text: ' d' },
    ]);
  });

  it('returns plain text unchanged', () => {
    expect(parseInline('plain')).toEqual([{ text: 'plain' }]);
  });
});

describe('buildFilename', () => {
  const now = new Date('2026-01-02T10:00:00Z');

  it('uses the person name', () => {
    expect(buildFilename(defaultCVData, 'pdf', now)).toBe('john_smith_cv_2026-01-02.pdf');
  });

  it('falls back when the name is empty and keeps non-Latin letters', () => {
    const empty = { ...defaultCVData, personalInfo: { ...defaultCVData.personalInfo, firstName: '', lastName: '' } };
    expect(buildFilename(empty, 'pdf', now)).toBe('resume_cv_2026-01-02.pdf');

    const cyrillic = { ...defaultCVData, personalInfo: { ...defaultCVData.personalInfo, firstName: 'Иван', lastName: 'Петров' } };
    expect(buildFilename(cyrillic, 'pdf', now)).toBe('иван_петров_cv_2026-01-02.pdf');
  });
});

describe('cover letter helpers', () => {
  it('builds a cover letter filename', () => {
    expect(buildFilename(defaultCVData, 'pdf', new Date('2026-01-02T10:00:00Z'), 'cover_letter')).toBe(
      'john_smith_cover_letter_2026-01-02.pdf',
    );
  });

  it('formats the letter date', () => {
    expect(formatLetterDate(new Date(2026, 11, 4))).toBe('December 4, 2026');
  });
});
