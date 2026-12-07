import { Font } from '@react-pdf/renderer';
import { FONTS, LOCAL_FONT } from '@/lib/fonts';
import { useLocalFont } from '@/lib/local-font';

let registered = false;

/**
 * Registers the self-hosted font families (Latin + Cyrillic); react-pdf loads only the files a document uses.
 * `baseUrl` is "<base path>/fonts" in the browser; Node callers (render API, tests) pass a filesystem path to public/fonts.
 */
export function registerFonts(baseUrl = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/fonts`) {
  if (registered) return;
  registered = true;

  for (const { id, family } of FONTS) {
    Font.register({
      family,
      fonts: [
        { src: `${baseUrl}/${id}-regular.ttf`, fontWeight: 400 },
        { src: `${baseUrl}/${id}-bold.ttf`, fontWeight: 700 },
        { src: `${baseUrl}/${id}-italic.ttf`, fontWeight: 400, fontStyle: 'italic' },
        { src: `${baseUrl}/${id}-bolditalic.ttf`, fontWeight: 700, fontStyle: 'italic' },
      ],
    });
  }

  registerLocalFont();

  // Keep long words (URLs, emails) from being hyphenated.
  Font.registerHyphenationCallback((word) => [word]);
}

/** Registers Trebuchet MS if the user has connected it. */
export function registerLocalFont() {
  const { faces } = useLocalFont.getState();
  delete Font.getRegisteredFonts()[LOCAL_FONT.family];
  if (faces.length > 0) Font.register({ family: LOCAL_FONT.family, fonts: faces });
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
  for (const { family } of FONTS) delete fonts[family];
  registered = false;
  registerFonts(baseUrl);
}
