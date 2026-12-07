import { afterEach, describe, expect, it, vi } from 'vitest';
import { isFontId, resolveFont } from './fonts';
import { connectFontFiles, restoreLocalFont, trebuchetStyle, useLocalFont } from './local-font';

const regular = { fontWeight: 400, fontStyle: 'normal' };
const file = (name: string) => new File([new Uint8Array([0, 1, 255])], name);

afterEach(() => {
  vi.unstubAllGlobals();
  useLocalFont.setState({ faces: [] });
});

describe('Trebuchet MS from the computer', () => {
  it.each([
    ['Trebuchet MS.ttf', regular],
    ['trebuc.ttf', regular],
    ['Trebuchet MS Bold.ttf', { ...regular, fontWeight: 700 }],
    ['trebucbd.ttf', { ...regular, fontWeight: 700 }],
    ['Trebuchet MS Italic.ttf', { ...regular, fontStyle: 'italic' }],
    ['trebucit.ttf', { ...regular, fontStyle: 'italic' }],
    ['Trebuchet MS Bold Italic.ttf', { fontWeight: 700, fontStyle: 'italic' }],
    ['trebucbi.ttf', { fontWeight: 700, fontStyle: 'italic' }],
    ['Arial.ttf', null],
  ])('recognizes %s', (name, style) => {
    expect(trebuchetStyle(name)).toEqual(style);
  });

  it('connects files and restores them later', async () => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });

    await connectFontFiles([file('Trebuchet MS.ttf'), file('Trebuchet MS Bold.ttf'), file('Arial.ttf')]);
    const { faces } = useLocalFont.getState();
    expect(faces).toEqual([
      { ...regular, src: 'data:font/ttf;base64,AAH/' },
      { ...regular, fontWeight: 700, src: 'data:font/ttf;base64,AAH/' },
    ]);

    useLocalFont.setState({ faces: [] });
    restoreLocalFont();
    expect(useLocalFont.getState().faces).toEqual(faces);
  });

  it('rejects other fonts', async () => {
    await expect(connectFontFiles([file('Arial.ttf')])).rejects.toThrow('not found');
    expect(useLocalFont.getState().faces).toEqual([]);
  });

  it('is the default of Classic once connected, with Fira Sans as the fallback', () => {
    expect(resolveFont('auto', 'classic', true)).toBe('trebuchet');
    expect(resolveFont('auto', 'classic', false)).toBe('auto');
    expect(resolveFont('auto', 'modern', true)).toBe('auto');
    expect(resolveFont('trebuchet', 'modern', true)).toBe('trebuchet');
    expect(resolveFont('trebuchet', 'modern', false)).toBe('firasans');
    expect(resolveFont('inter', 'classic', true)).toBe('inter');
    expect(isFontId('trebuchet')).toBe(true);
  });
});
