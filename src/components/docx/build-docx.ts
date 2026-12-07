import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  TabStopType,
  TextRun,
  UnderlineType,
  type IParagraphOptions,
  type IRunOptions,
  type ParagraphChild,
} from 'docx';
import { THEMES, type SectionId } from '@/components/pdf/themes';
import { buildContactItems, formatDate, formatDateRange, formatLetterDate, parseInline, parseMarkdownLines } from '@/lib/cv-format';
import { FONTS, type FontId } from '@/lib/fonts';
import type { TemplateId } from '@/lib/templates';
import type { CoverLetter, CVData, DocumentKind, PersonalInfo } from '@/lib/types/cv';

// Word version of the PDF templates: section order and entry format come from the same themes.
// One column, no tables or text boxes — dates are aligned with a tab stop, so ATS read plain text.

const A4 = { width: 11906, height: 16838 };
const INK = '333333';
const BULLETS = 'bullets';

// Fonts aren't embedded in a .docx. Both templates were designed after documents in Trebuchet MS,
// which comes with macOS and Windows.
const AUTO_FONT = 'Trebuchet MS';

/** Points to twips: spacing, margins and indents. */
const pt = (points: number) => Math.round(points * 20);
/** Points to half-points: font sizes. */
const size = (points: number) => Math.round(points * 2);
/** Line spacing relative to single. */
const lines = (ratio: number) => Math.round(ratio * 240);

interface DocxStyle {
  margin: { top: number; right: number; bottom: number; left: number };
  fontSize: { name: number; position: number; contacts: number; heading: number; body: number; title: number; subtitle: number };
  line: { body: number; bullet: number };
  heading: { before: number; after: number; ruled: boolean };
  underlineLinks: boolean;
  gap: { beforeBullets: number; afterBullet: number; betweenEntries: number };
  bullet: { left: number; hanging: number };
}

const STYLES: Record<TemplateId, DocxStyle> = {
  classic: {
    margin: { top: 28, right: 38, bottom: 22, left: 42 },
    fontSize: { name: 13, position: 11.5, contacts: 8, heading: 10, body: 9, title: 9, subtitle: 8 },
    line: { body: 1.15, bullet: 1.33 },
    heading: { before: 12, after: 0, ruled: false },
    underlineLinks: false,
    gap: { beforeBullets: 5, afterBullet: 0, betweenEntries: 10 },
    bullet: { left: 22, hanging: 14 },
  },
  modern: {
    margin: { top: 36, right: 42.5, bottom: 36, left: 42.5 },
    fontSize: { name: 16, position: 11.5, contacts: 9.5, heading: 10, body: 9.5, title: 10, subtitle: 9.5 },
    line: { body: 1.1, bullet: 1.1 },
    heading: { before: 10, after: 4, ruled: true },
    underlineLinks: true,
    gap: { beforeBullets: 2, afterBullet: 2.5, betweenEntries: 6 },
    bullet: { left: 16, hanging: 10 },
  },
};

interface DocxOptions {
  kind: DocumentKind;
  data: CVData;
  /** Needed only for a letter. */
  coverLetter?: CoverLetter;
  template: TemplateId;
  font: FontId;
  /** Date printed on the letter; injectable for tests. */
  date?: Date;
}

/** Characters XML can't hold (pasted from PDFs and Word) would make the file unreadable. */
 
const clean = (text: string) => text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F￾￿]/g, '');

const fullName = (info: PersonalInfo) => [info.firstName, info.lastName].filter(Boolean).join(' ');

type BaseRun = Pick<IRunOptions, 'font' | 'size' | 'color'>;

