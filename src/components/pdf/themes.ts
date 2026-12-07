import { StyleSheet } from '@react-pdf/renderer';
import type { TemplateId } from '@/lib/templates';

type Style = Parameters<typeof StyleSheet.create>[0][string];

const base = {
  page: { padding: 30, fontFamily: 'Roboto', fontSize: 11, lineHeight: 1.5, color: '#000' },
  header: {},
  // Explicit lineHeight: the inherited page value is too small for large headings and they overlap.
  name: { fontSize: 16, lineHeight: 1.25, fontWeight: 700, marginBottom: 4, textAlign: 'center' },
  positionTitle: { fontSize: 14, lineHeight: 1.3, marginBottom: 6, textAlign: 'center' },
  contactInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingBottom: 4,
    borderBottom: '1 solid #999',
  },
  // An item and the separator after it stay on one line.
  contactGroup: { flexDirection: 'row' },
  contactItem: { marginHorizontal: 4, fontSize: 10, color: '#000', textDecoration: 'none' },
  contactLink: {},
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
  lastItem: {},
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  // The left side of a row wraps; dates and location on the right keep their width.
  title: { flex: 1, fontWeight: 700, fontSize: 12 },
  subtitle: { flex: 1, fontWeight: 700, fontSize: 11, marginBottom: 2 },
  muted: { flexShrink: 0, marginLeft: 12, fontSize: 10, color: '#555', textAlign: 'right' },
  description: { fontSize: 10, marginBottom: 4 },
  // Parts of a stacked entry
  organization: { fontWeight: 700 },
  school: {},
  degree: {},
  entryHeader: {},
  bulletList: {},
  achievementHeading: { fontWeight: 700, marginTop: 2, marginBottom: 2 },
  bulletRow: { flexDirection: 'row', marginBottom: 2, marginLeft: 10 },
  bullet: { width: 10 },
  bulletText: { flex: 1 },
  paragraph: { marginBottom: 2 },
  break: { height: 4 },
  bold: { fontWeight: 700 },
  italic: { fontStyle: 'italic' },
  link: { color: '#000', textDecoration: 'none' },
  // Cover letter
  letterBlock: { marginTop: 24 },
  letterDate: { marginBottom: 14 },
  letterSubject: { fontWeight: 700, marginTop: 14, marginBottom: 14 },
  letterGreeting: { marginBottom: 10 },
  letterParagraph: { marginBottom: 0 },
  letterBreak: { height: 10 },
  letterClosing: { marginTop: 16 },
  letterSignature: { marginTop: 6, fontWeight: 700 },
} satisfies Record<string, Style>;

export type StyleKey = keyof typeof base;
export type ThemeStyles = Record<StyleKey, Style>;

export type SectionId = 'summary' | 'experience' | 'education' | 'skills' | 'certificates' | 'languages';

export interface PdfTheme {
  styles: ThemeStyles;
  /** Text placed between contact items. */
  contactSeparator: string;
  /** Section sequence — still a single column, so the reading order is exactly this. */
  sectionOrder: SectionId[];
  /**
   * stacked: "Role / dates", then "Company — description / location"; education: "University / dates", then "Degree / location";
   * inline:  "Role  |  Company / dates", then "description / location".
   */
  entryLayout: 'stacked' | 'inline';
  /** "September 2022" instead of "Sep 2022". */
  longDates: boolean;
  /** Text between the start and end dates. */
  dateSeparator: string;
  /** "Issuer: Name, 2022" in a bulleted list instead of "Name, Issuer (January 2022)". */
  bulletCertificates: boolean;
  /** Languages on one line separated by bullets instead of one per line. */
  inlineLanguages: boolean;
}

function createTheme(
  overrides: Partial<Record<StyleKey, Style>>,
  options: Omit<PdfTheme, 'styles'>,
): PdfTheme {
  const styles = Object.fromEntries(
    (Object.keys(base) as StyleKey[]).map((key) => [key, { ...base[key], ...overrides[key] }]),
  ) as ThemeStyles;
  return { styles: StyleSheet.create(styles) as ThemeStyles, ...options };
}

const INK = '#333333';

