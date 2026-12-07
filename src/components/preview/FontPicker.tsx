'use client';

import { FONTS, type FontId } from '@/lib/fonts';
import { useCVStore } from '@/lib/store/cv-store';

const GROUPS = [...new Set(FONTS.map((font) => font.group))];

/** Font of the PDF; a native select, so phones show their own picker. */
export function FontPicker() {
  const font = useCVStore((state) => state.font);
  const setFont = useCVStore((state) => state.setFont);

  return (
    <select
      aria-label="Font"
      title="Font"
      value={font}
      onChange={(event) => setFont(event.target.value as FontId)}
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
    </select>
  );
}