function createBlocks(style: DocxStyle, baseRun: BaseRun) {
  const { fontSize, gap } = style;
  const rightEdge = A4.width - pt(style.margin.left) - pt(style.margin.right);

  // Previews (Quick Look, mail clients) ignore document defaults, so every run carries its full formatting.
  const run = (text: string, options: IRunOptions = {}) => new TextRun({ ...baseRun, ...options, text: clean(text) });

  const inline = (text: string) => parseInline(text).map(({ text: part, bold, italic }) => run(part, { bold, italics: italic }));

  const paragraph = (children: ParagraphChild[], options: IParagraphOptions = {}) =>
    new Paragraph({ ...options, children, spacing: { line: lines(style.line.body), ...options.spacing } });

  const bullet = (children: ParagraphChild[], isFirst: boolean) =>
    paragraph(children, {
      numbering: { reference: BULLETS, level: 0 },
      spacing: { line: lines(style.line.bullet), before: isFirst ? pt(gap.beforeBullets) : 0, after: pt(gap.afterBullet) },
    });

  /** Text on the left, dates or location at the right margin. */
  const row = (left: ParagraphChild[], right: string | undefined, options: IParagraphOptions = {}) =>
    paragraph([...left, ...(right ? [run(`\t${right}`, { size: size(fontSize.body) })] : [])], {
      ...options,
      tabStops: [{ type: TabStopType.RIGHT, position: rightEdge }],
      keepNext: true,
      spacing: { line: lines(1), ...options.spacing },
    });

  const markdown = (text: string) =>
    parseMarkdownLines(text).map((line) => {
      if (line.type === 'break') return paragraph([], { spacing: { line: lines(0.5) } });
      return line.type === 'listItem' ? bullet(inline(line.content), false) : paragraph(inline(line.content));
    });

  const heading = (text: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [
        run(text.toUpperCase(), {
          bold: true,
          size: size(fontSize.heading),
          ...(!style.heading.ruled && { underline: { type: UnderlineType.SINGLE } }),
        }),
      ],
      ...(style.heading.ruled && { border: { bottom: { style: BorderStyle.SINGLE, size: 6, space: 1, color: INK } } }),
    });

  return { run, inline, paragraph, bullet, row, markdown, heading };
}

type Blocks = ReturnType<typeof createBlocks>;

function header(info: PersonalInfo, style: DocxStyle, separator: string, { run, paragraph }: Blocks) {
  const contacts = buildContactItems(info).flatMap((item, index): ParagraphChild[] => {
    const contactSize = size(style.fontSize.contacts);
    const underline = style.underlineLinks && !item.href?.startsWith('tel:') ? { type: UnderlineType.SINGLE } : undefined;
    const text = run(item.text, { size: contactSize, ...(item.href && { underline }) });
    return [
      ...(index > 0 ? [run(` ${separator} `, { size: contactSize })] : []),
      item.href ? new ExternalHyperlink({ link: item.href, children: [text] }) : text,
    ];
  });
  const centered = { alignment: AlignmentType.CENTER, spacing: { line: lines(1) } };

  return [
    ...(fullName(info) ? [paragraph([run(fullName(info), { bold: true, size: size(style.fontSize.name) })], centered)] : []),
    ...(info.position ? [paragraph([run(info.position, { bold: true, size: size(style.fontSize.position) })], centered)] : []),
    ...(contacts.length > 0 ? [paragraph(contacts, centered)] : []),
  ];
}

function cvBody(data: CVData, template: TemplateId, style: DocxStyle, blocks: Blocks): Paragraph[] {
  const theme = THEMES[template];
  const { run, inline, paragraph, bullet, row, markdown, heading } = blocks;
  const { fontSize, gap } = style;
  const monthStyle = theme.longDates ? 'long' : 'short';
  const stacked = theme.entryLayout === 'stacked';
  const titleSize = size(fontSize.title);
  const subtitleSize = size(fontSize.subtitle);

  const dates = (entry: { startDate: string; endDate: string }) =>
    formatDateRange(entry.startDate, entry.endDate, monthStyle, theme.dateSeparator);
  const entryGap = (index: number) => ({ spacing: { line: lines(1), before: index > 0 ? pt(gap.betweenEntries) : 0 } });
  const languages = data.languages.map((language) => language.description).filter(Boolean).join('\n');

  const experience = data.workExperience.flatMap((job, index) => {
    const { position, company, companyDescription: description, location } = job;
    const title = stacked ? position : [position, company].filter(Boolean).join('  |  ');
    const subtitle = [
      ...(stacked && company ? [run(company, { bold: true, italics: true, size: subtitleSize })] : []),
      ...(stacked && company && description ? [run(' — ', { italics: true, size: subtitleSize })] : []),
      ...(description ? [run(description, { italics: true, size: subtitleSize })] : []),
    ];
    const achievements = job.achievements.filter((achievement) => achievement.trim());

    return [
      row([run(title, { bold: true, size: titleSize })], dates(job), entryGap(index)),
      ...(subtitle.length > 0 || location ? [row(subtitle, location)] : []),
      ...achievements.map((achievement, i) => {
        const subheading = /^#+\s*(.*)$/.exec(achievement.trim());
        return subheading
          ? paragraph([run(subheading[1], { bold: true })], { keepNext: true, spacing: { before: pt(2) } })
          : bullet(inline(achievement), i === 0);
      }),
    ];
  });

  const education = data.education.flatMap((edu, index) => {
    const title = stacked ? edu.university : [edu.specialization, edu.university].filter(Boolean).join('  |  ');
    const subtitle = stacked && edu.specialization ? [run(edu.specialization, { size: subtitleSize })] : [];
    return [
      row([run(title, { bold: true, italics: stacked, size: titleSize })], dates(edu), entryGap(index)),
      ...(subtitle.length > 0 || edu.location ? [row(subtitle, edu.location)] : []),
    ];
  });

  const certificates = data.certificates.map((cert, index) => {
    const name = theme.bulletCertificates ? [cert.issuer, cert.name].filter(Boolean).join(': ') : cert.name;
    const text = run(name, { bold: !theme.bulletCertificates });
    const title = /^https?:\/\//i.test(cert.url ?? '') ? new ExternalHyperlink({ link: cert.url!, children: [text] }) : text;

    if (theme.bulletCertificates) return bullet([title, run(cert.date ? `, ${cert.date.slice(0, 4)}` : '')], index === 0);
    return paragraph([
      title,
      run([cert.issuer && `, ${cert.issuer}`, cert.date && ` (${formatDate(cert.date, monthStyle)})`].filter(Boolean).join('')),
    ]);
  });

  const inlineLanguages = () =>
    parseMarkdownLines(languages)
      .flatMap((line) => (line.type === 'break' ? [] : [line.content]))
      .join('  •  ');

  const sections: Record<SectionId, { title: string; content: Paragraph[] }> = {
    summary: { title: 'Summary', content: data.summary.trim() ? data.summary.split('\n').map((line) => paragraph([run(line)])) : [] },
    experience: { title: 'Professional Experience', content: experience },
    education: { title: 'Education', content: education },
    skills: { title: 'Skills', content: data.skills.description.trim() ? markdown(data.skills.description) : [] },
    certificates: { title: 'Certificates', content: certificates },
    languages: {
      title: 'Languages',
      content: languages.trim() ? (theme.inlineLanguages ? [paragraph(inline(inlineLanguages()))] : markdown(languages)) : [],
    },
  };

  return theme.sectionOrder.flatMap((id) => {
    const { title, content } = sections[id];
    return content.length > 0 ? [heading(title), ...content] : [];
  });
}

