'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { PDFViewer } from '@react-pdf/renderer';
import { COMPACT_QUERY, useMediaQuery } from '@/lib/use-media-query';
import { PdfDocument } from './CVDocument';
import { registerFonts, registerLocalFont } from './fonts';
import { useLocalFont } from '@/lib/local-font';
import type { CoverLetter, CVData, DocumentKind } from '@/lib/types/cv';
import type { FontId } from '@/lib/fonts';
import type { TemplateId } from '@/lib/templates';

registerFonts();
useLocalFont.subscribe(registerLocalFont);

// pdf.js is heavy, and desktop browsers don't need it.
const CanvasPreview = dynamic(() => import('./CanvasPreview').then((module) => module.CanvasPreview), { ssr: false });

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
  font: FontId;
}

const CVPreview: React.FC<CVPreviewProps> = ({ kind, data, coverLetter, template, font }) => {
  // Re-rendering the PDF is expensive, so typing is debounced; switching document, template or font is instant.
  const content = useMemo(() => ({ data, coverLetter }), [data, coverLetter]);
  const debounced = useDebouncedValue(content, RENDER_DELAY_MS);

  const touchDevice = useMediaQuery('(pointer: coarse)');
  const compact = useMediaQuery(COMPACT_QUERY);

  const document = useMemo(
    () => <PdfDocument kind={kind} data={debounced.data} coverLetter={debounced.coverLetter} template={template} font={font} />,
    [kind, debounced, template, font],
  );

  // This component is client-only (next/dynamic with ssr: false), so navigator is always there.
  if (touchDevice || compact || navigator.pdfViewerEnabled === false) {
    return <CanvasPreview document={document} label={kind === 'letter' ? 'Cover letter' : 'CV'} />;
  }

  return (
    <PDFViewer width="100%" height="100%" className="border-0">
      {document}
    </PDFViewer>
  );
};

export default CVPreview;
