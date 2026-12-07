import { strFromU8, unzipSync } from 'fflate';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it, vi } from 'vitest';
import { POST } from './route.server';
import { defaultCoverLetter, defaultCVData } from '@/lib/store/cv-store';
import { MAX_IMPORT_BYTES } from '@/lib/cv-file';

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/render', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

async function pdfText(response: Response) {
  const pdf = await getDocument({ data: new Uint8Array(await response.arrayBuffer()), useSystemFonts: false }).promise;
  const content = await (await pdf.getPage(1)).getTextContent();
  return content.items.map((item) => ('str' in item ? item.str : '')).join(' ');
}

const cyrillicCV = {
  ...defaultCVData,
  personalInfo: { ...defaultCVData.personalInfo, firstName: 'Иван', lastName: 'Петров' },
  summary: 'Разработчик интерфейсов',
};

describe('POST /api/render', () => {
  it('renders a CV to PDF with a Cyrillic-safe filename and no react-pdf warnings', async () => {
    const warn = vi.spyOn(console, 'warn');
    const errorLog = vi.spyOn(console, 'error');

    const response = await post({ kind: 'cv', template: 'modern', data: cyrillicCV, date: '2026-12-04' });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/pdf');
    expect(response.headers.get('content-disposition')).toBe(
      `attachment; filename="${'_'.repeat('иван_петров'.length)}_cv_2026-12-04.pdf"; filename*=UTF-8''${encodeURIComponent('иван_петров_cv_2026-12-04.pdf')}`,
    );
    const text = await pdfText(response);
    expect(text).toContain('Иван Петров');
    expect(text).toContain('Разработчик интерфейсов');
    expect(warn).not.toHaveBeenCalled();
    expect(errorLog).not.toHaveBeenCalled();
  });

  it('renders a cover letter with the given date', async () => {
    const response = await post({
      kind: 'letter',
      template: 'classic',
      data: defaultCVData,
      coverLetter: { ...defaultCoverLetter, greeting: 'Здравствуйте,' },
      date: '2026-12-04',
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-disposition')).toContain('john_smith_cover_letter_2026-12-04.pdf');
    const text = await pdfText(response);
    expect(text).toContain('December 4, 2026');
    expect(text).toContain('Здравствуйте,');
  });

  it('defaults to a CV in the classic template', async () => {
    const response = await post({ data: defaultCVData });
    expect(response.status).toBe(200);
    expect(new TextDecoder().decode((await response.arrayBuffer()).slice(0, 4))).toBe('%PDF');
  });

  it.each([
    ['cv', 'иван_петров_cv_2026-12-04.docx', 'Разработчик интерфейсов'],
    ['letter', 'иван_петров_cover_letter_2026-12-04.docx', 'December 4, 2026'],
  ])('renders a %s to Word', async (kind, filename, content) => {
    const response = await post({ format: 'docx', kind, data: cyrillicCV, coverLetter: defaultCoverLetter, date: '2026-12-04' });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    expect(response.headers.get('content-disposition')).toContain(encodeURIComponent(filename));
    const file = new Uint8Array(await response.arrayBuffer());
    expect(response.headers.get('content-length')).toBe(String(file.length));
    const xml = strFromU8(unzipSync(file)['word/document.xml']);
    expect(xml).toContain('Иван Петров');
    expect(xml).toContain(content);
  });

  it('renders a CV to Word without a cover letter', async () => {
    expect((await post({ format: 'docx', data: defaultCVData })).status).toBe(200);
  });

  it.each([
    ['an unknown format', { format: 'odt', data: defaultCVData }, 'format must be "pdf" or "docx".'],
    ['a Word letter without coverLetter', { format: 'docx', kind: 'letter', data: defaultCVData }, 'coverLetter is required when kind is "letter".'],
    ['invalid JSON', '{', 'The body is not valid JSON.'],
    ['an unknown kind', { kind: 'resume', data: defaultCVData }, 'kind must be "cv" or "letter".'],
    ['an unknown font', { font: 'comic', data: defaultCVData }, 'Unknown font.'],
    ['an unknown template', { template: 'fancy', data: defaultCVData }, 'Unknown template.'],
    ['a malformed date', { data: defaultCVData, date: '04.12.2026' }, 'date must look like "2026-12-04".'],
    ['missing data', { kind: 'cv' }, "This file doesn't look like a CV exported from CV Creator."],
    ['a letter without coverLetter', { kind: 'letter', data: defaultCVData }, 'coverLetter is required when kind is "letter".'],
  ])('answers 400 for %s', async (_name, body, message) => {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: message });
  });

  it('answers 413 for a body over 1 MB', async () => {
    const response = await post({ data: { ...defaultCVData, summary: 'x'.repeat(MAX_IMPORT_BYTES) } });
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: 'The request body is too large (max 1 MB).' });
  });
});