function letterBody(info: PersonalInfo, letter: CoverLetter, date: Date, { run, paragraph, markdown }: Blocks): Paragraph[] {
  const line = (text: string, options?: IParagraphOptions, runOptions?: IRunOptions) =>
    text.trim() ? [paragraph([run(text, runOptions)], options)] : [];
  const around = (before: number, after: number) => ({ spacing: { before: pt(before), after: pt(after) } });

  return [
    ...line(formatLetterDate(date), around(24, 14)),
    ...line(letter.recipientName),
    ...line(letter.companyName),
    ...line(letter.jobTitle && `Re: ${letter.jobTitle}`, around(14, 14), { bold: true }),
    ...line(letter.greeting, around(0, 10)),
    ...markdown(letter.body),
    ...line(letter.closing, around(16, 6)),
    ...line(fullName(info), undefined, { bold: true }),
  ];
}

export function buildDocx({ kind, data, coverLetter, template, font, date = new Date() }: DocxOptions): Promise<Blob> {
  const style = STYLES[template];
  const { personalInfo } = data;
  const name = fullName(personalInfo);
  const { margin, fontSize } = style;
  const baseRun: BaseRun = {
    font: FONTS.find((option) => option.id === font)?.name ?? AUTO_FONT,
    // Letters are short, so they can be a little larger than a dense CV.
    size: size(kind === 'letter' ? Math.max(fontSize.body, 10) : fontSize.body),
    color: INK,
  };
  const blocks = createBlocks(style, baseRun);

  const document = new Document({
    title: clean([name, kind === 'letter' ? 'Cover Letter' : 'CV'].filter(Boolean).join(' — ')),
    creator: clean(name),
    styles: {
      default: {
        document: { run: baseRun },
        heading1: {
          run: { ...baseRun, bold: true, size: size(fontSize.heading) },
          paragraph: { keepNext: true, spacing: { before: pt(style.heading.before), after: pt(style.heading.after) } },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: BULLETS,
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: '●',
              alignment: AlignmentType.LEFT,
              style: {
                paragraph: { indent: { left: pt(style.bullet.left), hanging: pt(style.bullet.hanging) } },
                run: { font: 'Arial', size: size(fontSize.body - 2) },
              },
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: A4,
            margin: { top: pt(margin.top), right: pt(margin.right), bottom: pt(margin.bottom), left: pt(margin.left) },
          },
        },
        children: [
          ...header(personalInfo, style, THEMES[template].contactSeparator, blocks),
          ...(kind === 'letter' && coverLetter
            ? letterBody(personalInfo, coverLetter, date, blocks)
            : cvBody(data, template, style, blocks)),
        ],
      },
    ],
  });

  return Packer.toBlob(document);
}
