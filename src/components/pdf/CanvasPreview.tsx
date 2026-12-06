'use client';

import { useEffect, useRef, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
// The legacy build also runs in mobile browsers that are a few versions behind.
import { getDocument, GlobalWorkerOptions, type PDFDocumentLoadingTask } from 'pdfjs-dist/legacy/build/pdf.mjs';

GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();

const MAX_PIXEL_RATIO = 3;
// Keeps the text sharp after a pinch zoom or a rotation.
const MIN_PIXEL_WIDTH = 1200;

interface CanvasPreviewProps {
  document: Parameters<typeof pdf>[0];
  label: string;
}

/**
 * Draws every page of the PDF on a canvas. Mobile browsers can't be trusted with a PDF in an iframe:
 * iOS Safari shows only the first page and Android Chrome shows nothing.
 */
export function CanvasPreview({ document: pdfDocument, label }: CanvasPreviewProps) {
  const pagesRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let cancelled = false;
    let task: PDFDocumentLoadingTask | undefined;

    const draw = async () => {
      const blob = await pdf(pdfDocument).toBlob();
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (cancelled) return;

      task = getDocument({ data: bytes });
      const file = await task.promise;
      const canvases: HTMLCanvasElement[] = [];

      for (let number = 1; number <= file.numPages; number++) {
        const page = await file.getPage(number);
        if (cancelled || !pagesRef.current) return;

        const screenWidth = pagesRef.current.clientWidth * Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
        const pixelWidth = Math.max(screenWidth, MIN_PIXEL_WIDTH);
        const viewport = page.getViewport({ scale: pixelWidth / page.getViewport({ scale: 1 }).width });
        const canvas = window.document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.className = 'block w-full bg-white shadow';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `${label}, page ${number} of ${file.numPages}`);
        await page.render({ canvas, viewport }).promise;
        canvases.push(canvas);
      }

      // Swap all pages at once so the previous version stays visible until the new one is ready.
      if (!cancelled) pagesRef.current?.replaceChildren(...canvases);
    };

    draw().catch((err) => {
      if (!cancelled) setError(err);
    });

    return () => {
      cancelled = true;
      void task?.destroy();
    };
  }, [pdfDocument, label]);

  // Hand the failure to PreviewErrorBoundary.
  if (error) throw error;

  return (
    <div className="h-full overflow-y-auto bg-muted p-2">
      <div ref={pagesRef} className="space-y-2">
        <p className="p-6 text-center text-sm text-muted-foreground">Loading PDF preview…</p>
      </div>
    </div>
  );
}
