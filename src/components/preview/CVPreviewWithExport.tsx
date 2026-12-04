'use client';

import dynamic from 'next/dynamic';
import { useCVStore } from '@/lib/store/cv-store';
import { Button } from '@/components/ui/button';
import { PreviewErrorBoundary } from './PreviewErrorBoundary';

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

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mb-4">
        <h2 className="text-2xl font-bold">Preview</h2>
        <PreviewErrorBoundary>
          <DynamicPDFDownloader data={data} />
        </PreviewErrorBoundary>
      </div>

      <div className="flex-1 min-h-0 border rounded-md overflow-hidden">
        <PreviewErrorBoundary>
          <DynamicPDFPreview data={data} />
        </PreviewErrorBoundary>
      </div>
    </div>
  );
}
