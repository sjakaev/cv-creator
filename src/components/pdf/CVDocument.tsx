import React from 'react';
import { Document, Page, Text, View, Link } from '@react-pdf/renderer';
import type { CoverLetter, CVData, DocumentKind, PersonalInfo } from '@/lib/types/cv';
import type { TemplateId } from '@/lib/templates';
import {
  buildContactItems,
  formatDate,
  formatDateRange,
  formatLetterDate,
  parseInline,
  parseMarkdownLines,
} from '@/lib/cv-format';
import { THEMES, type PdfTheme, type ThemeStyles } from './themes';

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
  inlineLocation: boolean;
  s: ThemeStyles;
}

function EntryHeader({ primary, secondary, dates, location, inlineLocation, s }: EntryHeaderProps) {
  const subtitle = inlineLocation ? [secondary, location].filter(Boolean).join(' · ') : secondary;
  const sideLocation = inlineLocation ? '' : location;

  return (
    <>
      <View style={s.row}>
        <Text style={s.title}>{primary}</Text>
        {dates ? <Text style={s.muted}>{dates}</Text> : null}
      </View>
      {subtitle || sideLocation ? (
        <View style={s.row}>
          <Text style={s.subtitle}>{subtitle}</Text>
          {sideLocation ? <Text style={s.muted}>{sideLocation}</Text> : null}
        </View>
      ) : null}
    </>
  );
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
            <React.Fragment key={index}>
              {item.href ? (
                <Link src={item.href} style={s.contactItem}>
                  {item.text}
                </Link>
              ) : (
                <Text style={s.contactItem}>{item.text}</Text>
              )}
              {index < contactItems.length - 1 && (
                <Text style={s.contactSeparator}>{theme.contactSeparator}</Text>
              )}
            </React.Fragment>
          ))}
        </View>
      )}
    </View>
  );
}

interface CVDocumentProps {
  data: CVData;
  template: TemplateId;
}

export function CVDocument({ data, template }: CVDocumentProps) {
  const theme = THEMES[template] ?? THEMES.classic;
  const s = theme.styles;
  const { personalInfo, summary, workExperience, education, skills, certificates, languages } = data;
  const fullName = getFullName(personalInfo);
  const languagesText = languages.map((lang) => lang.description).filter(Boolean).join('\n');

  return (
    <Document title={fullName ? `${fullName} — CV` : 'CV'} author={fullName}>
      <Page size="A4" style={s.page}>
        <DocumentHeader info={personalInfo} theme={theme} />

        {summary.trim() ? (
          <>
            <SectionTitle s={s}>Summary</SectionTitle>
            <Text>{summary}</Text>
          </>
        ) : null}

        {workExperience.length > 0 && (
          <>
            <SectionTitle s={s}>Professional Experience</SectionTitle>
            {workExperience.map((job) => (
              <View key={job.id} style={s.item}>
                <EntryHeader
                  primary={theme.roleFirst ? job.position : job.company}
                  secondary={theme.roleFirst ? job.company : job.position}
                  dates={formatDateRange(job.startDate, job.endDate)}
                  location={job.location}
                  inlineLocation={theme.inlineLocation}
                  s={s}
                />
                {job.companyDescription ? <Text style={s.description}>{job.companyDescription}</Text> : null}
                {job.achievements
                  .filter((a) => a.trim())
                  .map((achievement, idx) => (
                    <Bullet key={idx} s={s}>
                      <InlineText text={achievement} s={s} />
                    </Bullet>
                  ))}
              </View>
            ))}
          </>
        )}

        {education.length > 0 && (
          <>
            <SectionTitle s={s}>Education</SectionTitle>
            {education.map((edu) => (
              <View key={edu.id} style={s.item} wrap={false}>
                <EntryHeader
                  primary={edu.specialization}
                  secondary={edu.university}
                  dates={formatDateRange(edu.startDate, edu.endDate)}
                  location={edu.location}
                  inlineLocation={theme.inlineLocation}
                  s={s}
                />
              </View>
            ))}
          </>
        )}

        {skills.description.trim() ? (
          <>
            <SectionTitle s={s}>Skills</SectionTitle>
            <MarkdownBlock text={skills.description} s={s} />
          </>
        ) : null}

        {certificates.length > 0 && (
          <>
            <SectionTitle s={s}>Certificates</SectionTitle>
            {certificates.map((cert) => (
              <Text key={cert.id} style={s.paragraph}>
                {/^https?:\/\//i.test(cert.url ?? '') ? (
                  <Link src={cert.url!} style={[s.bold, s.link]}>
                    {cert.name}
                  </Link>
                ) : (
                  <Text style={s.bold}>{cert.name}</Text>
                )}
                {cert.issuer ? <Text>, {cert.issuer}</Text> : null}
                {cert.date ? <Text> ({formatDate(cert.date)})</Text> : null}
              </Text>
            ))}
          </>
        )}

        {languagesText.trim() ? (
          <>
            <SectionTitle s={s}>Languages</SectionTitle>
            <MarkdownBlock text={languagesText} s={s} />
          </>
        ) : null}
      </Page>
    </Document>
  );
}

interface CoverLetterDocumentProps {
  info: PersonalInfo;
  letter: CoverLetter;
  template: TemplateId;
  /** Date printed on the letter; injectable for tests. */
  date?: Date;
}

export function CoverLetterDocument({ info, letter, template, date = new Date() }: CoverLetterDocumentProps) {
  const theme = THEMES[template] ?? THEMES.classic;
  const s = theme.styles;
  const fullName = getFullName(info);

  return (
    <Document title={fullName ? `${fullName} — Cover Letter` : 'Cover Letter'} author={fullName}>
      <Page size="A4" style={s.page}>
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
}

/** Picks the CV or the cover letter — used by the live preview and the download button. */
export function PdfDocument({ kind, data, coverLetter, template }: PdfDocumentProps) {
  return kind === 'letter' ? (
    <CoverLetterDocument info={data.personalInfo} letter={coverLetter} template={template} />
  ) : (
    <CVDocument data={data} template={template} />
  );
}
