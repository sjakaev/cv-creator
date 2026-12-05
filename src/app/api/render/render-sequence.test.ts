import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { expect, it } from 'vitest';
import { POST } from './route.server';

const post = (body: unknown) =>
  POST(new Request('http://localhost/api/render', { method: 'POST', body: JSON.stringify(body) }));

// Kept in its own file: it needs a process whose first render is the Cyrillic one.
it('keeps the text of later documents extractable after a Cyrillic one', async () => {
  // Bold Cyrillic "р", "о", "е" are composite glyphs built from the Latin "p", "o", "e".
  const cyrillic = { firstName: 'Пётр', lastName: 'Орехов', position: '', country: '', city: '', phone: '', email: '' };
  await post({ kind: 'cv', template: 'modern', data: { personalInfo: cyrillic } });

  const response = await post({
    kind: 'letter',
    data: { personalInfo: { firstName: 'John', lastName: 'Smith' } },
    coverLetter: { jobTitle: 'Frontend Developer' },
  });
  const pdf = await getDocument({ data: new Uint8Array(await response.arrayBuffer()), useSystemFonts: false }).promise;
  const content = await (await pdf.getPage(1)).getTextContent();
  const text = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');

  expect(text).toContain('Re: Frontend Developer');
});

// Same check for the Modern template's own font family (PT Sans).
it('keeps Modern (PT Sans) text extractable after a Cyrillic Modern document', async () => {
  const cyrillic = { firstName: 'Пётр', lastName: 'Орехов', position: 'Разработчик', country: '', city: '', phone: '', email: '' };
  await post({ kind: 'cv', template: 'modern', data: { personalInfo: cyrillic } });

  const response = await post({
    kind: 'letter',
    template: 'modern',
    data: { personalInfo: { firstName: 'John', lastName: 'Smith' } },
    coverLetter: { jobTitle: 'Frontend Developer', closing: 'Sincerely, operator' },
  });
  const pdf = await getDocument({ data: new Uint8Array(await response.arrayBuffer()), useSystemFonts: false }).promise;
  const content = await (await pdf.getPage(1)).getTextContent();
  const text = content.items.map((item) => ('str' in item ? item.str : '')).join(' ');

  expect(text).toContain('Re: Frontend Developer');
  expect(text).toContain('Sincerely, operator');
});
