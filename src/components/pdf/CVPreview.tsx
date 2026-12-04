'use client';

import React, { useEffect, useState } from 'react';
import { PDFViewer } from '@react-pdf/renderer';
import { CVDocument } from './CVDocument';
import { registerFonts } from './fonts';
import type { CVData } from '@/lib/types/cv';
import type { TemplateId } from '@/lib/templates';

registerFonts();

const RENDER_DELAY_MS = 400;

/** Returns `value` once it has stopped changing for `delay` ms. */
function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

const CVPreview: React.FC<{ data: CVData; template: TemplateId }> = ({ data, template }) => {
  // Re-rendering the PDF is expensive, so don't do it on every keystroke.
  const debouncedData = useDebouncedValue(data, RENDER_DELAY_MS);

  return (
    <PDFViewer width="100%" height="100%" className="border-0">
      <CVDocument data={debouncedData} template={template} />
    </PDFViewer>
  );
};

export default CVPreview;
