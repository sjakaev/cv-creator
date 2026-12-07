'use client';

import dynamic from 'next/dynamic';
import { resolveFont } from '@/lib/fonts';
import { useLocalFont } from '@/lib/local-font';
import { useCVStore } from '@/lib/store/cv-store';
import { Button } from '@/components/ui/button';
import { PreviewErrorBoundary } from './PreviewErrorBoundary';
import { FontPicker } from './FontPicker';
import { TemplatePicker } from './TemplatePicker';

// @react-pdf/renderer works only in the browser
const DynamicPDFPreview = dynamic(() => import('@/components/pdf/CVPreview'), {
  ssr: false,
  loading: () => <div className="w-full h-full flex items-center justify-center">Loading PDF preview…</div>,
});

const DynamicPDFDownloader = dynamic(() => import('@/components/pdf/PDFDownloader'), {
  ssr: false,
  loading: () => <Button disabled>Download PDF</Button>,
});

export function CVPreviewWithExport() {
  const data = useCVStore((state) => state.data);
  const template = useCVStore((state) => state.template);
  const selectedFont = useCVStore((state) => state.font);
  const localFontReady = useLocalFont((state) => state.faces.length > 0);
  const font = resolveFont(selectedFont, template, localFontReady);
  const coverLetter = useCVStore((state) => state.coverLetter);
  const kind = useCVStore((state) => state.documentKind);
  const documentProps = { kind, data, coverLetter, template, font };

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3 md:mb-4">
        <h2 className="hidden md:block text-2xl font-bold">Preview</h2>
        <div className="flex flex-wrap items-center gap-2">
          <TemplatePicker />
          <FontPicker />
          <PreviewErrorBoundary>
            <DynamicPDFDownloader {...documentProps} />
          </PreviewErrorBoundary>
        </div>
      </div>

      <div className="flex-1 min-h-0 border rounded-md overflow-hidden">
        <PreviewErrorBoundary>
          <DynamicPDFPreview {...documentProps} />
        </PreviewErrorBoundary>
      </div>
    </div>
  );
}
