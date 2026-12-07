import React from 'react';
import { Document, Page, Text, View, Link } from '@react-pdf/renderer';
import type { CoverLetter, CVData, DocumentKind, PersonalInfo } from '@/lib/types/cv';
import { FONTS, type FontId } from '@/lib/fonts';
import type { TemplateId } from '@/lib/templates';
import {
  buildContactItems,
  formatDate,
  formatDateRange,
  formatLetterDate,
  parseInline,
  parseMarkdownLines,
} from '@/lib/cv-format';
import { THEMES, type PdfTheme, type SectionId, type ThemeStyles } from './themes';

// Single-column layout shared by every template: one linear reading order,
// which is what ATS parsers and AI screeners extract most reliably.
// Templates differ only in styling (see themes.ts).

function InlineText({ text, s }: { text: string; s: ThemeStyles }) {
  return (
    <>
      {parseInline(text).map((segment, i) => (
        <Text key={i} style={[segment.bold ? s.bold : {}, segment.italic ? s.italic : {}]}>
          {segment.text}
        </Text>
      ))}
    </>
  );
}

function Bullet({ children, s }: { children: React.ReactNode; s: ThemeStyles }) {
  return (
    <View style={s.bulletRow} wrap={false}>
      <Text style={s.bullet}>•</Text>
      <Text style={s.bulletText}>{children}</Text>
    </View>
  );
}

function MarkdownBlock({ text, s }: { text: string; s: ThemeStyles }) {
  return (
    <View>
      {parseMarkdownLines(text).map((line, i) => {
        if (line.type === 'break') return <View key={i} style={s.break} />;
        if (line.type === 'listItem') {
          return (
            <Bullet key={i} s={s}>
              <InlineText text={line.content} s={s} />
            </Bullet>
          );
        }
        return (
          <Text key={i} style={s.paragraph}>
            <InlineText text={line.content} s={s} />
          </Text>
        );
      })}
    </View>
  );
}

function SectionTitle({ children, s }: { children: string; s: ThemeStyles }) {
  // minPresenceAhead keeps a heading from being orphaned at the bottom of a page.
  return (
    <Text style={s.sectionTitle} minPresenceAhead={40}>
      {children}
    </Text>
  );
}

interface EntryHeaderProps {
  primary: string;
  secondary: string;
  dates: string;
  location?: string;
  description?: string;
  layout: PdfTheme['entryLayout'];
  s: ThemeStyles;
}

function EntryHeader({ primary, secondary, dates, location, description, layout, s }: EntryHeaderProps) {
  if (layout === 'inline') {
    // "Role  |  Company" .......... dates
    // italic description .......... location
    const title = [primary, secondary].filter(Boolean).join('  |  ');
    return (
      <>
        <View style={s.row}>
          <Text style={s.title}>{title}</Text>
          {dates ? <Text style={s.muted}>{dates}</Text> : null}
        </View>
        {(description || location) ? (
          <View style={s.row}>
            <Text style={s.subtitle}>{description}</Text>
            {location ? <Text style={s.muted}>{location}</Text> : null}
          </View>
        ) : null}
      </>
    );
  }

  return (
    <>
      <View style={s.row}>
        <Text style={s.title}>{primary}</Text>
        {dates ? <Text style={s.muted}>{dates}</Text> : null}
      </View>
      {(secondary || location) ? (
        <View style={s.row}>
          <Text style={s.subtitle}>{secondary}</Text>
          {location ? <Text style={s.muted}>{location}</Text> : null}
        </View>
      ) : null}
      {description ? <Text style={s.description}>{description}</Text> : null}
    </>
  );
}

/** Achievements are bullets; a line starting with "#" is a subheading that groups the bullets after it. */
function Achievements({ items, s }: { items: string[]; s: ThemeStyles }) {
  return (
    <>
      {items
        .filter((a) => a.trim())
        .map((achievement, idx) => {
          const heading = /^#+\s*(.*)$/.exec(achievement.trim());
          if (heading) {
            return (
              <Text key={idx} style={s.achievementHeading} minPresenceAhead={20}>
                <InlineText text={heading[1]} s={s} />
              </Text>
            );
          }
          return (
            <Bullet key={idx} s={s}>
              <InlineText text={achievement} s={s} />
            </Bullet>
          );
        })}
    </>
  );
}

