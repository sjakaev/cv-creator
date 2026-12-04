'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { PDFViewer } from '@react-pdf/renderer';
import { PdfDocument } from './CVDocument';
import { registerFonts } from './fonts';
import type { CoverLetter, CVData, DocumentKind } from '@/lib/types/cv';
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

interface CVPreviewProps {
  kind: DocumentKind;
  data: CVData;
  coverLetter: CoverLetter;
  template: TemplateId;
}

const CVPreview: React.FC<CVPreviewProps> = ({ kind, data, coverLetter, template }) => {
  // Re-rendering the PDF is expensive, so typing is debounced; switching document or template is instant.
  const content = useMemo(() => ({ data, coverLetter }), [data, coverLetter]);
  const debounced = useDebouncedValue(content, RENDER_DELAY_MS);

  return (
    <PDFViewer width="100%" height="100%" className="border-0">
      <PdfDocument kind={kind} data={debounced.data} coverLetter={debounced.coverLetter} template={template} />
    </PDFViewer>
  );
};

export default CVPreview;
