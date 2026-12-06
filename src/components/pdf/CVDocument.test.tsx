import path from 'node:path';
import { pdf, renderToBuffer } from '@react-pdf/renderer';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { beforeAll, describe, expect, it } from 'vitest';
import { CoverLetterDocument, CVDocument } from './CVDocument';
import { registerFonts } from './fonts';
import { THEMES, type SectionId } from './themes';
import { defaultCoverLetter, defaultCVData, emptyCoverLetter } from '@/lib/store/cv-store';
import { TEMPLATES } from '@/lib/templates';
import type { CVData } from '@/lib/types/cv';

/** Renders the template to a real PDF and extracts its text the way parsers (ATS, LLM tools) do. */
async function renderAndExtract(data: CVData, template: (typeof TEMPLATES)[number]['id']) {
  return extractText(await renderToBuffer(<CVDocument data={data} template={template} />));
}

async function extractText(buffer: Buffer) {
  const pdf = await getDocument({ data: new Uint8Array(buffer), useSystemFonts: false }).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    text += content.items.map((item) => ('str' in item ? item.str : '')).join(' ') + '\n';
  }
  return { pages: pdf.numPages, text };
}

// Letter-spaced headings may be extracted as "S U M M A R Y", so compare without whitespace.
const squash = (s: string) => s.replace(/\s+/g, '').toLowerCase();

function expectInOrder(text: string, fragments: string[]) {
  const haystack = squash(text);
  let cursor = -1;
  for (const fragment of fragments) {
    const index = haystack.indexOf(squash(fragment), cursor + 1);
    expect(index, `"${fragment}" should appear after the previous fragment`).toBeGreaterThan(cursor);
    cursor = index;
  }
}

const emptyCV: CVData = {
  personalInfo: { firstName: '', lastName: '', position: '', country: '', city: '', phone: '', email: '' },
  summary: '',
  workExperience: [],
  education: [],
  skills: { description: '' },
  certificates: [],
  languages: [],
};

const longCV: CVData = {
  ...defaultCVData,
  personalInfo: { ...defaultCVData.personalInfo, firstName: 'Иван', lastName: 'Петров' },
  workExperience: Array.from({ length: 10 }, (_, i) => ({
    id: `job${i}`,
    company: `Company ${i}`,
    companyDescription: 'Product company',
    position: `Engineer ${i}`,
    startDate: '2015-01',
    endDate: '2016-01',
    location: 'Remote',
    achievements: Array.from({ length: 5 }, (_, j) => `Achievement ${i}.${j} with a fairly long description of the impact`),
  })),
};

beforeAll(() => {
  registerFonts(path.resolve(__dirname, '../../../public/fonts'));
});

describe.each(TEMPLATES.map((t) => t.id))('%s template', (template) => {
  it('keeps every section and entry in a single linear reading order', async () => {
    const { text } = await renderAndExtract(defaultCVData, template);

    const sectionText: Record<SectionId, string[]> = {
      summary: ['Summary', 'Experienced software engineer'],
      experience: [
        'Professional Experience',
        'Tech Solutions Inc.',
        'Led a team of 5 developers',
        'Optimized application performance',
        'WebApp Studios',
        'Developed responsive web applications',
      ],
      education: ['Education', 'Massachusetts Institute of Technology', 'University of California, Berkeley'],
      skills: ['Skills', 'Frameworks & libraries:', 'React, Next.js'],
      certificates: ['Certificates', 'AWS Certified Solutions Architect'],
      languages: ['Languages', 'English: C1'],
    };

    expectInOrder(text, [
      'John Smith',
      'Senior Software Engineer',
      'john.smith@example.com',
      ...THEMES[template].sectionOrder.flatMap((id) => sectionText[id]),
    ]);
  });

  it('renders "#" achievements as subheadings without the marker', async () => {
    const cv: CVData = {
      ...defaultCVData,
      workExperience: [
        {
          ...defaultCVData.workExperience[0],
          achievements: ['# AI automation', 'Built a triage agent', '# Platform', 'Migrated the shop'],
        },
      ],
    };
    const { text } = await renderAndExtract(cv, template);
    expectInOrder(text, ['AI automation', 'Built a triage agent', 'Platform', 'Migrated the shop']);
    expect(text).not.toContain('#');
  });

  it('renders an empty CV without errors', async () => {
    const { pages } = await renderAndExtract(emptyCV, template);
    expect(pages).toBe(1);
  });

  it('flows a long CV onto several pages without losing content (incl. Cyrillic)', async () => {
    const { pages, text } = await renderAndExtract(longCV, template);
    expect(pages).toBeGreaterThan(1);
    expectInOrder(text, ['Иван Петров', 'Company 0', 'Achievement 0.4', 'Company 9', 'Achievement 9.4', 'Languages']);
  });
});

