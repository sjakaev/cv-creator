import { Font } from '@react-pdf/renderer';

let registered = false;

/**
 * Registers the self-hosted font families (Latin + Cyrillic): Roboto (Classic) and PT Sans (Modern).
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

  // Modern template: humanist sans close to Trebuchet MS (which can't be redistributed).
  Font.register({
    family: 'PTSans',
    fonts: [
      { src: `${baseUrl}/ptsans-regular.ttf`, fontWeight: 400 },
      { src: `${baseUrl}/ptsans-bold.ttf`, fontWeight: 700 },
      { src: `${baseUrl}/ptsans-italic.ttf`, fontWeight: 400, fontStyle: 'italic' },
    ],
  });

  // Keep long words (URLs, emails) from being hyphenated.
  Font.registerHyphenationCallback((word) => [word]);
}

/**
 * Drops the loaded font files and registers the families again.
 * A font keeps its glyph objects between documents, and a glyph first loaded as a part of another one
 * (bold Cyrillic "о" is built from the Latin "o") never learns its character — every later PDF in the
 * same process then has unextractable text for it. Long-lived renderers call this before each document.
 */
export function reloadFonts(baseUrl?: string) {
  // Font.clear() would also drop the built-in families react-pdf falls back to.
  const fonts = Font.getRegisteredFonts();
  delete fonts.Roboto;
  delete fonts.PTSans;
  registered = false;
  registerFonts(baseUrl);
}
