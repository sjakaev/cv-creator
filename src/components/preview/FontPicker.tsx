'use client';

import { useRef, useState } from 'react';
import { FONTS, LOCAL_FONT, type FontId } from '@/lib/fonts';
import { connectFontFiles, LocalFontError, useLocalFont } from '@/lib/local-font';
import { useCVStore } from '@/lib/store/cv-store';

const FILES_HINT =
  'Select the four Trebuchet MS files. Mac: press ⌘⇧G and enter /System/Library/Fonts/Supplemental. Windows: C:\\Windows\\Fonts, files starting with “trebuc”.';

const GROUPS = [...new Set(FONTS.map((font) => font.group))];

/** Font of the PDF; a native select, so phones show their own picker. */
export function FontPicker() {
  const font = useCVStore((state) => state.font);
  const setFont = useCVStore((state) => state.setFont);
  const connected = useLocalFont((state) => state.faces.length > 0);
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');

  const connect = async (files: File[]) => {
    try {
      await connectFontFiles(files);
      setFont(LOCAL_FONT.id);
      setMessage('');
    } catch (err) {
      setMessage(err instanceof LocalFontError ? err.message : `Could not load ${LOCAL_FONT.name}.`);
    }
  };

  const handleChange = (value: FontId) => {
    if (value === LOCAL_FONT.id && !connected) {
      setMessage(FILES_HINT);
      fileInput.current?.click();
    } else {
      setMessage('');
      setFont(value);
    }
  };

  return (
    <>
      <select
        aria-label="Font"
        title="Font"
        value={font}
        onChange={(event) => handleChange(event.target.value as FontId)}
        className="h-9 rounded-md border border-input bg-background px-2 text-base md:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="auto">Auto font</option>
        {GROUPS.map((group) => (
          <optgroup key={group} label={group}>
            {FONTS.filter((option) => option.group === group).map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </optgroup>
        ))}
        <optgroup label="From your computer">
          <option value={LOCAL_FONT.id}>{connected ? LOCAL_FONT.name : `${LOCAL_FONT.name}…`}</option>
        </optgroup>
      </select>
      <input
        ref={fileInput}
        type="file"
        accept=".ttf"
        multiple
        className="hidden"
        aria-label={`${LOCAL_FONT.name} files`}
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = '';
          if (files.length > 0) void connect(files);
        }}
      />
      {message && (
        <p role="status" className="order-last w-full text-sm text-muted-foreground">
          {message}
        </p>
      )}
    </>
  );
}
