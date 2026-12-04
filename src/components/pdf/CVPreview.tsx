'use client';

import React, { useEffect, useState } from 'react';
import { PDFViewer } from '@react-pdf/renderer';
import CVPDFTemplate from './CVPDFTemplate';
import type { CVData } from '@/lib/types/cv';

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

const CVPreview: React.FC<{ data: CVData }> = ({ data }) => {
  // Re-rendering the PDF is expensive, so don't do it on every keystroke.
  const debouncedData = useDebouncedValue(data, RENDER_DELAY_MS);

  return (
    <PDFViewer width="100%" height="100%" className="border-0">
      <CVPDFTemplate data={debouncedData} />
    </PDFViewer>
  );
};

export default CVPreview;