/** pdf().toBuffer() resolves to a stream in Node; collect it. */
async function instanceToBuffer(instance: ReturnType<typeof pdf>) {
  const chunks: Buffer[] = [];
  for await (const chunk of (await instance.toBuffer()) as AsyncIterable<Buffer>) chunks.push(chunk);
  return Buffer.concat(chunks);
}

describe('live template switching', () => {
  // The preview re-renders the same document instance; sections that change order must not duplicate.
  it('re-renders cleanly when switching Classic → Modern → Classic', async () => {
    const instance = pdf(<CVDocument data={defaultCVData} template="classic" />);
    instance.updateContainer(<CVDocument data={defaultCVData} template="modern" />);
    const modern = await extractText(await instanceToBuffer(instance));
    const count = (text: string, needle: string) => squash(text).split(squash(needle)).length - 1;

    expect(count(modern.text, 'Professional Experience')).toBe(1);
    expect(count(modern.text, 'Education')).toBe(1);
    expectInOrder(modern.text, ['Summary', 'Skills', 'Professional Experience', 'Education']);

    instance.updateContainer(<CVDocument data={defaultCVData} template="classic" />);
    const classic = await extractText(await instanceToBuffer(instance));
    expect(count(classic.text, 'Professional Experience')).toBe(1);
    expectInOrder(classic.text, ['Summary', 'Professional Experience', 'Education', 'Skills']);
  });
});

describe('live reordering', () => {
  it.each(['workExperience', 'education', 'certificates'] as const)('swaps %s without duplicating entries', async (list) => {
    const before: CVData = { ...defaultCVData };
    const after: CVData = { ...defaultCVData, [list]: [...defaultCVData[list]].reverse() };
    const instance = pdf(<CVDocument data={before} template="modern" />);
    instance.updateContainer(<CVDocument data={after} template="modern" />);

    const { text } = await extractText(await instanceToBuffer(instance));
    expect(squash(text)).toBe(squash((await renderAndExtract(after, 'modern')).text));
  });
});

describe('modern template specifics', () => {
  it('uses "Role | Company", long month names and one-line languages', async () => {
    const { text } = await renderAndExtract(defaultCVData, 'modern');
    expectInOrder(text, ['Senior Frontend Developer | Tech Solutions Inc.', 'March 2020 – Present']);
    expectInOrder(text, ['English: C1 (advanced) • German: A2 (pre-intermediate) • Spanish: B1']);
  });
});

describe.each(TEMPLATES.map((t) => t.id))('%s cover letter', (template) => {
  const date = new Date(2026, 11, 4);

  it('renders header, recipient, body and signature in reading order', async () => {
    const buffer = await renderToBuffer(
      <CoverLetterDocument info={defaultCVData.personalInfo} letter={defaultCoverLetter} template={template} date={date} />,
    );
    const { pages, text } = await extractText(buffer);

    expect(pages).toBe(1);
    expectInOrder(text, [
      'John Smith',
      'john.smith@example.com',
      'December 4, 2026',
      'Jane Doe',
      'Acme Corp',
      'Re: Senior Frontend Engineer',
      'Dear Ms. Doe,',
      "I'm excited to apply",
      'increased user engagement by 30%',
      'Thank you for your time and consideration.',
      'Sincerely,',
      'John Smith',
    ]);
  });

  it('renders an empty letter without errors', async () => {
    const buffer = await renderToBuffer(
      <CoverLetterDocument info={defaultCVData.personalInfo} letter={emptyCoverLetter} template={template} date={date} />,
    );
    const { pages, text } = await extractText(buffer);
    expect(pages).toBe(1);
    expect(text).toContain('December 4, 2026');
  });
});
