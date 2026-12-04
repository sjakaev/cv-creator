import React from 'react';
import { Document, Page, Text, View, Link } from '@react-pdf/renderer';
import type { CVData } from '@/lib/types/cv';
import type { TemplateId } from '@/lib/templates';
import {
  buildContactItems,
  formatDate,
  formatDateRange,
  parseInline,
  parseMarkdownLines,
} from '@/lib/cv-format';
import { THEMES, type ThemeStyles } from './themes';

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
        {dates && <Text style={s.muted}>{dates}</Text>}
      </View>
      {(subtitle || sideLocation) && (
        <View style={s.row}>
          <Text style={s.subtitle}>{subtitle}</Text>
          {sideLocation && <Text style={s.muted}>{sideLocation}</Text>}
        </View>
      )}
    </>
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
  const contactItems = buildContactItems(personalInfo);
  const fullName = [personalInfo.firstName, personalInfo.lastName].filter(Boolean).join(' ');
  const languagesText = languages.map((lang) => lang.description).filter(Boolean).join('\n');

  return (
    <Document title={fullName ? `${fullName} — CV` : 'CV'} author={fullName}>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          {fullName && <Text style={s.name}>{fullName}</Text>}
          {personalInfo.position && <Text style={s.positionTitle}>{personalInfo.position}</Text>}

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

        {summary.trim() && (
          <>
            <SectionTitle s={s}>Summary</SectionTitle>
            <Text>{summary}</Text>
          </>
        )}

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
                {job.companyDescription && <Text style={s.description}>{job.companyDescription}</Text>}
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

        {skills.description.trim() && (
          <>
            <SectionTitle s={s}>Skills</SectionTitle>
            <MarkdownBlock text={skills.description} s={s} />
          </>
        )}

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
                {cert.issuer && <Text>, {cert.issuer}</Text>}
                {cert.date && <Text> ({formatDate(cert.date)})</Text>}
              </Text>
            ))}
          </>
        )}

        {languagesText.trim() && (
          <>
            <SectionTitle s={s}>Languages</SectionTitle>
            <MarkdownBlock text={languagesText} s={s} />
          </>
        )}
      </Page>
    </Document>
  );
}
