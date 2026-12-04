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
  description: { fontSize: 10, marginBottom: 4 },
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

export interface PdfTheme {
  styles: ThemeStyles;
  /** Text placed between contact items. */
  contactSeparator: string;
  /** Work entries lead with the job title instead of the company. */
  roleFirst: boolean;
  /** Location goes after the organization ("Acme · Berlin") instead of right-aligned. */
  inlineLocation: boolean;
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

const ACCENT = '#111827'; // near-black, same as Modern's body text
const MUTED = '#6b7280';

export const THEMES: Record<TemplateId, PdfTheme> = {
  classic: createTheme({}, { contactSeparator: '•', roleFirst: false, inlineLocation: false }),

  modern: createTheme(
    {
      page: { padding: 36, fontSize: 10.5, lineHeight: 1.45, color: '#111827' },
      name: { fontSize: 22, color: ACCENT, textAlign: 'left', marginBottom: 2 },
      positionTitle: { fontSize: 12, color: '#374151', textAlign: 'left', marginBottom: 6 },
      contactInfo: { justifyContent: 'flex-start', borderBottom: 'none', paddingBottom: 0 },
      contactItem: { marginHorizontal: 0, color: '#374151', fontSize: 9.5 },
      contactSeparator: { color: '#9ca3af', marginHorizontal: 6, fontSize: 9.5 },
      sectionTitle: {
        fontSize: 11,
        color: ACCENT,
        textDecoration: 'none',
        letterSpacing: 0.8,
        borderBottom: `1.5 solid ${ACCENT}`,
        paddingBottom: 2,
        marginTop: 14,
        marginBottom: 6,
      },
      title: { fontSize: 11.5 },
      subtitle: { fontWeight: 400, fontSize: 10.5, color: '#374151' },
      muted: { fontSize: 9.5, color: MUTED },
      description: { fontSize: 9.5, color: '#4b5563' },
      bullet: { color: ACCENT },
      link: { color: '#111827' },
    },
    { contactSeparator: '|', roleFirst: true, inlineLocation: true },
  ),

  minimal: createTheme(
    {
      page: { padding: 48, fontSize: 10, lineHeight: 1.55, color: '#1f2937' },
      name: { fontSize: 20, fontWeight: 400, letterSpacing: 1.5, textAlign: 'left', marginBottom: 2 },
      positionTitle: { fontSize: 11, color: MUTED, textAlign: 'left', marginBottom: 8 },
      contactInfo: { justifyContent: 'flex-start', borderBottom: 'none', paddingBottom: 0 },
      contactItem: { marginHorizontal: 0, fontSize: 9, color: MUTED },
      contactSeparator: { fontSize: 9, color: '#d1d5db', marginHorizontal: 6 },
      sectionTitle: {
        fontSize: 9,
        color: MUTED,
        textDecoration: 'none',
        letterSpacing: 2,
        borderBottom: '0.5 solid #d1d5db',
        paddingBottom: 3,
        marginTop: 20,
        marginBottom: 8,
      },
      item: { marginBottom: 10 },
      title: { fontSize: 10.5 },
      subtitle: { fontWeight: 400, fontSize: 10, color: '#4b5563' },
      muted: { fontSize: 9, color: MUTED },
      description: { fontSize: 9.5, color: MUTED },
      bullet: { color: '#9ca3af' },
      link: { color: '#1f2937' },
    },
    { contactSeparator: '·', roleFirst: false, inlineLocation: false },
  ),
};
