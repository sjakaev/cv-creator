import type { TemplateId } from './templates';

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

/** Not bundled: see local-font.ts. */
export const LOCAL_FONT = { id: 'trebuchet', name: 'Trebuchet MS', family: 'TrebuchetMS' } as const;

/** "auto" is the template's own font. */
export type FontId = 'auto' | typeof LOCAL_FONT.id | (typeof FONTS)[number]['id'];

export const DEFAULT_FONT: FontId = 'auto';

export function isFontId(value: unknown): value is FontId {
  return value === 'auto' || value === LOCAL_FONT.id || FONTS.some((font) => font.id === value);
}

/** Font to render with: Classic is designed for Trebuchet MS and uses it by default where it is available. */
export function resolveFont(font: FontId, template: TemplateId, localFontReady: boolean): FontId {
  if (localFontReady) return font === 'auto' && template === 'classic' ? LOCAL_FONT.id : font;
  return font === LOCAL_FONT.id ? 'firasans' : font;
}
