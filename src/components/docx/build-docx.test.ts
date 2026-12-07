import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { THEMES, type SectionId } from '@/components/pdf/themes';
import { defaultCoverLetter, defaultCVData, emptyCoverLetter } from '@/lib/store/cv-store';
import { TEMPLATES } from '@/lib/templates';
import type { CVData } from '@/lib/types/cv';
import { buildDocx } from './build-docx';

type Options = Parameters<typeof buildDocx>[0];

const defaults: Options = {
  kind: 'cv',
  data: defaultCVData,
  coverLetter: defaultCoverLetter,
  template: 'classic',
  font: 'auto',
  date: new Date(2026, 11, 4),
};

async function build(options: Partial<Options> = {}) {
  const blob = await buildDocx({ ...defaults, ...options });
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  const part = (name: string) => strFromU8(files[name]);
  const xml = part('word/document.xml');
  const decode = (s: string) => s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const paragraphs = [...xml.matchAll(/<w:p>.*?<\/w:p>|<w:p [^>]*>.*?<\/w:p>/gs)].map(([p]) =>
    decode([...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('')),
  );
  return { xml, paragraphs, text: paragraphs.join('\n'), styles: part('word/styles.xml'), links: part('word/_rels/document.xml.rels') };
}

function expectInOrder(text: string, fragments: string[]) {
  let cursor = -1;
  for (const fragment of fragments) {
    const index = text.indexOf(fragment, cursor + 1);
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

describe.each(TEMPLATES.map((t) => t.id))('%s .docx', (template) => {
  it('has every section in the order of the PDF template, without tables', async () => {
    const { xml, text } = await build({ template });
    const sections: Record<SectionId, string[]> = {
      summary: ['SUMMARY', 'Experienced software engineer'],
      experience: ['PROFESSIONAL EXPERIENCE', 'Senior Frontend Developer', 'March 2020', 'Led a team', 'WebApp Studios'],
      education: ['EDUCATION', 'Massachusetts Institute of Technology', 'University of California, Berkeley'],
      skills: ['SKILLS', 'Frameworks & libraries:'],
      certificates: ['CERTIFICATES', 'AWS Certified Solutions Architect'],
      languages: ['LANGUAGES', 'English: C1'],
    };
    expectInOrder(text, ['John Smith', 'john.smith@example.com', ...THEMES[template].sectionOrder.flatMap((id) => sections[id])]);
    expect(xml).not.toContain('<w:tbl>');
  });

  it('uses real Word headings, lists, links and right-aligned tab stops', async () => {
    const { xml, links } = await build({ template });
    expect(xml.match(/w:val="Heading1"/g)).toHaveLength(6);
    expect(xml.match(/<w:numPr>/g)!.length).toBeGreaterThanOrEqual(6);
    expect(xml).toContain('<w:tab w:val="right"');
    expect(links).toContain('mailto:john.smith@example.com');
  });

  it('writes the cover letter', async () => {
    const { text } = await build({ template, kind: 'letter' });
    expectInOrder(text, ['John Smith', 'December 4, 2026', 'Jane Doe', 'Acme Corp', 'Re: Senior Frontend Engineer', 'Dear Ms. Doe,', "I'm excited", 'Sincerely,', 'John Smith']);
    expect(text).not.toContain('SUMMARY');
  });

  it('builds empty documents', async () => {
    expect((await build({ template, data: emptyCV })).text.trim()).toBe('');
    expect((await build({ template, kind: 'letter', data: emptyCV, coverLetter: emptyCoverLetter })).text.trim()).toBe('December 4, 2026');
  });
});

describe('.docx details', () => {
  it('uses Trebuchet MS unless a font is picked', async () => {
    const { xml } = await build();
    expect(xml.match(/<w:r>/g)!.length).toBe(xml.match(/w:ascii="Trebuchet MS"/g)!.length);
    expect((await build()).styles).toContain('w:ascii="Trebuchet MS"');
    expect((await build({ font: 'notoserif' })).styles).toContain('w:ascii="Noto Serif"');
  });

  it('turns "#" achievements into subheadings and keeps Cyrillic and special characters', async () => {
    const [job] = defaultCVData.workExperience;
    const data = {
      ...defaultCVData,
      summary: 'Опыт <C++> & «R&D»\u000b\u0001',
      workExperience: [{ ...job, achievements: ['# Platform', 'Built **fast** things'] }],
    };
    const { xml, paragraphs } = await build({ data });
    expect(paragraphs).toContain('Опыт <C++> & «R&D»');
    expect(paragraphs).toContain('Platform');
    expect(paragraphs).toContain('Built fast things');
     
    expect(xml).not.toMatch(/[\x00-\x08\x0b\x0c\x0e-\x1f]/);
  });
});
