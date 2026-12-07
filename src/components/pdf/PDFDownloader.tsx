'use client';

import React, { useState } from 'react';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';
import { Download } from 'lucide-react';
import { PdfDocument } from './CVDocument';
import { reloadFonts } from './fonts';
import type { CoverLetter, CVData, DocumentKind } from '@/lib/types/cv';
import type { FontId } from '@/lib/fonts';
import type { TemplateId } from '@/lib/templates';
import { buildFilename } from '@/lib/cv-format';
import { Button } from '@/components/ui/button';

interface PDFDownloaderProps {
  kind: DocumentKind;
  data: CVData;
  coverLetter: CoverLetter;
  template: TemplateId;
  font: FontId;
}

const PDFDownloader: React.FC<PDFDownloaderProps> = ({ kind, data, coverLetter, template, font }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate on demand instead of keeping a BlobProvider re-rendering on every edit.
  const handleDownload = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      // The live preview has already used the fonts, which can make the text of the next PDF unreadable for ATS.
      reloadFonts();
      const blob = await pdf(
        <PdfDocument kind={kind} data={data} coverLetter={coverLetter} template={template} font={font} />,
      ).toBlob();
      saveAs(blob, buildFilename(data, 'pdf', new Date(), kind === 'letter' ? 'cover_letter' : 'cv'));
    } catch (err) {
      console.error('Error exporting to PDF:', err);
      setError('Failed to generate PDF. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col">
      <Button onClick={handleDownload} disabled={isGenerating}>
        <Download className="h-4 w-4 mr-2" />
        {isGenerating ? 'Generating…' : 'Download PDF'}
      </Button>
      {error && <p className="text-destructive text-sm mt-2">{error}</p>}
    </div>
  );
};

export default PDFDownloader;