export const THEMES: Record<TemplateId, PdfTheme> = {
  // Classic follows a Google Docs one-pager in Trebuchet MS; Fira Sans has nearly the same widths and can be redistributed.
  classic: createTheme(
    {
      page: {
        paddingTop: 28,
        paddingBottom: 22,
        paddingLeft: 42,
        paddingRight: 38,
        fontFamily: 'FiraSans',
        fontSize: 9,
        lineHeight: 1.34,
        color: INK,
      },
      name: { fontSize: 13, lineHeight: 1.16, marginBottom: 0 },
      positionTitle: { fontSize: 11.5, lineHeight: 1.16, fontWeight: 700, marginBottom: 0 },
      contactInfo: { borderBottom: 'none', paddingBottom: 0, marginTop: 1.3 },
      contactItem: { marginHorizontal: 0, fontSize: 8, color: INK },
      contactSeparator: { fontSize: 8, marginHorizontal: 2.5 },
      sectionTitle: { fontSize: 10, lineHeight: 1.2, marginTop: 12, marginBottom: 1.3 },
      item: { marginBottom: 10 },
      lastItem: { marginBottom: 0 },
      title: { fontSize: 9, lineHeight: 1.2 },
      subtitle: { fontSize: 8, lineHeight: 1.3, fontWeight: 400, fontStyle: 'italic', marginTop: 0.7, marginBottom: 0 },
      school: { fontStyle: 'italic' },
      degree: { fontStyle: 'normal', marginTop: 1.5 },
      muted: { fontSize: 9, lineHeight: 1.2, color: INK },
      bulletList: { marginTop: 6.2 },
      achievementHeading: { marginTop: 2, marginBottom: 0 },
      bulletRow: { marginLeft: 7.5, marginBottom: 0 },
      // Large dot in a fixed font, so it looks the same whatever font is picked.
      bullet: { width: 14.2, fontFamily: 'FiraSans', fontSize: 15, lineHeight: 1, marginTop: -2.8 },
      // A lineHeight needs a fontSize next to it: react-pdf multiplies it by 18 otherwise.
      bulletText: { fontSize: 9, lineHeight: 1.548 },
      paragraph: { marginBottom: 0 },
      link: { color: INK },
      letterBlock: { fontSize: 10, lineHeight: 1.45 },
    },
    {
      contactSeparator: '•',
      sectionOrder: ['summary', 'experience', 'education', 'certificates', 'languages', 'skills'],
      entryLayout: 'stacked',
      longDates: true,
      dateSeparator: ' - ',
      bulletCertificates: true,
      inlineLanguages: false,
    },
  ),

  // Modern follows a Word CV layout: PT Sans, dark gray text, centered header, ruled uppercase headings,
  // skills before experience.
  modern: createTheme(
    {
      page: {
        paddingTop: 36,
        paddingBottom: 36,
        paddingHorizontal: 42.5,
        fontFamily: 'PTSans',
        fontSize: 9.5,
        lineHeight: 1.3,
        color: INK,
      },
      name: { fontSize: 16, lineHeight: 1.2, marginBottom: 2 },
      positionTitle: { fontSize: 11.5, lineHeight: 1.25, fontWeight: 700, marginBottom: 3 },
      contactInfo: { borderBottom: 'none', paddingBottom: 0 },
      contactItem: { marginHorizontal: 0, fontSize: 9.5, color: INK },
      contactLink: { textDecoration: 'underline' },
      contactSeparator: { fontSize: 9.5, marginHorizontal: 6 },
      sectionTitle: {
        fontSize: 10,
        textDecoration: 'none',
        borderBottom: `0.75 solid ${INK}`,
        paddingBottom: 1.5,
        marginTop: 10,
        marginBottom: 4,
      },
      item: { marginBottom: 6 },
      title: { fontSize: 10 },
      subtitle: { fontSize: 9.5, fontWeight: 400, fontStyle: 'italic', marginBottom: 2 },
      muted: { fontSize: 9.5, color: INK },
      description: { fontSize: 9.5, fontStyle: 'italic' },
      // Parts of a stacked entry
  organization: { fontWeight: 700 },
  school: {},
  degree: {},
  entryHeader: {},
  bulletList: {},
  achievementHeading: { marginTop: 1, marginBottom: 1.5 },
      bulletRow: { marginLeft: 6, marginBottom: 2.5 },
      paragraph: { marginBottom: 2.5 },
      link: { color: INK },
    },
    {
      contactSeparator: '•',
      sectionOrder: ['summary', 'skills', 'experience', 'education', 'certificates', 'languages'],
      entryLayout: 'inline',
      longDates: true,
      dateSeparator: ' – ',
      bulletCertificates: false,
      inlineLanguages: true,
    },
  ),
};
