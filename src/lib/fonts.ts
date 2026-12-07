// Font metadata, kept free of @react-pdf so the store and JSON import can use it.
// Every family covers Latin and Cyrillic and ships in public/fonts as <id>-{regular,bold,italic,bolditalic}.ttf.
// Fira Sans uses SemiBold as its bold: the real one is too heavy next to the regular at CV sizes.

export const FONTS = [
  { id: 'roboto', name: 'Roboto', family: 'Roboto', group: 'Sans serif' },
  { id: 'ptsans', name: 'PT Sans', family: 'PTSans', group: 'Sans serif' },
  { id: 'firasans', name: 'Fira Sans', family: 'FiraSans', group: 'Sans serif' },
  { id: 'inter', name: 'Inter', family: 'Inter', group: 'Sans serif' },
  { id: 'notoserif', name: 'Noto Serif', family: 'NotoSerif', group: 'Serif' },
  { id: 'ptserif', name: 'PT Serif', family: 'PTSerif', group: 'Serif' },
] as const;

/** "auto" is the template's own font. */
export type FontId = 'auto' | (typeof FONTS)[number]['id'];

export const DEFAULT_FONT: FontId = 'auto';

export function isFontId(value: unknown): value is FontId {
  return value === 'auto' || FONTS.some((font) => font.id === value);
}
