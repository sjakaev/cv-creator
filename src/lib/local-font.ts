import { create } from 'zustand';

// Trebuchet MS can be embedded in a PDF but not redistributed, so it isn't bundled: the user selects the files
// installed on their computer once, and it stays in this browser.

export interface FontFace {
  /** Data URL: the only non-http source react-pdf can load in a browser. */
  src: string;
  fontWeight: 400 | 700;
  fontStyle: 'normal' | 'italic';
}

type Style = Omit<FontFace, 'src'>;

const STORAGE_KEY = 'cv-local-font';
const MAX_FACE_BYTES = 1024 * 1024;

export class LocalFontError extends Error {}

/** Faces of the connected Trebuchet MS; empty until it is connected. */
export const useLocalFont = create<{ faces: FontFace[] }>(() => ({ faces: [] }));

/** Style by file name (macOS "Trebuchet MS Bold.ttf", Windows "trebucbd.ttf"); null for other fonts. */
export function trebuchetStyle(name: string): Style | null {
  const normalized = name.toLowerCase().replace(/\.ttf$/, '').replace(/[^a-z]/g, '');
  const suffix = /^trebuc(?:het(?:ms)?)?(|bold|bd|italic|it|bolditalic|bi)$/.exec(normalized)?.[1];
  if (suffix === undefined) return null;
  return {
    fontWeight: /^(b|bold)/.test(suffix) ? 700 : 400,
    fontStyle: /i/.test(suffix) ? 'italic' : 'normal',
  };
}

/** Restores a font connected earlier. */
export function restoreLocalFont() {
  try {
    const faces = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (Array.isArray(faces)) useLocalFont.setState({ faces });
  } catch {
    // No storage or damaged data: the font can be connected again.
  }
}

export async function connectFontFiles(files: File[]) {
  const faces: FontFace[] = [];
  for (const file of files) {
    const style = trebuchetStyle(file.name);
    if (style && file.size <= MAX_FACE_BYTES) faces.push({ src: await toDataUrl(file), ...style });
  }
  if (!faces.some((face) => face.fontWeight === 400 && face.fontStyle === 'normal')) {
    throw new LocalFontError('Trebuchet MS was not found among the selected files.');
  }

  useLocalFont.setState({ faces });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(faces));
  } catch {
    // Works until the page is closed.
  }
}

async function toDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:font/ttf;base64,${btoa(binary)}`;
}
