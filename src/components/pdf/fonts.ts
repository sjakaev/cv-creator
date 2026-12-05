import { Font } from '@react-pdf/renderer';

let registered = false;

/**
 * Registers the self-hosted Roboto family (Latin + Cyrillic).
 * `baseUrl` is "<base path>/fonts" in the browser; Node callers (render API, tests) pass a filesystem path to public/fonts.
 */
export function registerFonts(baseUrl = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/fonts`) {
  if (registered) return;
  registered = true;

  Font.register({
    family: 'Roboto',
    fonts: [
      { src: `${baseUrl}/roboto-regular.ttf`, fontWeight: 400 },
      { src: `${baseUrl}/roboto-bold.ttf`, fontWeight: 700 },
      { src: `${baseUrl}/roboto-italic.ttf`, fontWeight: 400, fontStyle: 'italic' },
    ],
  });

  // Keep long words (URLs, emails) from being hyphenated.
  Font.registerHyphenationCallback((word) => [word]);
}

/**
 * Drops the loaded font files and registers the family again.
 * A font keeps its glyph objects between documents, and a glyph first loaded as a part of another one
 * (bold Cyrillic "о" is built from the Latin "o") never learns its character — every later PDF in the
 * same process then has unextractable text for it. Long-lived renderers call this before each document.
 */
export function reloadFonts(baseUrl?: string) {
  // Font.clear() would also drop the built-in families react-pdf falls back to.
  delete Font.getRegisteredFonts().Roboto;
  registered = false;
  registerFonts(baseUrl);
}
