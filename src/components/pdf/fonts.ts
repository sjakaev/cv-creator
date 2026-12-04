import { Font } from '@react-pdf/renderer';

let registered = false;

/**
 * Registers the self-hosted Roboto family (Latin + Cyrillic).
 * `baseUrl` is "/fonts" in the browser; tests pass a filesystem path to public/fonts.
 */
export function registerFonts(baseUrl = '/fonts') {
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
