import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font, Link } from '@react-pdf/renderer';
import type { CVData } from '@/lib/types/cv';
import {
  buildContactItems,
  formatDate,
  formatDateRange,
  parseInline,
  parseMarkdownLines,
} from '@/lib/cv-format';

// Self-hosted fonts (public/fonts) — Latin + Cyrillic coverage, no CDN dependency.
Font.register({
  family: 'Roboto',
  fonts: [
    { src: '/fonts/roboto-regular.ttf', fontWeight: 400 },
    { src: '/fonts/roboto-bold.ttf', fontWeight: 700 },
    { src: '/fonts/roboto-italic.ttf', fontWeight: 400, fontStyle: 'italic' },
  ],
});

// Keep long words (URLs, emails) from being hyphenated.
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: { padding: 30, fontFamily: 'Roboto', fontSize: 11, lineHeight: 1.5, color: '#000' },
  name: { fontSize: 16, fontWeight: 700, marginBottom: 4, textAlign: 'center' },
  positionTitle: { fontSize: 14, marginBottom: 6, textAlign: 'center' },
  contactInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingBottom: 4,
    borderBottom: '1 solid #999',
  },
  contactItem: { marginHorizontal: 4, fontSize: 10, color: '#000', textDecoration: 'none' },
  contactSeparator: { fontSize: 10, marginHorizontal: 2 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 700,
    marginTop: 15,
    marginBottom: 4,
    textTransform: 'uppercase',
    textDecoration: 'underline',
  },
  item: { marginBottom: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { fontWeight: 700, fontSize: 12 },
  subtitle: { fontWeight: 700, fontSize: 11, marginBottom: 2 },
  muted: { fontSize: 10, color: '#555', textAlign: 'right' },
  companyDescription: { fontSize: 10, marginBottom: 4 },
  bulletRow: { flexDirection: 'row', marginBottom: 2, marginLeft: 10 },
  bullet: { width: 10 },
  bulletText: { flex: 1 },
  paragraph: { marginBottom: 2 },
  break: { height: 4 },
  bold: { fontWeight: 700 },
  italic: { fontStyle: 'italic' },
});

function InlineText({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((segment, i) => (
        <Text key={i} style={[segment.bold ? styles.bold : {}, segment.italic ? styles.italic : {}]}>
          {segment.text}
        </Text>
      ))}
    </>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.bulletRow} wrap={false}>
      <Text style={styles.bullet}>•</Text>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}

function MarkdownBlock({ text }: { text: string }) {
  return (
    <View>
      {parseMarkdownLines(text).map((line, i) => {
        if (line.type === 'break') return <View key={i} style={styles.break} />;
        if (line.type === 'listItem') {
          return (
            <Bullet key={i}>
              <InlineText text={line.content} />
            </Bullet>
          );
        }
        return (
          <Text key={i} style={styles.paragraph}>
            <InlineText text={line.content} />
          </Text>
        );
      })}
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  // minPresenceAhead keeps a heading from being orphaned at the bottom of a page.
  return (
    <Text style={styles.sectionTitle} minPresenceAhead={40}>
      {children}
    </Text>
  );
}

const CVPDFTemplate: React.FC<{ data: CVData }> = ({ data }) => {
  const { personalInfo, summary, workExperience, education, skills, certificates, languages } = data;
  const contactItems = buildContactItems(personalInfo);
  const fullName = [personalInfo.firstName, personalInfo.lastName].filter(Boolean).join(' ');
  const languagesText = languages.map((lang) => lang.description).filter(Boolean).join('\n');

  return (
    <Document title={fullName ? `${fullName} — CV` : 'CV'} author={fullName}>
      <Page size="A4" style={styles.page}>
        <View>
          {fullName && <Text style={styles.name}>{fullName}</Text>}
          {personalInfo.position && <Text style={styles.positionTitle}>{personalInfo.position}</Text>}

          {contactItems.length > 0 && (
            <View style={styles.contactInfo}>
              {contactItems.map((item, index) => (
                <React.Fragment key={index}>
                  {item.href ? (
                    <Link src={item.href} style={styles.contactItem}>
                      {item.text}
                    </Link>
                  ) : (
                    <Text style={styles.contactItem}>{item.text}</Text>
                  )}
                  {index < contactItems.length - 1 && <Text style={styles.contactSeparator}>•</Text>}
                </React.Fragment>
              ))}
            </View>
          )}
        </View>

        {summary.trim() && (
          <>
            <SectionTitle>Summary</SectionTitle>
            <Text>{summary}</Text>
          </>
        )}

        {workExperience.length > 0 && (
          <>
            <SectionTitle>Professional Experience</SectionTitle>
            {workExperience.map((job) => (
              <View key={job.id} style={styles.item}>
                <View style={styles.row}>
                  <Text style={styles.title}>{job.company}</Text>
                  <Text style={styles.muted}>{formatDateRange(job.startDate, job.endDate)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.subtitle}>{job.position}</Text>
                  {job.location && <Text style={styles.muted}>{job.location}</Text>}
                </View>
                {job.companyDescription && <Text style={styles.companyDescription}>{job.companyDescription}</Text>}
                {job.achievements
                  .filter((a) => a.trim())
                  .map((achievement, idx) => (
                    <Bullet key={idx}>
                      <InlineText text={achievement} />
                    </Bullet>
                  ))}
              </View>
            ))}
          </>
        )}

        {education.length > 0 && (
          <>
            <SectionTitle>Education</SectionTitle>
            {education.map((edu) => (
              <View key={edu.id} style={styles.item} wrap={false}>
                <View style={styles.row}>
                  <Text style={styles.title}>{edu.specialization}</Text>
                  <Text style={styles.muted}>{formatDateRange(edu.startDate, edu.endDate)}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.subtitle}>{edu.university}</Text>
                  {edu.location && <Text style={styles.muted}>{edu.location}</Text>}
                </View>
              </View>
            ))}
          </>
        )}

        {skills.description.trim() && (
          <>
            <SectionTitle>Skills</SectionTitle>
            <MarkdownBlock text={skills.description} />
          </>
        )}

        {certificates.length > 0 && (
          <>
            <SectionTitle>Certificates</SectionTitle>
            {certificates.map((cert) => (
              <Text key={cert.id} style={styles.paragraph}>
                {/^https?:\/\//i.test(cert.url ?? '') ? (
                  <Link src={cert.url} style={[styles.bold, { color: '#000' }]}>
                    {cert.name}
                  </Link>
                ) : (
                  <Text style={styles.bold}>{cert.name}</Text>
                )}
                {cert.issuer && <Text>, {cert.issuer}</Text>}
                {cert.date && <Text> ({formatDate(cert.date)})</Text>}
              </Text>
            ))}
          </>
        )}

        {languagesText.trim() && (
          <>
            <SectionTitle>Languages</SectionTitle>
            <MarkdownBlock text={languagesText} />
          </>
        )}
      </Page>
    </Document>
  );
};

export default CVPDFTemplate;