/** Overrides the template's font; every text inherits it from the page. */
function pageFont(id: FontId) {
  const font = FONTS.find((option) => option.id === id);
  return font ? { fontFamily: font.family } : {};
}

const getFullName = (info: PersonalInfo) => [info.firstName, info.lastName].filter(Boolean).join(' ');

/** Name, title and contact line — identical on the CV and the cover letter so they read as a set. */
function DocumentHeader({ info, theme }: { info: PersonalInfo; theme: PdfTheme }) {
  const s = theme.styles;
  const fullName = getFullName(info);
  const contactItems = buildContactItems(info);

  return (
    <View style={s.header}>
      {fullName ? <Text style={s.name}>{fullName}</Text> : null}
      {info.position ? <Text style={s.positionTitle}>{info.position}</Text> : null}

      {contactItems.length > 0 && (
        <View style={s.contactInfo}>
          {contactItems.map((item, index) => (
            <View key={index} style={s.contactGroup}>
              {item.href ? (
                // Phone stays a tappable link but isn't styled as one (matches typical CV conventions).
                <Link src={item.href} style={[s.contactItem, item.href.startsWith('tel:') ? {} : s.contactLink]}>
                  {item.text}
                </Link>
              ) : (
                <Text style={s.contactItem}>{item.text}</Text>
              )}
              {index < contactItems.length - 1 && (
                <Text style={s.contactSeparator}>{theme.contactSeparator}</Text>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

interface CVDocumentProps {
  data: CVData;
  template: TemplateId;
  font?: FontId;
}

export function CVDocument({ data, template, font = 'auto' }: CVDocumentProps) {
  const theme = THEMES[template] ?? THEMES.classic;
  const s = theme.styles;
  const { personalInfo, summary, workExperience, education, skills, certificates, languages } = data;
  const fullName = getFullName(personalInfo);
  const monthStyle = theme.longDates ? 'long' : 'short';
  const languagesText = languages.map((lang) => lang.description).filter(Boolean).join('\n');

  const sections: Record<SectionId, React.ReactNode> = {
    summary: summary.trim() ? (
      <>
        <SectionTitle s={s}>Summary</SectionTitle>
        <Text>{summary}</Text>
      </>
    ) : null,

    experience: workExperience.length > 0 ? (
      <>
        <SectionTitle s={s}>Professional Experience</SectionTitle>
        {/* Positional keys on purpose: react-pdf's reconciler duplicates children that move, and entries can be reordered. */}
        {workExperience.map((job, index) => (
          <View key={index} style={s.item}>
            <EntryHeader
              primary={theme.roleFirst ? job.position : job.company}
              secondary={theme.roleFirst ? job.company : job.position}
              dates={formatDateRange(job.startDate, job.endDate, monthStyle)}
              location={job.location}
              description={job.companyDescription}
              layout={theme.entryLayout}
              s={s}
            />
            <Achievements items={job.achievements} s={s} />
          </View>
        ))}
      </>
    ) : null,

    education: education.length > 0 ? (
      <>
        <SectionTitle s={s}>Education</SectionTitle>
        {education.map((edu, index) => (
          <View key={index} style={s.item} wrap={false}>
            <EntryHeader
              primary={edu.specialization}
              secondary={edu.university}
              dates={formatDateRange(edu.startDate, edu.endDate, monthStyle)}
              location={edu.location}
              layout={theme.entryLayout}
              s={s}
            />
          </View>
        ))}
      </>
    ) : null,

    skills: skills.description.trim() ? (
      <>
        <SectionTitle s={s}>Skills</SectionTitle>
        <MarkdownBlock text={skills.description} s={s} />
      </>
    ) : null,

    certificates: certificates.length > 0 ? (
      <>
        <SectionTitle s={s}>Certificates</SectionTitle>
        {certificates.map((cert, index) => (
          <Text key={index} style={s.paragraph}>
            {/^https?:\/\//i.test(cert.url ?? '') ? (
              <Link src={cert.url!} style={[s.bold, s.link]}>
                {cert.name}
              </Link>
            ) : (
              <Text style={s.bold}>{cert.name}</Text>
            )}
            {cert.issuer ? <Text>, {cert.issuer}</Text> : null}
            {cert.date ? <Text> ({formatDate(cert.date, monthStyle)})</Text> : null}
          </Text>
        ))}
      </>
    ) : null,

    languages: languagesText.trim() ? (
      <>
        <SectionTitle s={s}>Languages</SectionTitle>
        {theme.inlineLanguages ? (
          <Text style={s.paragraph}>
            <InlineText text={inlineList(languagesText)} s={s} />
          </Text>
        ) : (
          <MarkdownBlock text={languagesText} s={s} />
        )}
      </>
    ) : null,
  };

  return (
    <Document title={fullName ? `${fullName} — CV` : 'CV'} author={fullName}>
      {/* Keyed by template: themes reorder sections, and react-pdf's reconciler duplicates
          moved children in a live preview. Remounting the page on a switch avoids that. */}
      <Page key={template} size="A4" style={[s.page, pageFont(font)]}>
        <DocumentHeader info={personalInfo} theme={theme} />
        {theme.sectionOrder.map((id) => (
          <React.Fragment key={id}>{sections[id]}</React.Fragment>
        ))}
      </Page>
    </Document>
  );
}

/** "English: C1\n- German: A2" → "English: C1  •  German: A2" */
function inlineList(text: string) {
  return parseMarkdownLines(text)
    .flatMap((line) => (line.type === 'break' ? [] : [line.content]))
    .join('  •  ');
}

interface CoverLetterDocumentProps {
  info: PersonalInfo;
  letter: CoverLetter;
  template: TemplateId;
  font?: FontId;
  /** Date printed on the letter; injectable for tests. */
  date?: Date;
}

export function CoverLetterDocument({ info, letter, template, font = 'auto', date = new Date() }: CoverLetterDocumentProps) {
  const theme = THEMES[template] ?? THEMES.classic;
  const s = theme.styles;
  const fullName = getFullName(info);

  return (
    <Document title={fullName ? `${fullName} — Cover Letter` : 'Cover Letter'} author={fullName}>
      <Page size="A4" style={[s.page, pageFont(font)]}>
        <DocumentHeader info={info} theme={theme} />

        <View style={s.letterBlock}>
          <Text style={s.letterDate}>{formatLetterDate(date)}</Text>

          {letter.recipientName.trim() ? <Text>{letter.recipientName}</Text> : null}
          {letter.companyName.trim() ? <Text>{letter.companyName}</Text> : null}

          {letter.jobTitle.trim() ? (
            <Text style={s.letterSubject}>Re: {letter.jobTitle}</Text>
          ) : (
            <View style={s.letterBreak} />
          )}

          {letter.greeting.trim() ? <Text style={s.letterGreeting}>{letter.greeting}</Text> : null}

          {parseMarkdownLines(letter.body).map((line, i) => {
            if (line.type === 'break') return <View key={i} style={s.letterBreak} />;
            if (line.type === 'listItem') {
              return (
                <Bullet key={i} s={s}>
                  <InlineText text={line.content} s={s} />
                </Bullet>
              );
            }
            return (
              <Text key={i} style={s.letterParagraph}>
                <InlineText text={line.content} s={s} />
              </Text>
            );
          })}

          {letter.closing.trim() ? <Text style={s.letterClosing}>{letter.closing}</Text> : null}
          {fullName ? <Text style={s.letterSignature}>{fullName}</Text> : null}
        </View>
      </Page>
    </Document>
  );
}

interface PdfDocumentProps {
  kind: DocumentKind;
  data: CVData;
  coverLetter: CoverLetter;
  template: TemplateId;
  font?: FontId;
}

/** Picks the CV or the cover letter — used by the live preview and the download button. */
export function PdfDocument({ kind, data, coverLetter, template, font }: PdfDocumentProps) {
  return kind === 'letter' ? (
    <CoverLetterDocument info={data.personalInfo} letter={coverLetter} template={template} font={font} />
  ) : (
    <CVDocument data={data} template={template} font={font} />
  );
}
